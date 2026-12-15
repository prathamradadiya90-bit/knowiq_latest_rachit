package com.example.engine

import com.example.model.CognitiveArea
import com.example.model.QuestionItem
import com.example.model.QuestionType
import kotlin.math.abs
import kotlin.math.pow

/**
 * Hidden per-area Elo engine + 70-90% safety net.
 * Pure Kotlin (no Android/UI dependencies) for portability.
 * Never exposed as an IQ score.
 */
object EloEngine {

    fun levelDefaultRating(difficultyLevel: Int): Double = when (difficultyLevel.coerceIn(1, 5)) {
        1 -> 800.0
        2 -> 900.0
        3 -> 1000.0
        4 -> 1100.0
        else -> 1200.0
    }

    fun expectedSuccess(userRating: Double, itemRating: Double, isFourOptionMcq: Boolean): Double {
        val rawP = 1.0 / (1.0 + 10.0.pow((itemRating - userRating) / 400.0))
        return if (isFourOptionMcq) 0.25 + 0.75 * rawP else rawP
    }

    /**
     * Target ~80% expected success:
     * - 4-option items: ~176 points below userRating
     * - open-answer / multi-tap items: ~241 points below userRating
     */
    fun targetItemRating(userRating: Double, isFourOptionMcq: Boolean): Double {
        return userRating - if (isFourOptionMcq) 176.0 else 241.0
    }

    data class EloUpdate(
        val newUserRating: Double,
        val newItemRating: Double,
        val expectedProbability: Double
    )

    fun updateRatings(
        userRating: Double,
        userAreaAttempts: Int,
        itemRating: Double,
        itemAttempts: Int,
        correct: Boolean,
        isFourOptionMcq: Boolean,
        area: CognitiveArea,
        timeTakenMs: Long
    ): EloUpdate {
        val expected = expectedSuccess(userRating, itemRating, isFourOptionMcq)
        val effectiveResult = if (area == CognitiveArea.PROCESSING_SPEED) {
            speedPerformanceScore(correct, timeTakenMs)
        } else {
            if (correct) 1.0 else 0.0
        }

        val userK = if (userAreaAttempts < 30) 40.0 else 16.0
        val itemK = if (itemAttempts < 200) 16.0 else 8.0

        val nextUser = (userRating + userK * (effectiveResult - expected)).coerceIn(600.0, 1600.0)
        val nextItem = (itemRating + itemK * (expected - effectiveResult)).coerceIn(600.0, 1600.0)
        return EloUpdate(nextUser, nextItem, expected)
    }

    /**
     * Processing speed: accuracy first, then time-band credit.
     */
    fun speedPerformanceScore(correct: Boolean, timeTakenMs: Long): Double {
        if (!correct) return 0.0
        return when {
            timeTakenMs <= 5_000L -> 1.0
            timeTakenMs <= 10_000L -> 0.90
            timeTakenMs <= 16_000L -> 0.80
            else -> 0.65
        }
    }

    enum class SafetyNetAction {
        STEP_UP,
        HOLD,
        STEP_DOWN_WORKED_EXAMPLE,
        STEP_DOWN_STREAK_TWO_WRONG
    }

    /**
     * Evaluates last 20 answers per area to keep users in the 70-85% sweet spot.
     */
    fun evaluateSafetyNet(recentResults: List<Boolean>): SafetyNetAction {
        if (recentResults.size >= 2 && !recentResults[recentResults.lastIndex] && !recentResults[recentResults.lastIndex - 1]) {
            return SafetyNetAction.STEP_DOWN_STREAK_TWO_WRONG
        }
        if (recentResults.size < 5) return SafetyNetAction.HOLD
        val window = recentResults.takeLast(20)
        val rate = window.count { it }.toDouble() / window.size
        return when {
            rate > 0.85 -> SafetyNetAction.STEP_UP
            rate < 0.70 -> SafetyNetAction.STEP_DOWN_WORKED_EXAMPLE
            else -> SafetyNetAction.HOLD
        }
    }

    fun selectBestNextItem(
        pool: List<QuestionItem>,
        userRating: Double,
        safetyNet: SafetyNetAction
    ): QuestionItem? {
        if (pool.isEmpty()) return null
        val offset = when (safetyNet) {
            SafetyNetAction.STEP_UP -> 60.0
            SafetyNetAction.HOLD -> 0.0
            SafetyNetAction.STEP_DOWN_WORKED_EXAMPLE -> -110.0
            SafetyNetAction.STEP_DOWN_STREAK_TWO_WRONG -> -80.0
        }
        return pool.minByOrNull { item ->
            val isFourMcq = item.type != QuestionType.NUMBER_INPUT && item.options.size == 4
            val ideal = targetItemRating(userRating + offset, isFourMcq)
            abs(item.itemRating - ideal)
        }
    }

    /**
     * Difficulty-aware starter check scoring (not plain percent-correct) -> Level 1..5
     */
    fun computeStarterLevel(attempts: List<Pair<Int, Boolean>>): Pair<Int, Double> {
        if (attempts.isEmpty()) return 2 to 950.0
        var weightedScore = 0.0
        var maxWeight = 0.0
        attempts.forEach { (level, ok) ->
            val w = 0.6 + level * 0.35
            maxWeight += w
            if (ok) weightedScore += w
        }
        val ratio = if (maxWeight > 0) weightedScore / maxWeight else 0.5
        val level = when {
            ratio >= 0.86 -> 5
            ratio >= 0.68 -> 4
            ratio >= 0.48 -> 3
            ratio >= 0.28 -> 2
            else -> 1
        }
        val initialRating = levelDefaultRating(level)
        return level to initialRating
    }
}
