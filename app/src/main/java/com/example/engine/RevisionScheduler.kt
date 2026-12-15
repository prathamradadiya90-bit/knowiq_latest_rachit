package com.example.engine

import com.example.model.CognitiveArea
import com.example.model.ReviewEntry

/**
 * Smart Revision Scheduler using 1, 3, 7, 16, 30-day intervals.
 * - Correct without hint -> lengthen interval
 * - Correct with hint -> hold / slight lengthen
 * - Wrong -> shorten interval
 * - Label "needs practice" ONLY after >= 2 misses within 14 days
 */
object RevisionScheduler {

    val intervals = listOf(1, 3, 7, 16, 30)

    fun updateReview(
        existing: ReviewEntry?,
        variantGroup: String,
        area: CognitiveArea,
        correct: Boolean,
        hintUsed: Boolean,
        todayEpochDay: Long
    ): ReviewEntry {
        val recentMissDates = (existing?.lastAttemptDates ?: emptyList())
            .filter { todayEpochDay - it <= 14L } + if (!correct) listOf(todayEpochDay) else emptyList()

        val currentIdx = intervals.indexOf(existing?.intervalDays ?: 1).coerceAtLeast(0)

        val nextIdx: Int
        val nextSuccessStreak: Int
        val workedExampleNeeded: Boolean

        if (correct) {
            nextSuccessStreak = (existing?.consecutiveSuccesses ?: 0) + 1
            nextIdx = if (hintUsed) {
                currentIdx // hold when solved with hint
            } else {
                (currentIdx + 1).coerceAtMost(intervals.lastIndex)
            }
            workedExampleNeeded = false
        } else {
            nextSuccessStreak = 0
            nextIdx = 0 // reset to 1-day interval
            workedExampleNeeded = recentMissDates.size >= 2
        }

        val nextInterval = intervals[nextIdx]
        return ReviewEntry(
            variantGroup = variantGroup,
            area = area,
            intervalDays = nextInterval,
            nextReviewEpochDay = todayEpochDay + nextInterval,
            lastReviewEpochDay = todayEpochDay,
            consecutiveSuccesses = nextSuccessStreak,
            missesLast14Days = recentMissDates.size,
            needsWorkedExample = workedExampleNeeded,
            lastAttemptDates = recentMissDates
        )
    }
}
