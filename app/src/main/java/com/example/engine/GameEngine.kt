package com.example.engine

import com.example.model.AgeMode
import com.example.model.AppLanguage
import com.example.model.AreaProgress
import com.example.model.BlueprintChapter
import com.example.model.BlueprintTask
import com.example.model.BlueprintUnit
import com.example.model.ChallengeMode
import com.example.model.CognitiveArea
import com.example.model.GameProgressState
import com.example.model.MistakeRecord
import com.example.model.QuestionItem
import com.example.model.ReviewEntry
import com.example.model.ScenarioCategory
import com.example.model.TaskRecord
import com.example.model.TaskTwist
import com.example.model.TaskType
import kotlin.math.abs

enum class WorldStatus {
    LOCKED, CURRENT, CLEARED
}

data class TaskPlanResult(
    val task: BlueprintTask,
    val twist: TaskTwist,
    val questions: List<QuestionItem>,
    val beatLabels: List<String> // "Warm-up", "Build", "Challenge", "Finale"
)

data class WorldSimSummary(
    val worldId: String,
    val averageSuccessRate: Double,
    val oneStarPct: Int,
    val twoStarPct: Int,
    val threeStarPct: Int
)

object GameEngine {

    const val BOLT_REGEN_MS = 12 * 60 * 1000L // 12 minutes

    fun starsForAccuracy(accuracyPct: Int): Int = when {
        accuracyPct >= 85 -> 3
        accuracyPct >= 70 -> 2
        else -> 1
    }

    /**
     * Multi-factor 3-star performance rating:
     * - Accuracy (60%): core mastery
     * - Speed / Time efficiency (25%): calm target 12s per question
     * - Focus & Combo (15%): streak combo bonus minus hint usage
     * Still honors non-punitive learning: completing a task always grants at least 1 star.
     */
    fun starsForPerformance(
        correctCount: Int,
        totalQuestions: Int,
        elapsedMillis: Long,
        hintsUsed: Int,
        bestCombo: Int
    ): Int {
        val total = totalQuestions.coerceAtLeast(1)
        val accuracyRatio = (correctCount.toDouble() / total).coerceIn(0.0, 1.0)
        val accScore = accuracyRatio * 60.0

        val targetMs = total * 12_000.0
        val safeElapsed = elapsedMillis.coerceAtLeast(1000L).toDouble()
        val speedRatio = when {
            safeElapsed <= targetMs -> 1.0
            safeElapsed >= targetMs * 3.0 -> 0.0
            else -> 1.0 - ((safeElapsed - targetMs) / (targetMs * 2.0))
        }
        val speedScore = if (correctCount > 0) speedRatio * 25.0 else 0.0

        val focusScore = (10.0 + (bestCombo * 1.5).coerceAtMost(5.0) - (hintsUsed * 2.5))
            .coerceIn(0.0, 15.0)

        val totalScore = accScore + speedScore + focusScore
        return when {
            totalScore >= 78.0 -> 3
            totalScore >= 52.0 -> 2
            else -> 1
        }
    }

    fun scoreChallenge(
        correctCount: Int,
        totalQuestions: Int,
        elapsedMillis: Long,
        timeLimitSeconds: Int,
        bestCombo: Int
    ): Int {
        if (correctCount <= 0) return 0
        val limitMs = timeLimitSeconds.coerceAtLeast(30) * 1000L
        val remainingSec = ((limitMs - elapsedMillis).coerceAtLeast(0L) / 1000L).toInt()
        val base = correctCount * 100
        val speedBonus = if (correctCount == totalQuestions) remainingSec * 8 else remainingSec * 3
        val comboBonus = bestCombo * 25
        return (base + speedBonus + comboBonus).coerceIn(0, 50_000)
    }

    fun generateChallengeQuestions(
        mode: ChallengeMode,
        worldId: String,
        questionCount: Int,
        seed: Long,
        ageMode: AgeMode = AgeMode.ADULT,
        language: AppLanguage = AppLanguage.EN
    ): List<QuestionItem> {
        val count = questionCount.coerceIn(3, 15)
        val rng = SeededRng(seed)
        val catalog = SessionPlanner.buildCatalog(seed)
        val worldArea = BlueprintCatalog.findChapter(worldId)?.spec?.mainArea
        val result = mutableListOf<QuestionItem>()
        val usedIds = mutableSetOf<String>()

        for (i in 0 until count) {
            val itemSeed = seed + i * 313L
            val level = (1 + (i / 3)).coerceIn(1, 4)
            val candidate: QuestionItem? = when (mode) {
                ChallengeMode.PUZZLE_RUSH -> {
                    val areaPool = listOf(
                        CognitiveArea.FLUID,
                        CognitiveArea.QUANTITATIVE,
                        CognitiveArea.VISUAL_SPATIAL,
                        CognitiveArea.PROCESSING_SPEED,
                        CognitiveArea.WORKING_MEMORY
                    )
                    val area = worldArea?.takeIf { i % 2 == 0 && it in areaPool } ?: areaPool[i % areaPool.size]
                    Generators.generateVariantForGroup("vg_${area.id}", area, level, itemSeed)
                }
                ChallengeMode.TRIVIA -> {
                    val triviaAreas = setOf(CognitiveArea.CRYSTALLIZED, CognitiveArea.VERBAL, CognitiveArea.LOGIC)
                    val pool = catalog.filter { item ->
                        item.area in triviaAreas &&
                            (language != AppLanguage.HI || item.language == "hi" || item.language == "en") &&
                            item.id !in usedIds
                    }.ifEmpty { catalog.filter { it.id !in usedIds } }
                    rng.shuffled(pool).firstOrNull()
                        ?: Generators.generateNumberSeries(itemSeed, level)
                }
                ChallengeMode.MIXED -> {
                    if (i % 2 == 0) {
                        val genArea = worldArea ?: CognitiveArea.entries[i % CognitiveArea.entries.size]
                        Generators.generateVariantForGroup("vg_${genArea.id}", genArea, level, itemSeed)
                            ?: rng.shuffled(catalog.filter { it.id !in usedIds }).firstOrNull()
                    } else {
                        val pool = catalog.filter {
                            (worldArea == null || it.area == worldArea || i % 3 != 0) && it.id !in usedIds
                        }.ifEmpty { catalog }
                        rng.shuffled(pool).firstOrNull()
                    }
                }
            }
            val picked = candidate ?: Generators.generateNumberSeries(itemSeed, level)
            usedIds.add(picked.id)
            result.add(
                picked.copy(
                    id = "${picked.id}_ch_${seed}_$i",
                    choiceReason = "Speed Duel · ${mode.label}"
                )
            )
        }
        return result
    }

    fun sparksForTask(task: BlueprintTask, twist: TaskTwist, isNewFunFact: Boolean): Int {
        val base = when (task.type) {
            TaskType.CORE -> 5
            TaskType.SIDE -> 3
            TaskType.MYSTERY -> 2 + (abs(task.id.hashCode()) % 3) // 2..4 fixed per task
            TaskType.BOSS -> 15
            TaskType.SECRET -> 10
            TaskType.GUARDIAN -> 40
        }
        val multiplied = if (twist == TaskTwist.DOUBLE_SPARKS) base * 2 else base
        return multiplied + if (isNewFunFact) 1 else 0
    }

    fun isWorldUnlocked(
        chapterIndex: Int,
        chapters: List<BlueprintChapter>,
        progress: GameProgressState,
        isPremium: Boolean
    ): Boolean {
        if (progress.unlockAllDevOverride) return true
        if (chapterIndex < 0 || chapterIndex >= chapters.size) return false
        if (chapterIndex == 0) return true
        val prevChapter = chapters[chapterIndex - 1]
        val prevLastBoss = prevChapter.units.lastOrNull()?.bossTask ?: return true
        return (progress.taskRecords[prevLastBoss.id]?.stars ?: 0) >= 1
    }

    fun worldStatus(
        chapterIndex: Int,
        chapters: List<BlueprintChapter>,
        progress: GameProgressState,
        isPremium: Boolean
    ): WorldStatus {
        val ch = chapters[chapterIndex]
        if (ch.spec.id in progress.restoredPages) return WorldStatus.CLEARED
        val guardianDone = (progress.taskRecords[ch.guardianTask.id]?.stars ?: 0) >= 1
        if (guardianDone) return WorldStatus.CLEARED
        return if (isWorldUnlocked(chapterIndex, chapters, progress, isPremium)) {
            WorldStatus.CURRENT
        } else {
            WorldStatus.LOCKED
        }
    }

    fun isUnitUnlocked(
        chapter: BlueprintChapter,
        unitIndex: Int,
        progress: GameProgressState
    ): Boolean {
        if (progress.unlockAllDevOverride) return true
        if (unitIndex <= 0) return true
        val prev = chapter.units.getOrNull(unitIndex - 1) ?: return false
        val bossRec = prev.bossTask?.let { progress.taskRecords[it.id] }
        val bossPassed = (bossRec?.stars ?: 0) >= 1
        val testOutPassed = (bossRec?.bestAccuracyPct ?: 0) >= 90
        if (testOutPassed) return true
        val coreDoneCount = prev.coreTasks.count { (progress.taskRecords[it.id]?.stars ?: 0) >= 1 }
        return bossPassed && coreDoneCount >= prev.requiredCoreToUnlockNext
    }

    fun unitCoreDoneCount(unit: BlueprintUnit, progress: GameProgressState): Int {
        return unit.coreTasks.count { (progress.taskRecords[it.id]?.stars ?: 0) >= 1 }
    }

    fun unitStarsCount(unit: BlueprintUnit, progress: GameProgressState): Int {
        return unit.tasks.sumOf { progress.taskRecords[it.id]?.stars ?: 0 }
    }

    fun isSecretIslandUnlocked(chapter: BlueprintChapter, progress: GameProgressState): Boolean {
        if (progress.unlockAllDevOverride) return true
        return chapter.units.all { u ->
            val bossId = u.bossTask?.id ?: return@all true
            (progress.taskRecords[bossId]?.stars ?: 0) >= 1
        }
    }

    /**
     * Per-user deterministic layout shuffle of Core tasks inside a unit.
     */
    fun orderedCoreTasks(unit: BlueprintUnit, layoutSeed: Long): List<BlueprintTask> {
        val seed = layoutSeed xor unit.id.hashCode().toLong()
        return SeededRng(seed).shuffled(unit.coreTasks)
    }

    /**
     * Side quests & mystery tasks reveal gradually: 1 revealed per 2 core tasks completed.
     * In Dev unlock-all mode, reveals all optional tasks.
     */
    fun revealedOptionalTasks(unit: BlueprintUnit, progress: GameProgressState): List<BlueprintTask> {
        val combined = SeededRng(progress.layoutSeed xor unit.id.hashCode().toLong() * 31L)
            .shuffled(unit.sideTasks + unit.mysteryTasks)
        if (progress.unlockAllDevOverride) return combined
        val coreDone = unitCoreDoneCount(unit, progress)
        val revealCount = (coreDone / 2).coerceAtMost(combined.size)
        return combined.take(revealCount)
    }

    fun dailyMysteryTask(
        chapters: List<BlueprintChapter>,
        progress: GameProgressState,
        isPremium: Boolean,
        todayEpochDay: Long
    ): BlueprintTask {
        val unlockedPool = mutableListOf<BlueprintTask>()
        chapters.forEachIndexed { cIdx, ch ->
            if (isWorldUnlocked(cIdx, chapters, progress, isPremium)) {
                ch.units.forEachIndexed { uIdx, unit ->
                    if (isUnitUnlocked(ch, uIdx, progress)) {
                        unlockedPool.addAll(unit.mysteryTasks.ifEmpty { unit.coreTasks })
                    }
                }
            }
        }
        val pool = unlockedPool.ifEmpty { chapters.first().units.first().coreTasks }
        val idx = ((todayEpochDay % pool.size) + pool.size).toInt() % pool.size
        return pool[idx]
    }

    fun regenerateEnergyIfDue(progress: GameProgressState, nowMs: Long, isPremium: Boolean): GameProgressState {
        val cap = if (isPremium) 16 else 8
        if (progress.energyBolts >= cap) {
            return progress.copy(maxEnergyBolts = cap, lastBoltRegenMs = nowMs)
        }
        if (progress.lastBoltRegenMs <= 0L) {
            return progress.copy(maxEnergyBolts = cap, lastBoltRegenMs = nowMs)
        }
        val elapsed = (nowMs - progress.lastBoltRegenMs).coerceAtLeast(0L)
        val gained = (elapsed / BOLT_REGEN_MS).toInt()
        return if (gained > 0) {
            val nextBolts = (progress.energyBolts + gained).coerceAtMost(cap)
            val newTimestamp = if (nextBolts >= cap) nowMs else progress.lastBoltRegenMs + gained * BOLT_REGEN_MS
            progress.copy(energyBolts = nextBolts, maxEnergyBolts = cap, lastBoltRegenMs = newTimestamp)
        } else {
            progress.copy(maxEnergyBolts = cap)
        }
    }

    fun pickTwist(task: BlueprintTask, playSeed: Long): TaskTwist {
        val twists = TaskTwist.entries
        val idx = (abs(task.id.hashCode().toLong() + playSeed) % twists.size).toInt()
        return twists[idx]
    }

    /**
     * Builds a complete 7-15q (or age-scaled) task plan following:
     * - ~40% world mainArea, ~60% mixed other areas
     * - Four-beat curve (Warm-up 25% -> Build 35% -> Challenge 25% -> Finale 15%)
     * - Gradual difficulty progression clamped gently around user's current Elo level (never sudden jumps!)
     * - Up to 2 due review items injected smoothly
     */
    fun planTaskQuestions(
        task: BlueprintTask,
        chapter: BlueprintChapter,
        ageMode: AgeMode,
        language: AppLanguage,
        todayEpochDay: Long,
        areaProgress: Map<CognitiveArea, AreaProgress>,
        reviewQueue: List<ReviewEntry>,
        mistakes: List<MistakeRecord>,
        playCount: Int
    ): TaskPlanResult {
        val totalQ = task.scaledQuestionCount(ageMode)
        val effectiveAge = ageMode.effectiveMode
        val replaySeed = todayEpochDay * 1009L + task.id.hashCode().toLong() + playCount * 7919L
        val rng = SeededRng(replaySeed)
        val twist = pickTwist(task, replaySeed)

        val catalog = SessionPlanner.buildCatalog(todayEpochDay + playCount)
        val agePool = catalog.filter { effectiveAge in it.ageModes }.ifEmpty { catalog }

        val mainArea = chapter.spec.mainArea
        val otherAreas = CognitiveArea.entries.filter { it != mainArea }

        // Four-beat curve partition
        val warmupCount = kotlin.math.max(1, (totalQ * 0.25).toInt())
        val buildCount = kotlin.math.max(1, (totalQ * 0.35).toInt())
        val challengeCount = kotlin.math.max(1, (totalQ * 0.25).toInt())
        val finaleCount = (totalQ - warmupCount - buildCount - challengeCount).coerceAtLeast(1)

        val beats = mutableListOf<String>()
        repeat(warmupCount) { beats.add("Warm-up") }
        repeat(buildCount) { beats.add("Build") }
        repeat(challengeCount) { beats.add("Challenge") }
        while (beats.size < totalQ) beats.add("Finale")
        if (beats.size > totalQ) {
            while (beats.size > totalQ) beats.removeAt(beats.lastIndex - 1)
        }

        val dueReviews = reviewQueue.filter { it.nextReviewEpochDay <= todayEpochDay }.take(2)
        val questions = mutableListOf<QuestionItem>()
        val usedIds = mutableSetOf<String>()

        for (i in 0 until totalQ) {
            // Review injection on 2nd / 5th item when due
            if ((i == 1 || i == 4) && dueReviews.isNotEmpty() && effectiveAge != AgeMode.TINY && effectiveAge != AgeMode.LITTLE) {
                val rev = dueReviews.getOrNull(if (i == 1) 0 else 1)
                if (rev != null) {
                    val revLevel = (areaProgress[rev.area]?.level ?: 1).coerceIn(1, 3)
                    val variant = Generators.generateVariantForGroup(rev.variantGroup, rev.area, revLevel, replaySeed + i * 37L)
                    if (variant != null && variant.id !in usedIds) {
                        questions.add(
                            variant.copy(
                                choiceReason = "Scheduled ${rev.intervalDays}-day review inside ${chapter.spec.title}",
                                tags = (variant.tags + task.skin).distinct()
                            )
                        )
                        usedIds.add(variant.id)
                        continue
                    }
                }
            }

            // 40% main area (~2 of every 5 items), 60% other areas
            val area = if (i % 5 == 0 || i % 5 == 2) {
                mainArea
            } else {
                otherAreas[(i + abs(task.id.hashCode())) % otherAreas.size]
            }

            val userLevel = areaProgress[area]?.level ?: 1
            val isEarlyWorldStarter = task.chapterId == "C01" && (task.unitId == "C01-U01" || task.unitId == "C01-U02")
            // Never jump suddenly: keep Level 1 super welcoming at the start, then grow gently
            val anchorLevel = if (isEarlyWorldStarter && userLevel == 1) {
                1
            } else {
                ((task.baseDifficulty + userLevel) / 2).coerceIn(1, 5)
                    .coerceAtMost(userLevel + 1)
            }

            val beatLevel = when (beats[i]) {
                "Warm-up" -> (anchorLevel - 1).coerceAtLeast(1)
                "Build" -> anchorLevel
                "Challenge" -> if (isEarlyWorldStarter && userLevel == 1) 1 else (anchorLevel + if (i >= totalQ - 3 && userLevel >= 2) 1 else 0).coerceAtMost(5)
                else -> if (isEarlyWorldStarter && userLevel == 1) 1 else anchorLevel
            }

            val scenario: ScenarioCategory? = if (i % 4 == 3) {
                ScenarioCategory.entries[(i + chapter.spec.number) % ScenarioCategory.entries.size]
            } else null

            // Prefer procedural generator on generated areas so every replay yields distinct puzzles
            val generated = Generators.generateVariantForGroup(
                "vg_${area.id}",
                area,
                beatLevel,
                replaySeed + i * 131L + beatLevel * 17L
            )

            val picked: QuestionItem? = if (generated != null && (i % 2 == 0 || area != CognitiveArea.VERBAL && area != CognitiveArea.CRYSTALLIZED && area != CognitiveArea.LOGIC)) {
                generated
            } else {
                val langFiltered = if (language == AppLanguage.HI) {
                    agePool.filter { it.language == "hi" && it.area == area }
                } else emptyList()
                val candidates = (langFiltered + agePool.filter { it.area == area })
                    .filter { it.id !in usedIds }
                    .sortedBy { abs(it.difficultyLevel - beatLevel) }
                candidates.firstOrNull() ?: generated ?: agePool.firstOrNull { it.id !in usedIds }
            }

            if (picked != null) {
                val skinPrefixed = picked.copy(
                    id = "${picked.id}_${task.id}_$i",
                    scenarioCategory = picked.scenarioCategory ?: scenario,
                    choiceReason = "${task.skin} (${beats[i]}) · Level $beatLevel"
                )
                questions.add(skinPrefixed)
                usedIds.add(picked.id)
            }
        }

        // Guarantee exact target count if anything skipped
        var fillIdx = 0
        while (questions.size < totalQ) {
            fillIdx++
            val extra = Generators.generateNumberSeries(replaySeed + 9000L + fillIdx, task.baseDifficulty.coerceIn(1, 3))
            questions.add(extra.copy(id = "${extra.id}_${task.id}_fill_$fillIdx"))
        }

        return TaskPlanResult(
            task = task,
            twist = twist,
            questions = questions,
            beatLabels = beats
        )
    }

    /**
     * Engine Lab 1,000-player World Simulation confirming ~80% average success & healthy star distribution.
     */
    fun simulateThousandPlayersAcrossWorlds(): List<WorldSimSummary> {
        val rng = SeededRng(20261211L)
        val catalog = SessionPlanner.buildCatalog(2026L)
        return BlueprintCatalog.chapters.take(5).mapIndexed { cIdx, ch ->
            var totalHits = 0
            var totalAttempts = 0
            var s1 = 0
            var s2 = 0
            var s3 = 0
            val players = 200 // 200 * 5 worlds = 1,000 simulated player runs
            for (p in 0 until players) {
                val trueSkill = 780.0 + (p % 5) * 95.0 + cIdx * 35.0
                var userRating = 800.0 + cIdx * 40.0
                val recent = mutableListOf<Boolean>()
                var taskHits = 0
                val qCount = 10
                for (step in 1..qCount) {
                    val action = EloEngine.evaluateSafetyNet(recent)
                    val item = EloEngine.selectBestNextItem(catalog, userRating, action)
                        ?: Generators.generateNumberSeries(step * 17L, (cIdx / 2 + 1).coerceIn(1, 5))
                    val pTrue = EloEngine.expectedSuccess(trueSkill, item.itemRating, item.options.size == 4)
                    val ok = rng.nextDouble() < pTrue
                    if (ok) {
                        hitsIncrement@ run { totalHits++; taskHits++ }
                    }
                    totalAttempts++
                    recent.add(ok)
                    userRating = EloEngine.updateRatings(
                        userRating = userRating,
                        userAreaAttempts = step + p,
                        itemRating = item.itemRating,
                        itemAttempts = 20,
                        correct = ok,
                        isFourOptionMcq = item.options.size == 4,
                        area = item.area,
                        timeTakenMs = 3200L
                    ).newUserRating
                }
                val pct = (taskHits * 100) / qCount
                when (starsForAccuracy(pct)) {
                    3 -> s3++
                    2 -> s2++
                    else -> s1++
                }
            }
            val p1 = (s1 * 100) / players
            val p2 = (s2 * 100) / players
            val p3 = (100 - p1 - p2).coerceAtLeast(0)
            WorldSimSummary(
                worldId = "${ch.spec.id} ${ch.spec.title}",
                averageSuccessRate = totalHits.toDouble() / totalAttempts,
                oneStarPct = p1,
                twoStarPct = p2,
                threeStarPct = p3
            )
        }
    }
}
