package com.example.model

enum class AgeMode(
    val id: String,
    val label: String,
    val rangeLabel: String,
    val isUnder13: Boolean,
    val isUnder18: Boolean,
    val isAdult: Boolean
) {
    TINY("tiny", "Tiny", "3–4", true, true, false),
    LITTLE("little", "Little", "5–7", true, true, false),
    EXPLORER("explorer", "Explorer", "8–12", true, true, false),
    TEEN("teen", "Teen", "13–17", false, true, false),
    ADULT("adult", "Adult", "18–35", false, false, true),
    CLASSIC("classic", "Classic", "36–60", false, false, true),
    COMFORT("comfort", "Comfort", "60+", false, false, true),
    UNKNOWN("unknown", "Not set", "Unknown", true, true, false);

    val effectiveMode: AgeMode
        get() = if (this == UNKNOWN) EXPLORER else this
}

enum class AppThemeMode(val label: String) {
    SYSTEM("Follow phone"),
    LIGHT("Warm Cream (Light)"),
    DARK("Deep Ink (Dark)")
}

enum class AppLanguage(val code: String, val displayName: String, val nativeName: String) {
    EN("en", "English", "English"),
    HI("hi", "Hindi", "हिन्दी"),
    GU("gu", "Gujarati (Ready)", "ગુજરાતી")
}

enum class CognitiveArea(
    val id: String,
    val title: String,
    val shortTitle: String,
    val littleTitle: String,
    val focusHint: String
) {
    VERBAL("verbal", "Verbal Comprehension", "Verbal", "Word Pictures", "meaning & context"),
    FLUID("fluid", "Fluid Reasoning", "Reasoning", "Color Patterns", "spotting the rule"),
    WORKING_MEMORY("working_memory", "Working Memory", "Working Mem", "Order Recall", "holding & reordering"),
    PROCESSING_SPEED("processing_speed", "Processing Speed", "Speed", "Star Search", "accuracy first, then pace"),
    VISUAL_SPATIAL("visual_spatial", "Visual-Spatial", "Spatial", "Shape Fit", "rotation & position"),
    QUANTITATIVE("quantitative", "Quantitative Reasoning", "Quant", "More or Less", "numbers & relationships"),
    CRYSTALLIZED("crystallized", "General Knowledge", "Knowledge", "World Facts", "facts & reasons"),
    SHORT_TERM("short_term", "Short-Term Memory", "Short Mem", "Find the Card", "what was just shown"),
    LONG_TERM("long_term", "Long-Term Retrieval", "Long Term", "Pair Recall", "connecting pairs"),
    LOGIC("logic", "Logical & Abstract", "Logic", "Belongs Together", "rules & deductions")
}

enum class ScenarioCategory(val id: String, val label: String) {
    EVERYDAY("everyday", "Everyday life"),
    TRAVEL("travel", "Travel & navigation"),
    PLANNING("planning", "Time & planning"),
    OBSERVATION("observation", "Memory & observation"),
    PROBLEM_SOLVING("problem_solving", "Logic & problem-solving")
}

enum class QuestionType {
    MULTIPLE_CHOICE,
    NUMBER_INPUT,
    PATTERN_MATRIX,
    ORDER_SEQUENCE,
    PAIRS_MATCH,
    MEMORY_GRID,
    SYMBOL_SEARCH,
    ROTATION_CHOICE,
    ODD_ONE_OUT,
    PICTURE_MATCH
}

enum class ItemStatus {
    DRAFT, REVIEW, PILOT, LIVE, RETIRED
}

data class GeneratorMeta(
    val name: String,
    val version: Int,
    val seed: Long
)

/**
 * Core question/item schema matching A9.
 * Visual payload carries structured data for Matrices, Rotation polyominoes, Memory grids, Symbol search, and Pairs.
 */
sealed class VisualPayload {
    data class MatrixGrid(
        val cells: List<MatrixCell?> // 9 cells, last is null (?)
    ) : VisualPayload()

    data class MatrixOptions(
        val optionCells: List<MatrixCell>
    ) : VisualPayload()

    data class PolyominoRotation(
        val targetShape: List<Pair<Int, Int>>,
        val rotatedDegree: Int,
        val optionShapes: List<List<Pair<Int, Int>>>
    ) : VisualPayload()

    data class MemoryGridPayload(
        val gridSize: Int,
        val highlightedCells: List<Int>,
        val flashMillis: Long
    ) : VisualPayload()

    data class SymbolSearchPayload(
        val targetSymbol: String,
        val gridSymbols: List<String>,
        val targetIndices: Set<Int>
    ) : VisualPayload()

    data class PairsPayload(
        val leftItems: List<String>,
        val rightItems: List<String>,
        val correctPairs: Map<Int, Int>
    ) : VisualPayload()

    data class SequencePayload(
        val itemsToOrder: List<String>,
        val expectedOrder: List<String>,
        val reverseInstruction: Boolean
    ) : VisualPayload()
}

data class MatrixCell(
    val shape: String, // "circle", "square", "triangle", "diamond"
    val count: Int,
    val fill: String,  // "solid", "striped", "outline"
    val colorIndex: Int, // paired with pattern, never color alone
    val rotationDeg: Int = 0
)

data class QuestionItem(
    val id: String,
    val area: CognitiveArea,
    val scenarioCategory: ScenarioCategory? = null,
    val ageModes: Set<AgeMode>,
    val difficultyLevel: Int, // 1..5
    val itemRating: Double,
    val language: String = "en",
    val type: QuestionType,
    val stem: String,
    val options: List<String> = emptyList(),
    val correctIndex: Int = 0,
    val openAnswer: String? = null,
    val explanationSteps: List<String>,
    val hints: List<String>, // 2 progressive hints
    val generator: GeneratorMeta? = null,
    val variantGroup: String,
    val reviewer: String = "editorial-v1",
    val status: ItemStatus = ItemStatus.LIVE,
    val tags: List<String> = emptyList(),
    val visualPayload: VisualPayload? = null,
    val optionVisuals: VisualPayload.MatrixOptions? = null,
    val isReviewVariant: Boolean = false,
    val choiceReason: String = "Matched to your current skill pace"
)

data class ComfortSettings(
    val textScale: Float = 1.0f, // 1.0f to 2.0f
    val reduceMotion: Boolean = false,
    val extraTime: Boolean = false,
    val highContrast: Boolean = false,
    val simpleLayout: Boolean = false,
    val dyslexiaFriendlyFont: Boolean = false,
    val leftHandReach: Boolean = false,
    val ttsReadAloud: Boolean = false,
    val showCaptions: Boolean = true
)

enum class IdentityKind { AVATAR, PHOTO }

data class AvatarRecipe(
    val version: Int = 1,
    val baseId: String = "N-A-01",
    val skinToneId: String = "tone_06",
    val faceShape: String = "oval",
    val eyeShape: String = "round",
    val eyeColorId: String = "brown",
    val hairStyle: String = "wavy_bob",
    val hairColorId: String = "dark_brown",
    val outfitTop: String = "tee",
    val outfitColorId: String = "violet",
    val accessory: String = "glasses_round",
    val petType: String = "none",
    val petColorId: String = "cream",
    val backgroundId: String = "gradient_violet",
    val frameId: String = "none"
)

enum class PhotoVisibility(val label: String) {
    ONLY_ME("Only me"),
    FRIENDS("Friends only"),
    NOBODY("Hidden everywhere")
}

enum class OccupationRole(
    val id: String,
    val label: String,
    val shortLabel: String,
    val inferredDefaultAgeMode: AgeMode
) {
    SCHOOL("school", "Student in School", "School", AgeMode.TEEN),
    COLLEGE("college", "College Student", "College", AgeMode.ADULT),
    POST_GRAD("post_grad", "Post-Graduate", "Post-Grad", AgeMode.ADULT),
    BUSINESS("business", "Business / Founder", "Business", AgeMode.CLASSIC),
    JOB("job", "Job / Working Pro", "Job", AgeMode.ADULT),
    HOMEMAKER("homemaker", "Homemaker / Explorer", "Explorer", AgeMode.CLASSIC),
    OTHER("other", "Other", "Other", AgeMode.ADULT)
}

object AgeInference {
    data class InferenceResult(
        val ageMode: AgeMode,
        val birthYearHint: Int
    )

    fun inferFromEmailAndRole(email: String?, role: OccupationRole): InferenceResult {
        val clean = email?.trim()?.lowercase().orEmpty()
        val localPart = clean.substringBefore('@')
        val yearMatch = Regex("(19[4-9]\\d|20[0-1]\\d)").find(localPart)
        val detectedYear = yearMatch?.value?.toIntOrNull() ?: 0
        val currentYear = 2026
        val estimatedAge = if (detectedYear in 1945..2019) currentYear - detectedYear else null

        val inferredMode = when {
            estimatedAge != null -> when {
                estimatedAge < 5 -> AgeMode.TINY
                estimatedAge <= 7 -> AgeMode.LITTLE
                estimatedAge <= 12 -> AgeMode.EXPLORER
                estimatedAge <= 17 -> AgeMode.TEEN
                estimatedAge <= 35 -> AgeMode.ADULT
                estimatedAge <= 59 -> AgeMode.CLASSIC
                else -> AgeMode.COMFORT
            }
            ".edu" in clean || "student" in clean || "college" in clean -> when (role) {
                OccupationRole.SCHOOL -> AgeMode.TEEN
                else -> AgeMode.ADULT
            }
            else -> role.inferredDefaultAgeMode
        }
        return InferenceResult(ageMode = inferredMode, birthYearHint = detectedYear)
    }
}

enum class ChallengeMode(val id: String, val label: String) {
    TRIVIA("TRIVIA", "Trivia"),
    PUZZLE_RUSH("PUZZLE_RUSH", "Puzzle Rush"),
    MIXED("MIXED", "Mixed Brain")
}

data class ChallengeRoomModel(
    val roomCode: String = "",
    val hostUid: String = "",
    val hostName: String = "Player 1",
    val title: String = "KnowIQ Speed Duel",
    val mode: ChallengeMode = ChallengeMode.MIXED,
    val worldId: String = "ALL",
    val questionCount: Int = 5,
    val timeLimitSeconds: Int = 90,
    val seed: Long = 1001L,
    val status: String = "WAITING", // WAITING, ACTIVE, FINISHED
    val participantUids: List<String> = emptyList(),
    val hostFinished: Boolean = false,
    val hostScore: Int = 0,
    val hostCorrect: Int = 0,
    val hostElapsedMs: Long = 0L,
    val guestUid: String? = null,
    val guestName: String? = null,
    val guestFinished: Boolean = false,
    val guestScore: Int = 0,
    val guestCorrect: Int = 0,
    val guestElapsedMs: Long = 0L,
    val winnerUid: String? = null,
    val winnerName: String? = null
)

data class UserProfile(
    val id: String = "local_user",
    val nickname: String = "Explorer",
    val country: String = "India",
    val occupationRole: OccupationRole = OccupationRole.OTHER,
    val occupationCustom: String = "",
    val inferredBirthYearHint: Int = 0,
    val ageMode: AgeMode = AgeMode.ADULT,
    val language: AppLanguage = AppLanguage.EN,
    val identityKind: IdentityKind = IdentityKind.AVATAR,
    val avatarRecipe: AvatarRecipe = AvatarRecipe(),
    val photoUri: String? = null,
    val photoZoom: Float = 1.0f,
    val photoVisibility: PhotoVisibility = PhotoVisibility.ONLY_ME,
    val parentApprovedPhoto: Boolean = false,
    val parentConsentVerified: Boolean = false,
    val dailyGoalMinutes: Int = 10,
    val motivation: String = "Curiosity",
    val reminderEnabled: Boolean = false,
    val reminderHour: Int = 19,
    val reminderMinute: Int = 0,
    val promoOptIn: Boolean = false,
    val isGuest: Boolean = true,
    val accountEmail: String? = null,
    val onboardingComplete: Boolean = false,
    val starterCheckComplete: Boolean = false,
    val isPremium: Boolean = false,
    val leaguesEnabled: Boolean = false,
    val reduceSocialPressure: Boolean = false,
    val inviteCode: String = "KQ-7294",
    val challengeWins: Int = 0,
    val challengePlayed: Int = 0
)

data class AreaProgress(
    val area: CognitiveArea,
    val rating: Double = 800.0,
    val totalAttempts: Int = 0,
    val recentResults: List<Boolean> = emptyList(), // last 20
    val historyRatings: List<Double> = listOf(800.0),
    val starterLevel: Int = 1 // 1..5, starts at Beginner Level 1
) {
    val level: Int
        get() = when {
            rating < 860 -> 1
            rating < 960 -> 2
            rating < 1060 -> 3
            rating < 1160 -> 4
            else -> 5
        }

    val statusLabel: String
        get() = when {
            level >= 4 -> "Strong"
            level >= 2 -> "Developing"
            else -> "Needs practice"
        }
}

data class ReviewEntry(
    val variantGroup: String,
    val area: CognitiveArea,
    val intervalDays: Int = 1,
    val nextReviewEpochDay: Long,
    val lastReviewEpochDay: Long,
    val consecutiveSuccesses: Int = 0,
    val missesLast14Days: Int = 0,
    val needsWorkedExample: Boolean = false,
    val lastAttemptDates: List<Long> = emptyList()
) {
    val needsPracticeLabel: Boolean
        get() = missesLast14Days >= 2
}

data class MistakeRecord(
    val id: String,
    val item: QuestionItem,
    val userAnswerText: String,
    val correctAnswerText: String,
    val attemptsCount: Int,
    val lastReviewedEpochDay: Long,
    val nextReviewEpochDay: Long,
    val retentionHistory: List<Boolean>
)

data class AttemptRecord(
    val id: String,
    val itemId: String,
    val area: CognitiveArea,
    val generatorName: String?,
    val generatorVersion: Int?,
    val seed: Long?,
    val userAnswer: String,
    val correct: Boolean,
    val timeTakenMs: Long,
    val hintUsedCount: Int,
    val epochDay: Long,
    val timestampMs: Long,
    val synced: Boolean = false
)

data class StreakState(
    val currentStreak: Int = 0,
    val longestStreak: Int = 0,
    val freezesHeld: Int = 1, // max 2, earn 1 per 7 completed days
    val completedEpochDays: Set<Long> = emptySet(),
    val frozenEpochDays: Set<Long> = emptySet(),
    val pauseUntilEpochDay: Long? = null,
    val missedDayForRepair: Long? = null,
    val repairSessionsCompleted: Int = 0,
    val repairedEpochDays: Set<Long> = emptySet(),
    val xp: Int = 0,
    val triesUsedToday: Int = 0,
    val extraTriesEarnedToday: Int = 0,
    val heartsUsedToday: Int = 0,
    val lastActiveEpochDay: Long = 0L,
    val dailyChallengeDoneDay: Long = -1L,
    val completedSessionKeys: Set<String> = emptySet() // idempotency
) {
    val engagementLevel: Int get() = (xp / 60) + 1

    val engagementTitle: String
        get() = when (engagementLevel) {
            in 1..5 -> "Curious Beginner"
            in 6..10 -> "Skill Explorer"
            in 11..20 -> "Brain Adventurer"
            in 21..35 -> "Logic Master"
            in 36..50 -> "Cognitive Champion"
            else -> "KnowIQ Legend"
        }
}

enum class SessionMode(val label: String, val count: Int, val xpBase: Int, val minutesLabel: String) {
    QUICK("Quick Challenge", 5, 5, "1–2 min"),
    DAILY("Daily Challenge", 10, 15, "2–3 min"),
    DEEP("Deep Practice", 15, 20, "4–5 min"),
    STARTER("Starter Check", 20, 25, "6–8 min"),
    DAILY_PUZZLE("Daily KnowIQ Puzzle", 1, 10, "1 min"),
    MONTHLY_CHECK("Monthly Unseen Check", 10, 25, "3 min"),
    WORLD_TASK("World Quest", 10, 15, "2–4 min"),
    DAILY_SPARK("Daily Spark", 8, 15, "1–2 min"),
    BOSS_GATEKEEPER("Gatekeeper Boss", 12, 30, "3–5 min"),
    GUARDIAN_SHOWDOWN("World Guardian", 14, 50, "4–6 min"),
    SHARE_CHALLENGE("Speed Duel", 5, 25, "1–2 min")
}

enum class FeedbackKind {
    CORRECT, NOT_THIS_TIME, HINT, STEP_BY_STEP, COMEBACK
}

data class MissionItem(
    val id: String,
    val title: String,
    val current: Int,
    val target: Int,
    val isWeekly: Boolean = false
) {
    val completed: Boolean get() = current >= target
}

data class AchievementItem(
    val id: String,
    val group: String, // Daily, Consistency, Skill, Comeback
    val title: String,
    val description: String,
    val unlocked: Boolean
)

data class FeatureFlags(
    val streakRepairEnabled: Boolean = true,
    val splashLogoAnimation: Boolean = true,
    val offlineCacheEnabled: Boolean = true,
    val scenarioTagsEnabled: Boolean = true
)

enum class ShareTemplate(val id: String, val title: String, val subtitle: String) {
    STREAK_FLAME("streak_flame", "Streak Flame", "Keep the daily rhythm"),
    MILESTONE_BADGE("milestone", "Milestone Badge", "Celebrating consistency"),
    WEEKLY_RING("weekly_ring", "Weekly Ring", "5+ days this week"),
    DAILY_PUZZLE("daily_puzzle", "Daily Puzzle Grid", "Spoiler-free check"),
    SKILL_SPOTLIGHT("skill_spotlight", "Skill Spotlight", "Today's focus area"),
    LEVEL_UP("level_up", "Level-Up", "Engagement milestone"),
    COMEBACK("comeback", "Comeback", "Back in motion"),
    STARTER_PROFILE("starter_profile", "Starter Profile", "Where I began"),
    MONTHLY_GROWTH("monthly_growth", "Monthly Growth", "Unseen check progress"),
    MISTAKE_MASTER("mistake_master", "Mistake Master", "Reviewed & learned")
}

data class DemoFriend(
    val id: String,
    val nickname: String,
    val streak: Int,
    val weeklyGoalProgress: Int,
    val avatar: AvatarRecipe,
    val isBlocked: Boolean = false
)
