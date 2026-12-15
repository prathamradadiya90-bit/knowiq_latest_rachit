package com.example.model

import androidx.compose.ui.graphics.Color

enum class TaskType(val label: String) {
    CORE("Core"),
    SIDE("Side Quest"),
    MYSTERY("Mystery"),
    BOSS("Gatekeeper Boss"),
    SECRET("Secret Island"),
    GUARDIAN("World Guardian")
}

enum class TaskTwist(val label: String, val description: String) {
    DOUBLE_SPARKS("Double Sparks", "+2× Sparks on completion"),
    HINT_HELPER("Hint Helper", "1 extra free hint highlighted"),
    STORY_SCENE("Story Scene", "Includes a guide mid-task note"),
    PICTURE_BOOST("Picture Boost", "Extra visual clues"),
    RAPID_ROUND("Warm Sprint", "Snappy final 3 puzzles (untimed for score)"),
    QUOS_CHOICE("Quo's Choice", "Bonus star sparkle from Quo")
}

data class WorldSpec(
    val id: String,              // C01..C10
    val number: Int,             // 1..10
    val title: String,
    val subtitle: String,
    val whatPlayersLearn: String,
    val mainArea: CognitiveArea,
    val guideName: String,
    val guideSpecies: String,
    val guideGreetingEn: String,
    val guideGreetingHi: String,
    val accentColorHex: Long,
    val unitNames: List<String>,
    val reserveUnitNames: List<String>,
    val skins: List<String>,
    val isFreeWorld: Boolean
) {
    val accentColor: Color get() = Color(accentColorHex)
}

data class BlueprintTask(
    val id: String,              // e.g. C01-U01-T001
    val chapterId: String,
    val unitId: String,          // e.g. C01-U01
    val type: TaskType,
    val questionCount13Plus: Int,
    val skin: String,
    val baseDifficulty: Int,     // 1..5 gradual progression
    val funFactText: String,
    val funFactSource: String
) {
    fun scaledQuestionCount(ageMode: AgeMode): Int {
        val eff = ageMode.effectiveMode
        return when {
            eff == AgeMode.TINY || eff == AgeMode.LITTLE ->
                kotlin.math.ceil(questionCount13Plus * 0.55).toInt().coerceIn(4, 8)
            eff == AgeMode.EXPLORER ->
                kotlin.math.ceil(questionCount13Plus * 0.80).toInt().coerceIn(6, 12)
            else -> questionCount13Plus
        }
    }
}

data class BlueprintUnit(
    val id: String,              // e.g. C01-U01
    val chapterId: String,
    val indexInChapter: Int,     // 0-based
    val title: String,
    val baseDifficulty: Int,     // 1..5, starts at 1 in early units
    val requiredCoreToUnlockNext: Int,
    val tasks: List<BlueprintTask>,
    val learningOutcomes: List<String>
) {
    val coreTasks: List<BlueprintTask> get() = tasks.filter { it.type == TaskType.CORE }
    val sideTasks: List<BlueprintTask> get() = tasks.filter { it.type == TaskType.SIDE }
    val mysteryTasks: List<BlueprintTask> get() = tasks.filter { it.type == TaskType.MYSTERY }
    val bossTask: BlueprintTask? get() = tasks.firstOrNull { it.type == TaskType.BOSS }
}

data class BlueprintChapter(
    val spec: WorldSpec,
    val units: List<BlueprintUnit>,
    val secretTasks: List<BlueprintTask>,
    val guardianTask: BlueprintTask
) {
    val totalTasks: Int get() = units.sumOf { it.tasks.size } + secretTasks.size + 1
    val totalQuestions13Plus: Int
        get() = units.sumOf { u -> u.tasks.sumOf { it.questionCount13Plus } } +
            secretTasks.sumOf { it.questionCount13Plus } +
            guardianTask.questionCount13Plus
}

data class BlueprintSummary(
    val chapterCount: Int,
    val unitCount: Int,
    val taskCount: Int,
    val questionCount13Plus: Int,
    val perWorldCounts: List<WorldBlueprintCounts>
)

data class WorldBlueprintCounts(
    val chapterId: String,
    val title: String,
    val units: Int,
    val core: Int,
    val side: Int,
    val mystery: Int,
    val boss: Int,
    val secret: Int,
    val guardian: Int,
    val totalTasks: Int,
    val totalQuestions: Int
)

data class TaskRecord(
    val taskId: String,
    val stars: Int = 0,          // 0..3
    val bestAccuracyPct: Int = 0,
    val playCount: Int = 0,
    val twistUsed: String? = null
)

data class FunFactCard(
    val taskId: String,
    val worldId: String,
    val unitTitle: String,
    val fact: String,
    val sourceNote: String,
    val isFavorite: Boolean = false,
    val isNew: Boolean = true,
    val reported: Boolean = false
)

data class QuoWardrobeItem(
    val id: String,
    val title: String,
    val costSparks: Int,
    val emojiBadge: String,
    val description: String
)

data class StickerSpec(
    val id: String,
    val chapterId: String,
    val title: String,
    val description: String,
    val emojiBadge: String,
    val costSparks: Int,
    val bossUnlockedOnly: Boolean = false
)

data class ContentFactoryRow(
    val worldId: String,
    val worldTitle: String,
    val trackLabel: String,
    val generatedCount: Int,
    val draftCount: Int,
    val reviewedCount: Int,
    val liveCount: Int
)

data class GameProgressState(
    val layoutSeed: Long = 20261211L,
    val sparks: Int = 10,
    val energyBolts: Int = 8,
    val maxEnergyBolts: Int = 8,
    val lastBoltRegenMs: Long = 0L,
    val kidsMinutesPlayedToday: Int = 0,
    val kidsDailyLimitMinutes: Int = 20,
    val kidsLastPlayedDay: Long = 0L,
    val continuousSessionMinutes: Int = 0,
    val taskRecords: Map<String, TaskRecord> = emptyMap(),
    val restoredPages: Set<String> = emptySet(),       // C01..C10 Golden Pages
    val unlockedStickers: Set<String> = emptySet(),
    val visitedWorldIds: Set<String> = emptySet(),
    val ambientAudioEnabled: Boolean = false,          // Muted by default per spec
    val collectedFacts: List<FunFactCard> = emptyList(),
    val ownedWardrobeIds: Set<String> = setOf("wardrobe_classic"),
    val equippedWardrobeId: String = "wardrobe_classic",
    val unlockAllDevOverride: Boolean = false
)
