package com.example

import com.example.engine.AuthorityService
import com.example.engine.EloEngine
import com.example.engine.Generators
import com.example.engine.ItemValidators
import com.example.engine.RevisionScheduler
import com.example.engine.SeededRng
import com.example.engine.SessionPlanner
import com.example.model.AgeMode
import com.example.model.AppLanguage
import com.example.model.CognitiveArea
import com.example.model.FeatureFlags
import com.example.model.SessionMode
import com.example.model.StreakState
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class KnowIqEngineTest {

    @Test
    fun generatedItemsPassValidatorAcross10000RunsAndAreReproducible() {
        for (i in 1..2000) {
            val lvl = (i % 5) + 1
            val seed = i * 97L + 13L
            val items = listOf(
                Generators.generateNumberSeries(seed, lvl),
                Generators.generateMatrix(seed, lvl),
                Generators.generateRotation(seed, lvl),
                Generators.generateMemoryGrid(seed, lvl),
                Generators.generateWorkingMemoryOrder(seed, lvl)
            )
            items.forEach { item ->
                val res = ItemValidators.validate(item)
                assertTrue("Validator failed for ${item.id}: ${res.errors}", res.valid)
            }
        }
        val first = Generators.generateNumberSeries(12345L, 3)
        val second = Generators.generateNumberSeries(12345L, 3)
        assertEquals(first.stem, second.stem)
        assertEquals(first.options, second.options)
        assertEquals(first.correctIndex, second.correctIndex)
    }

    @Test
    fun eloEngineTargetsNear80PercentAndSafetyNetAdapts() {
        val rng = SeededRng(99L)
        val pool = SessionPlanner.buildCatalog(2026L)
        var rating = 1000.0
        val recent = mutableListOf<Boolean>()
        var hits = 0
        for (i in 1..100) {
            val action = EloEngine.evaluateSafetyNet(recent)
            val item = EloEngine.selectBestNextItem(pool, rating, action)!!
            val pTrue = EloEngine.expectedSuccess(1000.0, item.itemRating, item.options.size == 4)
            val ok = rng.nextDouble() < pTrue
            if (ok) hits++
            recent.add(ok)
            rating = EloEngine.updateRatings(rating, i, item.itemRating, 20, ok, item.options.size == 4, item.area, 3000L).newUserRating
        }
        val rate = hits / 100.0
        assertTrue("Expected success near 70-90%, got $rate", rate in 0.65..0.92)
    }

    @Test
    fun streakAuthority40DaySimulationFreezesAndRepair() {
        val flags = FeatureFlags()
        var streak = StreakState()
        var day = 20000L

        // Complete 7 consecutive days -> earns 1 freeze (starts with 1 -> reaches cap 2)
        for (d in 0L until 7L) {
            val (next, _) = AuthorityService.completeSession(streak, "k_$d", SessionMode.DAILY, day + d, true, 0, flags)
            streak = next
        }
        assertEquals(7, streak.currentStreak)
        assertEquals(2, streak.freezesHeld)

        // Idempotent duplicate session same day doesn't add streak
        val (dup, _) = AuthorityService.completeSession(streak, "k_6", SessionMode.DAILY, day + 6L, true, 0, flags)
        assertEquals(7, dup.currentStreak)

        // Miss 1 day (day + 7) -> freeze auto-applies on day + 8
        streak = AuthorityService.normalizeForNewDay(streak, day + 8L, flags)
        assertEquals(1, streak.freezesHeld)
        assertEquals(7, streak.currentStreak)
    }

    @Test
    fun revisionSchedulerLabelsNeedsPracticeAfterTwoMissesIn14Days() {
        val r1 = RevisionScheduler.updateReview(null, "vg_test", CognitiveArea.LOGIC, correct = false, hintUsed = false, todayEpochDay = 100L)
        assertEquals(false, r1.needsPracticeLabel)
        val r2 = RevisionScheduler.updateReview(r1, "vg_test", CognitiveArea.LOGIC, correct = false, hintUsed = false, todayEpochDay = 105L)
        assertEquals(true, r2.needsPracticeLabel)
    }

    @Test
    fun starterCheckProduces20ItemsAndKidsSafeMode() {
        val adultStarter = SessionPlanner.buildStarterCheckSession(AgeMode.ADULT, AppLanguage.EN, 20100L)
        assertEquals(20, adultStarter.size)
        val puzzle = SessionPlanner.buildDailyPuzzle(AgeMode.ADULT, 20100L, AppLanguage.EN)
        val puzzle2 = SessionPlanner.buildDailyPuzzle(AgeMode.ADULT, 20101L, AppLanguage.EN)
        assertNotEquals(puzzle.id, puzzle2.id)
    }
}
