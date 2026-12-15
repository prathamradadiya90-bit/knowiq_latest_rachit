package com.example.engine

import com.example.model.AgeMode
import com.example.model.AppLanguage
import com.example.model.AreaProgress
import com.example.model.CognitiveArea
import com.example.model.MistakeRecord
import com.example.model.QuestionItem
import com.example.model.QuestionType
import com.example.model.ReviewEntry
import com.example.model.ScenarioCategory
import com.example.model.SessionMode

/**
 * Pure Kotlin SessionPlanner:
 * - 5-day 2-area rotation covering all 10 areas
 * - Default 10q session: ~5 new, 3 scheduled reviews, 2 mistake revisions (skips empty slots)
 * - 30-day repeat exclusion when pool allows
 * - Review questions always generate/pick a NEW variant, never identical ID
 * - Deterministic Daily KnowIQ Puzzle released at local midnight per age mode
 */
object SessionPlanner {

    private val rotationPairs: List<Pair<CognitiveArea, CognitiveArea>> = listOf(
        CognitiveArea.FLUID to CognitiveArea.VERBAL,
        CognitiveArea.QUANTITATIVE to CognitiveArea.SHORT_TERM,
        CognitiveArea.VISUAL_SPATIAL to CognitiveArea.CRYSTALLIZED,
        CognitiveArea.WORKING_MEMORY to CognitiveArea.LOGIC,
        CognitiveArea.PROCESSING_SPEED to CognitiveArea.LONG_TERM
    )

    fun todaysAreas(epochDay: Long): Pair<CognitiveArea, CognitiveArea> {
        val index = ((epochDay % 5L) + 5L).toInt() % 5
        return rotationPairs[index]
    }

    /**
     * Builds the full searchable catalog (100+ items spanning all 10 areas and L1-L5)
     * plus deterministic generated items.
     */
    fun buildCatalog(seedBase: Long = 20261211L): List<QuestionItem> {
        val items = mutableListOf<QuestionItem>()
        items.addAll(SeedBankWritten.allWrittenItems)
        items.addAll(SeedBankKidsAndHindi.kidsItems)
        items.addAll(SeedBankKidsAndHindi.hindiStarterItems)

        // Generate 70+ parametric items across levels 1..5 for generated areas
        for (lvl in 1..5) {
            items.add(Generators.generateNumberSeries(seedBase + lvl * 101L, lvl, if (lvl % 2 == 0) ScenarioCategory.PLANNING else null))
            items.add(Generators.generateNumberSeries(seedBase + lvl * 103L + 17L, lvl, ScenarioCategory.EVERYDAY))
            items.add(Generators.generateMatrix(seedBase + lvl * 211L, lvl))
            items.add(Generators.generateMatrix(seedBase + lvl * 223L + 31L, lvl))
            items.add(Generators.generateRotation(seedBase + lvl * 307L, lvl))
            items.add(Generators.generateMemoryGrid(seedBase + lvl * 401L, lvl))
            items.add(Generators.generateWorkingMemoryOrder(seedBase + lvl * 503L, lvl))
            items.add(Generators.generateSymbolSearch(seedBase + lvl * 601L, lvl))
            items.add(Generators.generateLongTermPairs(seedBase + lvl * 701L, lvl))
        }
        return items.filter { ItemValidators.validate(it).valid }
    }

    fun buildDailyPuzzle(
        ageMode: AgeMode,
        epochDay: Long,
        language: AppLanguage,
        avgRating: Double = 800.0
    ): QuestionItem {
        val effective = ageMode.effectiveMode
        if (effective == AgeMode.TINY || effective == AgeMode.LITTLE) {
            val kids = SeedBankKidsAndHindi.kidsItems
            val idx = ((epochDay % kids.size) + kids.size).toInt() % kids.size
            return kids[idx].copy(
                id = "daily_puzzle_kid_$epochDay",
                choiceReason = "Today's Daily KnowIQ Discovery Puzzle"
            )
        }
        val gradualLevel = when {
            avgRating < 860.0 -> 1
            avgRating < 960.0 -> 2
            avgRating < 1080.0 -> 3
            avgRating < 1180.0 -> 4
            else -> 5
        }
        val puzzleSeed = epochDay * 7919L + 42L
        val rng = SeededRng(puzzleSeed)
        val pickType = rng.nextInt(3)
        val item = when (pickType) {
            0 -> Generators.generateNumberSeries(puzzleSeed, gradualLevel, ScenarioCategory.EVERYDAY)
            1 -> Generators.generateMatrix(puzzleSeed, gradualLevel)
            else -> Generators.generateRotation(puzzleSeed, gradualLevel)
        }
        return item.copy(
            id = "daily_puzzle_$epochDay",
            choiceReason = if (language == AppLanguage.HI) "आज की दैनिक KnowIQ पहेली (Level $gradualLevel)" else "Today's Daily KnowIQ Puzzle · Level $gradualLevel"
        )
    }

    fun buildStarterCheckSession(ageMode: AgeMode, language: AppLanguage, epochDay: Long): List<QuestionItem> {
        val effective = ageMode.effectiveMode
        val catalog = buildCatalog(epochDay)
        if (effective == AgeMode.TINY || effective == AgeMode.LITTLE) {
            // Playful 10-item discovery game (1 per area)
            return CognitiveArea.entries.mapNotNull { area ->
                catalog.firstOrNull { it.area == area && effective in it.ageModes }
            }.take(if (effective == AgeMode.TINY) 6 else 10)
        }

        // 20 questions: 2 per area spanning easy/medium/challenging
        val result = mutableListOf<QuestionItem>()
        CognitiveArea.entries.forEachIndexed { idx, area ->
            val preferredLang = if (language == AppLanguage.HI) {
                catalog.filter { it.area == area && it.language == "hi" }
            } else emptyList()
            val generalPool = catalog.filter { it.area == area && effective in it.ageModes && it.language == "en" }
            val combined = (preferredLang + generalPool).distinctBy { it.id }
            val picks = combined.sortedBy { it.difficultyLevel }
            if (picks.isNotEmpty()) {
                result.add(picks.first())
                val second = picks.getOrNull(picks.size / 2) ?: Generators.generateVariantForGroup(
                    "vg_${area.id}", area, 3, epochDay * 31L + idx
                )
                if (second != null && second.id != picks.first().id) {
                    result.add(second)
                } else {
                    result.add(picks.last())
                }
            }
        }
        return result.take(20)
    }

    fun planSession(
        mode: SessionMode,
        ageMode: AgeMode,
        language: AppLanguage,
        todayEpochDay: Long,
        areaProgress: Map<CognitiveArea, AreaProgress>,
        reviewQueue: List<ReviewEntry>,
        mistakes: List<MistakeRecord>,
        seenItemIdsLast30Days: Set<String>,
        focusArea: CognitiveArea? = null,
        focusScenario: ScenarioCategory? = null,
        sessionSeed: Long = System.currentTimeMillis()
    ): List<QuestionItem> {
        if (mode == SessionMode.DAILY_PUZZLE) {
            return listOf(buildDailyPuzzle(ageMode, todayEpochDay, language))
        }
        if (mode == SessionMode.STARTER) {
            return buildStarterCheckSession(ageMode, language, todayEpochDay)
        }

        val effective = ageMode.effectiveMode
        val targetCount = when {
            effective == AgeMode.TINY -> 4
            effective == AgeMode.LITTLE -> 6
            else -> mode.count
        }

        val rng = SeededRng(sessionSeed)
        val catalog = buildCatalog(todayEpochDay)
        val ageFiltered = catalog.filter { effective in it.ageModes }
            .ifEmpty { catalog }

        if (effective == AgeMode.TINY || effective == AgeMode.LITTLE) {
            val pool = if (focusArea != null) ageFiltered.filter { it.area == focusArea } else ageFiltered
            return rng.shuffled(pool).take(targetCount)
        }

        val (areaA, areaB) = todaysAreas(todayEpochDay)
        val targetAreas = when {
            focusArea != null -> listOf(focusArea)
            mode == SessionMode.MONTHLY_CHECK -> CognitiveArea.entries.toList()
            else -> listOf(areaA, areaB)
        }

        // Mix slots: ~5 new, 3 due reviews, 2 mistake revisions (for 10q; scaled proportionally)
        val reviewSlots = if (mode == SessionMode.MONTHLY_CHECK || focusScenario != null) 0 else (targetCount * 3) / 10
        val mistakeSlots = if (mode == SessionMode.MONTHLY_CHECK || focusScenario != null) 0 else (targetCount * 2) / 10

        val selected = mutableListOf<QuestionItem>()
        val usedIds = mutableSetOf<String>()

        // 1. Mistake revisions (must use a NEW variant if generator exists, never identical ID)
        mistakes.take(mistakeSlots).forEachIndexed { i, mistake ->
            val variant = Generators.generateVariantForGroup(
                mistake.item.variantGroup,
                mistake.item.area,
                mistake.item.difficultyLevel,
                sessionSeed + i * 97L + 7L
            )
            val candidate = if (variant != null && variant.id != mistake.item.id) {
                variant.copy(
                    isReviewVariant = true,
                    choiceReason = "New variant of a question you missed earlier"
                )
            } else {
                ageFiltered.firstOrNull {
                    it.area == mistake.item.area && it.id != mistake.item.id && it.id !in usedIds
                }?.copy(isReviewVariant = true, choiceReason = "Practising this concept again with a fresh angle")
            }
            if (candidate != null && candidate.id !in usedIds) {
                selected.add(candidate)
                usedIds.add(candidate.id)
            }
        }

        // 2. Due spaced-repetition reviews (skip if nothing due, never force)
        val dueReviews = reviewQueue.filter { it.nextReviewEpochDay <= todayEpochDay }
        dueReviews.take(reviewSlots).forEachIndexed { i, rev ->
            val variant = Generators.generateVariantForGroup(
                rev.variantGroup,
                rev.area,
                (areaProgress[rev.area]?.level ?: 2),
                sessionSeed + i * 131L + 19L
            )
            if (variant != null && variant.id !in usedIds && variant.id !in seenItemIdsLast30Days) {
                selected.add(
                    variant.copy(
                        isReviewVariant = true,
                        choiceReason = "Due for ${rev.intervalDays}-day memory review"
                    )
                )
                usedIds.add(variant.id)
            }
        }

        // 3. Fill remaining with Elo-matched new items (excluding 30-day seen items when possible)
        var areaTurn = 0
        var guard = 0
        while (selected.size < targetCount && guard < 60) {
            guard++
            val area = targetAreas[areaTurn % targetAreas.size]
            areaTurn++

            val prog = areaProgress[area] ?: AreaProgress(area)
            val safetyNet = EloEngine.evaluateSafetyNet(prog.recentResults)
            val maxAllowedLevel = (prog.level + 1).coerceAtMost(5)

            var candidates = ageFiltered.filter { item ->
                item.area == area &&
                    item.id !in usedIds &&
                    item.difficultyLevel <= maxAllowedLevel &&
                    (focusScenario == null || item.scenarioCategory == focusScenario)
            }
            if (candidates.isEmpty()) {
                candidates = ageFiltered.filter { item ->
                    item.area == area && item.id !in usedIds && (focusScenario == null || item.scenarioCategory == focusScenario)
                }
            }
            val unseen = candidates.filter { it.id !in seenItemIdsLast30Days }
            if (unseen.isNotEmpty()) candidates = unseen

            val pick = EloEngine.selectBestNextItem(candidates, prog.rating, safetyNet)
                ?: Generators.generateVariantForGroup("vg_${area.id}", area, prog.level, sessionSeed + guard * 17L)

            if (pick != null && pick.id !in usedIds) {
                val reasoned = if (safetyNet == EloEngine.SafetyNetAction.STEP_DOWN_WORKED_EXAMPLE) {
                    pick.copy(choiceReason = "Stepped gently easier to build momentum")
                } else pick
                selected.add(shuffleOptionsIfNeeded(reasoned, rng))
                usedIds.add(pick.id)
            }
        }

        // Gentle warm-up ordering inside session: easiest first, gradually rising to finale
        return selected.sortedBy { it.difficultyLevel }
    }

    private fun shuffleOptionsIfNeeded(item: QuestionItem, rng: SeededRng): QuestionItem {
        if (item.type != QuestionType.MULTIPLE_CHOICE && item.type != QuestionType.ODD_ONE_OUT) return item
        if (item.options.size < 2) return item
        // Preserve ascending numeric order if all options are pure numbers
        if (item.options.all { it.toIntOrNull() != null }) return item

        val correctOption = item.options[item.correctIndex]
        val shuffled = rng.shuffled(item.options)
        return item.copy(
            options = shuffled,
            correctIndex = shuffled.indexOf(correctOption)
        )
    }

    /**
     * Pre-builds ~3 days of offline items (~90 items) plus today's puzzle.
     */
    fun buildOfflinePack(ageMode: AgeMode, todayEpochDay: Long, language: AppLanguage): List<QuestionItem> {
        val pack = mutableListOf<QuestionItem>()
        for (offset in 0L..2L) {
            pack.add(buildDailyPuzzle(ageMode, todayEpochDay + offset, language))
            val dayAreas = todaysAreas(todayEpochDay + offset)
            listOf(dayAreas.first, dayAreas.second).forEach { area ->
                for (lvl in 1..5) {
                    Generators.generateVariantForGroup("vg_${area.id}", area, lvl, (todayEpochDay + offset) * 997L + lvl)?.let {
                        if (ItemValidators.validate(it).valid) pack.add(it)
                    }
                }
            }
        }
        pack.addAll(SeedBankWritten.allWrittenItems.take(40))
        return pack.distinctBy { it.id }.take(95)
    }
}
