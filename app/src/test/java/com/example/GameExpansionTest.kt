package com.example

import com.example.engine.AuthorityService
import com.example.engine.BlueprintCatalog
import com.example.engine.GameEngine
import com.example.engine.SessionPlanner
import com.example.engine.WorldStatus
import com.example.model.AgeMode
import com.example.model.AppLanguage
import com.example.model.AreaProgress
import com.example.model.CognitiveArea
import com.example.model.FeatureFlags
import com.example.model.GameProgressState
import com.example.model.SessionMode
import com.example.model.StreakState
import com.example.model.TaskRecord
import com.example.model.TaskTwist
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class GameExpansionTest {

    @Test
    fun blueprintExactTotalsMatchAcceptanceCriteria() {
        val chapters = BlueprintCatalog.chapters
        val errors = BlueprintCatalog.validateBlueprint(chapters)
        assertTrue("Expected zero blueprint validation errors: $errors", errors.isEmpty())

        val s = BlueprintCatalog.summary
        assertEquals(10, s.chapterCount)
        assertEquals(112, s.unitCount)
        assertEquals(3263, s.taskCount)
        assertEquals(34784, s.questionCount13Plus)

        val expectedPerWorld = mapOf(
            "C01" to 352, "C02" to 357, "C03" to 306, "C04" to 333, "C05" to 351,
            "C06" to 334, "C07" to 255, "C08" to 306, "C09" to 326, "C10" to 343
        )
        s.perWorldCounts.forEach { w ->
            assertEquals("World ${w.chapterId} count mismatch", expectedPerWorld[w.chapterId], w.totalTasks)
        }
    }

    @Test
    fun ageTrackScalingFollowsBounds() {
        val sampleTasks = BlueprintCatalog.chapters.flatMap { it.units }.flatMap { it.tasks }.take(60)
        sampleTasks.forEach { task ->
            val kidsCount = task.scaledQuestionCount(AgeMode.LITTLE)
            val juniorCount = task.scaledQuestionCount(AgeMode.EXPLORER)
            val adultCount = task.scaledQuestionCount(AgeMode.ADULT)
            assertTrue("Kids q=$kidsCount outside 4..8", kidsCount in 4..8)
            assertTrue("Junior q=$juniorCount outside 6..12", juniorCount in 6..12)
            assertTrue("Adult q=$adultCount outside 7..15", adultCount in 7..15)
        }
    }

    @Test
    fun beginnerFirstGradualDifficultyAndNoSuddenJumps() {
        val defaultProg = AreaProgress(CognitiveArea.FLUID)
        assertEquals(1, defaultProg.level)
        assertEquals(800.0, defaultProg.rating, 0.01)

        // World 1 starts at Beginner Level 1
        val c01 = BlueprintCatalog.findChapter("C01")!!
        assertEquals(1, c01.units.first().baseDifficulty)
        // World 10 reaches advanced Level 5 smoothly
        val c10 = BlueprintCatalog.findChapter("C10")!!
        assertEquals(5, c10.units.last().baseDifficulty)

        // Daily puzzle starts at Level 1 for beginners and grows gently as rating climbs
        val beginnerPuzzle = SessionPlanner.buildDailyPuzzle(AgeMode.ADULT, 20500L, AppLanguage.EN, 800.0)
        val advancedPuzzle = SessionPlanner.buildDailyPuzzle(AgeMode.ADULT, 20500L, AppLanguage.EN, 1200.0)
        assertEquals(1, beginnerPuzzle.difficultyLevel)
        assertEquals(5, advancedPuzzle.difficultyLevel)

        // TaskRunner keeps questions clamped gently around user level + ordered Warm-up -> Finale
        val task = c01.units.first().coreTasks.first()
        val areaMap = CognitiveArea.entries.associateWith { AreaProgress(it) }
        val plan = GameEngine.planTaskQuestions(
            task = task,
            chapter = c01,
            ageMode = AgeMode.ADULT,
            language = AppLanguage.EN,
            todayEpochDay = 20500L,
            areaProgress = areaMap,
            reviewQueue = emptyList(),
            mistakes = emptyList(),
            playCount = 0
        )
        assertTrue(plan.questions.all { it.difficultyLevel <= 2 })
        assertEquals("Warm-up", plan.beatLabels.first())
    }

    @Test
    fun unitUnlockRulesCorePlusBossAndTestOutAndOptionalReveal() {
        val c01 = BlueprintCatalog.findChapter("C01")!!
        val u0 = c01.units[0]
        var progress = GameProgressState()

        // Case 1-2: Unit 0 open, Unit 1 locked initially
        assertTrue(GameEngine.isUnitUnlocked(c01, 0, progress))
        assertFalse(GameEngine.isUnitUnlocked(c01, 1, progress))

        // Case 3: Gradually reveal optional tasks every 2 core tasks
        assertEquals(0, GameEngine.revealedOptionalTasks(u0, progress).size)
        val recs2 = u0.coreTasks.take(2).associate { it.id to TaskRecord(it.id, stars = 1, bestAccuracyPct = 65, playCount = 1) }
        progress = progress.copy(taskRecords = recs2)
        assertEquals(1, GameEngine.revealedOptionalTasks(u0, progress).size)

        val recs4 = u0.coreTasks.take(4).associate { it.id to TaskRecord(it.id, stars = 2, bestAccuracyPct = 75, playCount = 1) }
        progress = progress.copy(taskRecords = recs4)
        assertEquals(2, GameEngine.revealedOptionalTasks(u0, progress).size)

        // Case 4: Boss passed WITHOUT 60% core (< requiredCoreToUnlockNext) & <90% Boss -> still locked
        val bossId = u0.bossTask!!.id
        progress = progress.copy(taskRecords = recs2 + (bossId to TaskRecord(bossId, stars = 2, bestAccuracyPct = 75, playCount = 1)))
        assertFalse(GameEngine.isUnitUnlocked(c01, 1, progress))

        // Case 5: Boss passed + 60% core -> Unit 1 unlocks!
        val reqCoreRecs = u0.coreTasks.take(u0.requiredCoreToUnlockNext)
            .associate { it.id to TaskRecord(it.id, stars = 1, bestAccuracyPct = 60, playCount = 1) }
        progress = progress.copy(taskRecords = reqCoreRecs + (bossId to TaskRecord(bossId, stars = 1, bestAccuracyPct = 55, playCount = 1)))
        assertTrue(GameEngine.isUnitUnlocked(c01, 1, progress))

        // Case 6: Boss Test-Out >=90% unlocks Unit 1 even with 0 core tasks!
        val testOutProgress = GameProgressState(
            taskRecords = mapOf(bossId to TaskRecord(bossId, stars = 3, bestAccuracyPct = 92, playCount = 1))
        )
        assertTrue(GameEngine.isUnitUnlocked(c01, 1, testOutProgress))
    }

    @Test
    fun worldUnlockSecretIslandDevOverrideAndSeededLayoutShuffle() {
        val chapters = BlueprintCatalog.chapters
        val c01 = chapters[0]
        var progress = GameProgressState()

        // World 1 open; World 2 locked until World 1 final boss cleared; Worlds 1-10 unlock sequentially one by one
        assertTrue(GameEngine.isWorldUnlocked(0, chapters, progress, isPremium = false))
        assertFalse(GameEngine.isWorldUnlocked(1, chapters, progress, isPremium = false))
        assertEquals(WorldStatus.CURRENT, GameEngine.worldStatus(0, chapters, progress, isPremium = false))
        assertEquals(WorldStatus.LOCKED, GameEngine.worldStatus(1, chapters, progress, isPremium = false))

        // Clear last unit boss of each world sequentially -> next world unlocks even without Plus
        var seqRecords = progress.taskRecords
        for (idx in 0 until chapters.lastIndex) {
            val lastBossId = chapters[idx].units.last().bossTask!!.id
            seqRecords = seqRecords + (lastBossId to TaskRecord(lastBossId, stars = 2, bestAccuracyPct = 80, playCount = 1))
            val seqProg = progress.copy(taskRecords = seqRecords)
            assertTrue("Expected world ${idx + 2} to unlock sequentially", GameEngine.isWorldUnlocked(idx + 1, chapters, seqProg, isPremium = false))
        }

        val c01LastBoss = c01.units.last().bossTask!!.id
        progress = progress.copy(taskRecords = mapOf(c01LastBoss to TaskRecord(c01LastBoss, stars = 2, bestAccuracyPct = 80, playCount = 1)))

        // Secret Island opens only when all unit bosses in C01 are cleared
        assertFalse(GameEngine.isSecretIslandUnlocked(c01, progress))
        val allBosses = c01.units.mapNotNull { it.bossTask?.id }.associateWith { TaskRecord(it, 1, 60, 1) }
        assertTrue(GameEngine.isSecretIslandUnlocked(c01, GameProgressState(taskRecords = allBosses)))

        // Dev unlock-all opens every world, unit, and Secret Island
        val devProg = GameProgressState(unlockAllDevOverride = true)
        assertTrue(GameEngine.isWorldUnlocked(9, chapters, devProg, isPremium = false))
        assertTrue(GameEngine.isSecretIslandUnlocked(chapters[9], devProg))

        // Per-user layout shuffle differs across seeds
        val orderA = GameEngine.orderedCoreTasks(c01.units[0], 111L).map { it.id }
        val orderB = GameEngine.orderedCoreTasks(c01.units[0], 999L).map { it.id }
        assertNotEquals(orderA, orderB)

        // Sticker Album has 30 stickers (3 per world) and Content Factory covers 10 worlds x 3 age tracks = 30 rows
        assertEquals(30, BlueprintCatalog.stickerCatalog.size)
        val factoryRows = BlueprintCatalog.buildContentFactoryTable(emptyMap(), extraDraftOffset = 2)
        assertEquals(30, factoryRows.size)
        assertTrue(factoryRows.all { it.generatedCount > 0 && it.liveCount > 0 })

        // Every unit carries 5..8 learning outcomes
        assertTrue(chapters.flatMap { it.units }.all { it.learningOutcomes.size in 5..8 })
    }

    @Test
    fun replayProducesDifferentQuestionsAndStreakSparkEconomyWorkSafely() {
        val c01 = BlueprintCatalog.chapters.first()
        val task = c01.units.first().coreTasks.first()
        val areaMap = CognitiveArea.entries.associateWith { AreaProgress(it) }

        val run1 = GameEngine.planTaskQuestions(task, c01, AgeMode.ADULT, AppLanguage.EN, 20500L, areaMap, emptyList(), emptyList(), playCount = 0)
        val run2 = GameEngine.planTaskQuestions(task, c01, AgeMode.ADULT, AppLanguage.EN, 20500L, areaMap, emptyList(), emptyList(), playCount = 1)
        assertNotEquals(run1.questions.map { it.id }, run2.questions.map { it.id })

        // Stars never go to 0 (wrong answers never punish, finishing earns >=1 star)
        assertEquals(1, GameEngine.starsForAccuracy(0))
        assertEquals(2, GameEngine.starsForAccuracy(70))
        assertEquals(3, GameEngine.starsForAccuracy(85))

        // Sparks always positive
        assertTrue(GameEngine.sparksForTask(task, TaskTwist.DOUBLE_SPARKS, isNewFunFact = true) >= 10)

        // Completing a WORLD_TASK / DAILY_SPARK advances streak & marks daily done
        val (streakAfter, _) = AuthorityService.completeSession(
            state = StreakState(),
            sessionKey = "world_t1",
            mode = SessionMode.DAILY_SPARK,
            todayEpochDay = 20500L,
            readAllExplanations = true,
            rushedAnswersCount = 0,
            flags = FeatureFlags()
        )
        assertEquals(1, streakAfter.currentStreak)
        assertEquals(20500L, streakAfter.dailyChallengeDoneDay)

        // Energy Bolt regeneration
        val depleted = GameProgressState(energyBolts = 2, lastBoltRegenMs = 1_000_000L)
        val regen = GameEngine.regenerateEnergyIfDue(depleted, 1_000_000L + 2 * GameEngine.BOLT_REGEN_MS, isPremium = false)
        assertEquals(4, regen.energyBolts)
    }

    @Test
    fun thousandPlayerWorldSimulationAchievesHealthySuccessAndStars() {
        val sims = GameEngine.simulateThousandPlayersAcrossWorlds()
        assertEquals(5, sims.size)
        sims.forEach { ws ->
            assertTrue("Success rate out of band for ${ws.worldId}: ${ws.averageSuccessRate}", ws.averageSuccessRate in 0.55..0.92)
            assertEquals(100, ws.oneStarPct + ws.twoStarPct + ws.threeStarPct)
        }
    }

    @Test
    fun starsForPerformanceWeightsAccuracySpeedAndFocus() {
        // Fast & accurate with streak combo and 0 hints -> 3 stars
        val fastAccurate = GameEngine.starsForPerformance(
            correctCount = 8,
            totalQuestions = 8,
            elapsedMillis = 36_000L,
            hintsUsed = 0,
            bestCombo = 5
        )
        assertEquals(3, fastAccurate)

        // Moderate accuracy or slower with hints -> 2 stars
        val moderate = GameEngine.starsForPerformance(
            correctCount = 5,
            totalQuestions = 8,
            elapsedMillis = 120_000L,
            hintsUsed = 1,
            bestCombo = 2
        )
        assertEquals(2, moderate)

        // Miss-heavy still always >= 1 star (non-punitive)
        val low = GameEngine.starsForPerformance(
            correctCount = 1,
            totalQuestions = 8,
            elapsedMillis = 250_000L,
            hintsUsed = 3,
            bestCombo = 0
        )
        assertEquals(1, low)
    }

    @Test
    fun shareChallengeSeedDeterminismScoringAndSilentAgeInference() {
        val qA = GameEngine.generateChallengeQuestions(
            mode = com.example.model.ChallengeMode.MIXED,
            worldId = "ALL",
            questionCount = 7,
            seed = 84210L
        )
        val qB = GameEngine.generateChallengeQuestions(
            mode = com.example.model.ChallengeMode.MIXED,
            worldId = "ALL",
            questionCount = 7,
            seed = 84210L
        )
        assertEquals(7, qA.size)
        assertEquals(qA.map { it.id }, qB.map { it.id })
        assertEquals(qA.map { it.stem }, qB.map { it.stem })

        val fasterScore = GameEngine.scoreChallenge(5, 5, elapsedMillis = 22_000L, timeLimitSeconds = 90, bestCombo = 5)
        val slowerScore = GameEngine.scoreChallenge(5, 5, elapsedMillis = 58_000L, timeLimitSeconds = 90, bestCombo = 3)
        assertTrue("Faster solver must earn strictly higher score ($fasterScore vs $slowerScore)", fasterScore > slowerScore)

        val childHint = com.example.model.AgeInference.inferFromEmailAndRole("alex2016@gmail.com", com.example.model.OccupationRole.SCHOOL)
        assertEquals(AgeMode.EXPLORER, childHint.ageMode)
        assertEquals(2016, childHint.birthYearHint)

        val schoolDefault = com.example.model.AgeInference.inferFromEmailAndRole("student@school.org", com.example.model.OccupationRole.SCHOOL)
        assertEquals(AgeMode.TEEN, schoolDefault.ageMode)

        val collegeInferred = com.example.model.AgeInference.inferFromEmailAndRole("riya2004@uni.edu", com.example.model.OccupationRole.COLLEGE)
        assertEquals(AgeMode.ADULT, collegeInferred.ageMode)

        val bizInferred = com.example.model.AgeInference.inferFromEmailAndRole(null, com.example.model.OccupationRole.BUSINESS)
        assertEquals(AgeMode.CLASSIC, bizInferred.ageMode)
    }
}
