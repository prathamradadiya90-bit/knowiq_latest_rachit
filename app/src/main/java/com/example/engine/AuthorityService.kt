package com.example.engine

import com.example.model.AchievementItem
import com.example.model.FeatureFlags
import com.example.model.MissionItem
import com.example.model.SessionMode
import com.example.model.StreakState

// MOVE SERVER-SIDE
/**
 * AuthorityService owns streak updates, freezes, repairs, pauses, XP, tries/hearts,
 * and entitlements. Strictly separated so a server/Supabase RPC can replace it in production.
 */
object AuthorityService {

    const val MAX_FREE_TRIES_PER_DAY = 3
    const val MAX_EXTRA_TRIES_CAP = 5
    const val MAX_HEARTS_PER_DAY = 5
    const val MAX_FREEZES_HELD = 2
    const val MAX_PAUSE_DAYS = 14L

    data class MilestoneInfo(val days: Int, val title: String, val badgeName: String)

    val milestones = listOf(
        MilestoneInfo(3, "First Steps", "First Steps"),
        MilestoneInfo(7, "One Week Champion", "7-Day Flame"),
        MilestoneInfo(14, "Consistency Explorer", "2-Week Explorer"),
        MilestoneInfo(30, "Monthly Achiever", "30-Day Achiever"),
        MilestoneInfo(50, "Dedicated Thinker", "50-Day Thinker"),
        MilestoneInfo(100, "Cognitive Champion", "100-Day Champion"),
        MilestoneInfo(365, "KnowIQ Legend", "365-Day Legend")
    )

    // MOVE SERVER-SIDE
    fun normalizeForNewDay(state: StreakState, todayEpochDay: Long, flags: FeatureFlags): StreakState {
        if (state.lastActiveEpochDay == 0L || state.lastActiveEpochDay == todayEpochDay) {
            return state
        }
        val gap = todayEpochDay - state.lastActiveEpochDay
        var updated = state.copy(
            triesUsedToday = 0,
            extraTriesEarnedToday = 0,
            heartsUsedToday = 0,
            lastActiveEpochDay = todayEpochDay
        )

        if (gap <= 1L) return updated

        // Check each missed day between lastActiveEpochDay+1 .. todayEpochDay-1
        var currentStreak = updated.currentStreak
        var freezes = updated.freezesHeld
        val frozenDays = updated.frozenEpochDays.toMutableSet()
        var repairCandidateDay: Long? = null

        val pausedUntil = updated.pauseUntilEpochDay
        for (missedDay in (state.lastActiveEpochDay + 1) until todayEpochDay) {
            if (missedDay in updated.completedEpochDays || missedDay in frozenDays || missedDay in updated.repairedEpochDays) {
                continue
            }
            if (pausedUntil != null && missedDay <= pausedUntil) {
                frozenDays.add(missedDay)
                continue
            }
            if (freezes > 0) {
                freezes -= 1
                frozenDays.add(missedDay)
            } else {
                // Missed without freeze; eligible for 48h repair if it's within 2 days of today
                if (flags.streakRepairEnabled && (todayEpochDay - missedDay) <= 2L) {
                    repairCandidateDay = missedDay
                }
                currentStreak = 0
            }
        }

        updated = updated.copy(
            currentStreak = currentStreak,
            freezesHeld = freezes,
            frozenEpochDays = frozenDays,
            missedDayForRepair = repairCandidateDay,
            repairSessionsCompleted = if (repairCandidateDay == null) 0 else updated.repairSessionsCompleted
        )
        return updated
    }

    // MOVE SERVER-SIDE
    fun canStartSession(state: StreakState, isPremium: Boolean, todayEpochDay: Long): Boolean {
        val norm = if (state.lastActiveEpochDay != todayEpochDay) state.copy(triesUsedToday = 0, extraTriesEarnedToday = 0, heartsUsedToday = 0) else state
        if (isPremium) {
            return norm.heartsUsedToday < MAX_HEARTS_PER_DAY
        }
        val totalAllowed = (MAX_FREE_TRIES_PER_DAY + norm.extraTriesEarnedToday)
            .coerceAtMost(MAX_FREE_TRIES_PER_DAY + MAX_EXTRA_TRIES_CAP)
        return norm.triesUsedToday < totalAllowed
    }

    // MOVE SERVER-SIDE
    fun consumeTryOnStart(state: StreakState, isPremium: Boolean, todayEpochDay: Long): StreakState {
        val base = if (state.lastActiveEpochDay != todayEpochDay) {
            state.copy(triesUsedToday = 0, extraTriesEarnedToday = 0, heartsUsedToday = 0, lastActiveEpochDay = todayEpochDay)
        } else state

        return if (isPremium) {
            base.copy(heartsUsedToday = (base.heartsUsedToday + 1).coerceAtMost(MAX_HEARTS_PER_DAY))
        } else {
            base.copy(triesUsedToday = base.triesUsedToday + 1)
        }
    }

    // MOVE SERVER-SIDE
    fun grantRewardedAdTry(state: StreakState, isAdult: Boolean): StreakState {
        if (!isAdult) return state
        if (state.extraTriesEarnedToday >= MAX_EXTRA_TRIES_CAP) return state
        return state.copy(extraTriesEarnedToday = state.extraTriesEarnedToday + 1)
    }

    // MOVE SERVER-SIDE
    fun completeSession(
        state: StreakState,
        sessionKey: String,
        mode: SessionMode,
        todayEpochDay: Long,
        readAllExplanations: Boolean,
        rushedAnswersCount: Int,
        flags: FeatureFlags
    ): Pair<StreakState, MilestoneInfo?> {
        if (sessionKey in state.completedSessionKeys) {
            return state to null // Idempotent: no duplicate credit
        }
        val normalized = normalizeForNewDay(state, todayEpochDay, flags)
        val alreadyDoneToday = todayEpochDay in normalized.completedEpochDays
        val newCompleted = normalized.completedEpochDays + todayEpochDay

        var newStreak = if (alreadyDoneToday) normalized.currentStreak else normalized.currentStreak + 1
        var freezes = normalized.freezesHeld
        if (!alreadyDoneToday && newCompleted.size % 7 == 0 && freezes < MAX_FREEZES_HELD) {
            freezes += 1
        }

        // Streak repair check (2 sessions within 48h restores missed day if no freeze covered it)
        var repairDay = normalized.missedDayForRepair
        var repairCount = normalized.repairSessionsCompleted
        val repairedDays = normalized.repairedEpochDays.toMutableSet()
        if (flags.streakRepairEnabled && repairDay != null && (todayEpochDay - repairDay) <= 2L) {
            repairCount += 1
            if (repairCount >= 2) {
                repairedDays.add(repairDay)
                newStreak = computeContinuousStreak(newCompleted + normalized.frozenEpochDays + repairedDays, todayEpochDay)
                repairDay = null
                repairCount = 0
            }
        }

        // Anti-rush XP: omit bonus XP if answers were submitted implausibly fast
        val explanationBonus = if (readAllExplanations && rushedAnswersCount == 0) 5 else 0
        val earnedXp = if (rushedAnswersCount > 2) (mode.xpBase / 2).coerceAtLeast(2) else (mode.xpBase + explanationBonus)

        val milestoneHit = if (!alreadyDoneToday) {
            milestones.firstOrNull { it.days == newStreak }
        } else null

        val milestoneXp = if (milestoneHit != null) 25 else 0
        val dailyChallengeDoneDay = if (mode == SessionMode.DAILY || mode == SessionMode.DAILY_SPARK || mode == SessionMode.WORLD_TASK) todayEpochDay else normalized.dailyChallengeDoneDay

        val next = normalized.copy(
            currentStreak = newStreak,
            longestStreak = maxOf(normalized.longestStreak, newStreak),
            freezesHeld = freezes,
            completedEpochDays = newCompleted,
            missedDayForRepair = repairDay,
            repairSessionsCompleted = repairCount,
            repairedEpochDays = repairedDays,
            xp = normalized.xp + earnedXp + milestoneXp,
            lastActiveEpochDay = todayEpochDay,
            dailyChallengeDoneDay = dailyChallengeDoneDay,
            completedSessionKeys = normalized.completedSessionKeys + sessionKey
        )
        return next to milestoneHit
    }

    private fun computeContinuousStreak(activeDays: Set<Long>, todayEpochDay: Long): Int {
        var count = 0
        var day = todayEpochDay
        while (day in activeDays) {
            count++
            day--
        }
        return count
    }

    fun activatePause(state: StreakState, todayEpochDay: Long, days: Long): StreakState {
        val clamped = days.coerceIn(1L, MAX_PAUSE_DAYS)
        return state.copy(pauseUntilEpochDay = todayEpochDay + clamped)
    }

    fun weeklyDaysCompleted(state: StreakState, todayEpochDay: Long): Int {
        val start = todayEpochDay - 6L
        return (start..todayEpochDay).count {
            it in state.completedEpochDays || it in state.frozenEpochDays || it in state.repairedEpochDays
        }
    }

    fun buildDailyMissions(
        state: StreakState,
        todayEpochDay: Long,
        areasPracticedToday: Int,
        mistakesReviewedToday: Int
    ): List<MissionItem> = listOf(
        MissionItem(
            id = "m_daily_challenge",
            title = "Complete today's challenge",
            current = if (todayEpochDay in state.completedEpochDays) 1 else 0,
            target = 1
        ),
        MissionItem(
            id = "m_two_areas",
            title = "Practise two skill areas",
            current = areasPracticedToday.coerceAtMost(2),
            target = 2
        ),
        MissionItem(
            id = "m_three_mistakes",
            title = "Review three mistakes",
            current = mistakesReviewedToday.coerceAtMost(3),
            target = 3
        )
    )

    fun buildWeeklyQuests(
        sessionsThisWeek: Int,
        distinctAreasCount: Int,
        mistakesReviewedWeek: Int,
        visualChallengesWeek: Int
    ): List<MissionItem> = listOf(
        MissionItem("wq_5_sessions", "Complete 5 sessions", sessionsThisWeek.coerceAtMost(5), 5, true),
        MissionItem("wq_10_areas", "Explore all 10 areas", distinctAreasCount.coerceAtMost(10), 10, true),
        MissionItem("wq_10_mistakes", "Review 10 mistakes", mistakesReviewedWeek.coerceAtMost(10), 10, true),
        MissionItem("wq_3_visual", "Finish 3 visual challenges", visualChallengesWeek.coerceAtMost(3), 3, true)
    )

    fun buildAchievements(
        state: StreakState,
        totalCorrect: Int,
        repairedCount: Int
    ): List<AchievementItem> = listOf(
        AchievementItem("ach_first", "Daily", "First Spark", "Complete your first KnowIQ session.", state.completedEpochDays.isNotEmpty()),
        AchievementItem("ach_week", "Consistency", "One Week Champion", "Reach a 7-day learning rhythm.", state.longestStreak >= 7),
        AchievementItem("ach_30", "Consistency", "Monthly Achiever", "Reach a 30-day learning rhythm.", state.longestStreak >= 30),
        AchievementItem("ach_skill_25", "Skill", "Steady Thinker", "Demonstrate accuracy across 25+ questions.", totalCorrect >= 25),
        AchievementItem("ach_comeback", "Comeback", "Right Back On Track", "Return after a break or repair a streak.", repairedCount > 0 || state.completedEpochDays.size >= 3)
    )
}
