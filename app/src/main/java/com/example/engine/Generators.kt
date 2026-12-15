package com.example.engine

import com.example.model.AgeMode
import com.example.model.CognitiveArea
import com.example.model.GeneratorMeta
import com.example.model.ItemStatus
import com.example.model.MatrixCell
import com.example.model.QuestionItem
import com.example.model.QuestionType
import com.example.model.ScenarioCategory
import com.example.model.VisualPayload

/**
 * Deterministic parametric generators for quantitative, fluid matrices,
 * spatial rotation, memory grids, working memory, symbol search, and long-term pairs.
 */
object Generators {

    private val allAdultAndTeen = setOf(AgeMode.TEEN, AgeMode.ADULT, AgeMode.CLASSIC, AgeMode.COMFORT)
    private val explorerPlus = setOf(AgeMode.EXPLORER, AgeMode.TEEN, AgeMode.ADULT, AgeMode.CLASSIC, AgeMode.COMFORT)

    fun generateNumberSeries(seed: Long, level: Int, scenario: ScenarioCategory? = null): QuestionItem {
        val rng = SeededRng(seed)
        val lvl = level.coerceIn(1, 5)
        val seq: List<Int>
        val answer: Int
        val ruleText: String

        when (lvl) {
            1 -> {
                val start = rng.nextIntRange(2, 12)
                val step = rng.nextIntRange(2, 6)
                seq = List(4) { start + it * step }
                answer = start + 4 * step
                ruleText = "Each number adds $step (${seq[0]} + $step = ${seq[1]}, …). ${seq.last()} + $step = $answer."
            }
            2 -> {
                val start = rng.nextIntRange(2, 5)
                val ratio = rng.nextIntRange(2, 3)
                seq = List(4) { i -> var v = start; repeat(i) { v *= ratio }; v }
                answer = seq.last() * ratio
                ruleText = "Each number is multiplied by $ratio. ${seq.last()} × $ratio = $answer."
            }
            3 -> {
                // Growing differences: e.g. +3, +5, +7, +9
                val start = rng.nextIntRange(2, 10)
                val baseStep = rng.nextIntRange(2, 4)
                val list = mutableListOf(start)
                var step = baseStep
                repeat(3) {
                    list.add(list.last() + step)
                    step += 2
                }
                seq = list
                answer = list.last() + step
                ruleText = "The gap grows by +2 each step (+$baseStep, +${baseStep + 2}, +${baseStep + 4}, +$step). ${seq.last()} + $step = $answer."
            }
            4 -> {
                // Alternating +a, -b
                val start = rng.nextIntRange(10, 20)
                val up = rng.nextIntRange(4, 8)
                val down = rng.nextIntRange(1, 3)
                val list = mutableListOf(start)
                list.add(list.last() + up)
                list.add(list.last() - down)
                list.add(list.last() + up)
                list.add(list.last() - down)
                seq = list
                answer = list.last() + up
                ruleText = "Steps alternate +$up and -$down. After -$down comes +$up: ${seq.last()} + $up = $answer."
            }
            else -> {
                // Fibonacci-like with offset
                val a = rng.nextIntRange(2, 5)
                val b = rng.nextIntRange(3, 7)
                val list = mutableListOf(a, b)
                repeat(3) {
                    list.add(list[list.lastIndex] + list[list.lastIndex - 1])
                }
                seq = list
                answer = list[list.lastIndex] + list[list.lastIndex - 1]
                ruleText = "Add the previous two numbers (${seq[seq.lastIndex - 1]} + ${seq.last()} = $answer)."
            }
        }

        val distractors = linkedSetOf<Int>()
        val candidates = listOf(answer + 2, answer - 2, answer + 4, answer - 3, answer + 1, answer + 6)
        for (c in candidates) {
            if (c != answer && c > 0) distractors.add(c)
            if (distractors.size == 3) break
        }
        val optionsInt = (distractors.toList() + answer).sorted()
        val correctIdx = optionsInt.indexOf(answer)

        val stem = when (scenario) {
            ScenarioCategory.PLANNING ->
                "A study planner logs daily minutes as ${seq.joinToString(", ")}, ?. What comes next?"
            ScenarioCategory.TRAVEL ->
                "Highway mileposts appear at ${seq.joinToString(", ")}, ?. Which milepost is next?"
            ScenarioCategory.EVERYDAY ->
                "Numbered boxes on a shelf read ${seq.joinToString(", ")}, ?. What belongs in the next spot?"
            else ->
                "What number completes this sequence?\n${seq.joinToString(" ,  ")} ,  ?"
        }

        return QuestionItem(
            id = "gen_num_${lvl}_$seed",
            area = CognitiveArea.QUANTITATIVE,
            scenarioCategory = scenario,
            ageModes = explorerPlus,
            difficultyLevel = lvl,
            itemRating = EloEngine.levelDefaultRating(lvl),
            type = QuestionType.MULTIPLE_CHOICE,
            stem = stem,
            options = optionsInt.map { it.toString() },
            correctIndex = correctIdx,
            explanationSteps = listOf(
                "Look at the change from one number to the next.",
                ruleText
            ),
            hints = listOf(
                "Compare the difference or multiplier between the first two numbers.",
                "Check if the gap stays the same or grows steadily."
            ),
            generator = GeneratorMeta("number_series", 1, seed),
            variantGroup = "vg_num_series_l$lvl",
            status = ItemStatus.LIVE,
            tags = listOf("generated", "sequence"),
            choiceReason = "Builds quantitative pattern tracking at Level $lvl"
        )
    }

    fun generateMatrix(seed: Long, level: Int): QuestionItem {
        val rng = SeededRng(seed)
        val lvl = level.coerceIn(1, 5)
        val shapes = rng.shuffled(listOf("circle", "square", "triangle", "diamond")).take(3)
        val fills = rng.shuffled(listOf("solid", "striped", "outline"))

        val cells = mutableListOf<MatrixCell?>()
        for (r in 0..2) {
            for (c in 0..2) {
                val shape = shapes[(r + c) % 3]
                val fill = fills[r]
                val count = if (lvl >= 3) ((c % 3) + 1) else 1
                val rot = if (lvl >= 4) ((r + c) * 45) % 180 else 0
                val colorIdx = r // paired strictly with fill pattern, never color alone
                if (r == 2 && c == 2) {
                    cells.add(null)
                } else {
                    cells.add(MatrixCell(shape, count, fill, colorIdx, rot))
                }
            }
        }

        val answerCell = MatrixCell(
            shape = shapes[(2 + 2) % 3],
            count = if (lvl >= 3) 3 else 1,
            fill = fills[2],
            colorIndex = 2,
            rotationDeg = if (lvl >= 4) (4 * 45) % 180 else 0
        )

        // Distractors change one attribute cleanly
        val d1 = answerCell.copy(shape = shapes[0])
        val d2 = answerCell.copy(fill = fills[0], colorIndex = 0)
        val d3 = if (lvl >= 3) answerCell.copy(count = 2) else answerCell.copy(shape = shapes[2])

        val rawOptions = listOf(answerCell, d1, d2, d3)
        val order = rng.shuffled(listOf(0, 1, 2, 3))
        val shuffledCells = order.map { rawOptions[it] }
        val correctIdx = order.indexOf(0)

        return QuestionItem(
            id = "gen_mat_${lvl}_$seed",
            area = CognitiveArea.FLUID,
            ageModes = explorerPlus,
            difficultyLevel = lvl,
            itemRating = EloEngine.levelDefaultRating(lvl),
            type = QuestionType.PATTERN_MATRIX,
            stem = "Which tile completes the 3×3 pattern?",
            options = shuffledCells.map { "${it.count}× ${it.fill} ${it.shape}" },
            correctIndex = correctIdx,
            explanationSteps = listOf(
                "Each row keeps the same fill pattern (${answerCell.fill}).",
                "Shapes shift across columns, and counts match column position."
            ),
            hints = listOf(
                "Look across the bottom row to spot which fill pattern belongs there.",
                "Notice how the three shapes rotate through every row and column."
            ),
            generator = GeneratorMeta("matrix_3x3", 1, seed),
            variantGroup = "vg_matrix_l$lvl",
            status = ItemStatus.LIVE,
            tags = listOf("generated", "matrix"),
            visualPayload = VisualPayload.MatrixGrid(cells),
            optionVisuals = VisualPayload.MatrixOptions(shuffledCells),
            choiceReason = "Strengthens visual rule induction at Level $lvl"
        )
    }

    fun generateRotation(seed: Long, level: Int): QuestionItem {
        val rng = SeededRng(seed)
        val lvl = level.coerceIn(1, 5)
        val baseShapes = listOf(
            listOf(0 to 0, 0 to 1, 0 to 2, 1 to 2), // L-shape
            listOf(0 to 0, 1 to 0, 1 to 1, 2 to 1), // Z-shape
            listOf(0 to 0, 0 to 1, 1 to 1, 1 to 2, 2 to 1), // asymmetric P/T-ish
            listOf(0 to 1, 1 to 0, 1 to 1, 1 to 2, 2 to 0)
        )
        val base = rng.pick(baseShapes)
        val deg = rng.pick(listOf(90, 180, 270))

        fun rotatePoints(pts: List<Pair<Int, Int>>, angle: Int): List<Pair<Int, Int>> {
            val rotated = pts.map { (x, y) ->
                when (angle) {
                    90 -> y to -x
                    180 -> -x to -y
                    270 -> -y to x
                    else -> x to y
                }
            }
            val minX = rotated.minOf { it.first }
            val minY = rotated.minOf { it.second }
            return rotated.map { (x, y) -> (x - minX) to (y - minY) }.sortedWith(compareBy({ it.first }, { it.second }))
        }

        fun mirrorPoints(pts: List<Pair<Int, Int>>): List<Pair<Int, Int>> {
            val maxX = pts.maxOf { it.first }
            return pts.map { (x, y) -> (maxX - x) to y }.sortedWith(compareBy({ it.first }, { it.second }))
        }

        val targetRotated = rotatePoints(base, deg)
        val mirrored1 = mirrorPoints(targetRotated)
        val mirrored2 = rotatePoints(mirrorPoints(base), (deg + 90) % 360)
        val missingBlock = targetRotated.dropLast(1) + listOf(2 to 2)

        val candidates = listOf(targetRotated, mirrored1, mirrored2, missingBlock)
        val order = rng.shuffled(listOf(0, 1, 2, 3))
        val orderedShapes = order.map { candidates[it] }
        val correctIdx = order.indexOf(0)

        return QuestionItem(
            id = "gen_rot_${lvl}_$seed",
            area = CognitiveArea.VISUAL_SPATIAL,
            ageModes = explorerPlus,
            difficultyLevel = lvl,
            itemRating = EloEngine.levelDefaultRating(lvl),
            type = QuestionType.ROTATION_CHOICE,
            stem = "Which tile shows the exact shape rotated $deg° clockwise (not flipped)?",
            options = listOf("Tile A", "Tile B", "Tile C", "Tile D"),
            correctIndex = correctIdx,
            explanationSteps = listOf(
                "Rotating $deg° clockwise turns every corner without mirroring it.",
                "Check which way the short arm points after turning $deg°."
            ),
            hints = listOf(
                "Pick one corner block and follow where it moves after a $deg° clockwise turn.",
                "Eliminate any shape that looks flipped like a mirror image."
            ),
            generator = GeneratorMeta("polyomino_rotation", 1, seed),
            variantGroup = "vg_rotation_l$lvl",
            status = ItemStatus.LIVE,
            tags = listOf("generated", "rotation"),
            visualPayload = VisualPayload.PolyominoRotation(
                targetShape = base,
                rotatedDegree = deg,
                optionShapes = orderedShapes
            ),
            choiceReason = "Practises mental rotation without mirror confusion"
        )
    }

    fun generateMemoryGrid(seed: Long, level: Int): QuestionItem {
        val rng = SeededRng(seed)
        val lvl = level.coerceIn(1, 5)
        val gridSize = if (lvl <= 2) 3 else 4
        val count = when (lvl) {
            1 -> 3
            2 -> 4
            3 -> 5
            4 -> 6
            else -> 7
        }
        val allIndices = (0 until gridSize * gridSize).toList()
        val chosen = rng.shuffled(allIndices).take(count).sorted()
        val flashMs = (2400L - lvl * 200L).coerceAtLeast(1400L)

        return QuestionItem(
            id = "gen_mem_${lvl}_$seed",
            area = CognitiveArea.SHORT_TERM,
            ageModes = explorerPlus,
            difficultyLevel = lvl,
            itemRating = EloEngine.levelDefaultRating(lvl),
            type = QuestionType.MEMORY_GRID,
            stem = "Watch the $count highlighted tiles, then tap the exact same squares.",
            options = emptyList(),
            correctIndex = 0,
            openAnswer = chosen.joinToString(","),
            explanationSteps = listOf(
                "$count tiles lit up at positions ${chosen.map { it + 1 }.joinToString(", ")}.",
                "Grouping squares into a quick shape makes grids easier to remember."
            ),
            hints = listOf(
                "Try connecting the highlighted squares into a letter or corner pattern.",
                "Look at which rows had the most lit tiles."
            ),
            generator = GeneratorMeta("memory_grid", 1, seed),
            variantGroup = "vg_memory_grid_l$lvl",
            status = ItemStatus.LIVE,
            tags = listOf("generated", "memory"),
            visualPayload = VisualPayload.MemoryGridPayload(gridSize, chosen, flashMs),
            choiceReason = "Trains short-term spatial recall"
        )
    }

    fun generateWorkingMemoryOrder(seed: Long, level: Int): QuestionItem {
        val rng = SeededRng(seed)
        val lvl = level.coerceIn(1, 5)
        val count = (lvl + 2).coerceIn(3, 6)
        val pool = listOf("2", "4", "7", "9", "3", "6", "8", "5")
        val seq = rng.shuffled(pool).take(count)
        val reverse = lvl >= 2
        val expected = if (reverse) seq.reversed() else seq.sorted()
        val instruction = if (reverse) {
            "Tap these items in REVERSE order (backwards from the end): ${seq.joinToString(" · ")}"
        } else {
            "Tap these numbers from SMALLEST to LARGEST: ${seq.joinToString(" · ")}"
        }

        return QuestionItem(
            id = "gen_wm_${lvl}_$seed",
            area = CognitiveArea.WORKING_MEMORY,
            ageModes = explorerPlus,
            difficultyLevel = lvl,
            itemRating = EloEngine.levelDefaultRating(lvl),
            type = QuestionType.ORDER_SEQUENCE,
            stem = instruction,
            options = emptyList(),
            correctIndex = 0,
            openAnswer = expected.joinToString(","),
            explanationSteps = listOf(
                "Original sequence: ${seq.joinToString(" → ")}.",
                if (reverse) "Reading backwards gives: ${expected.joinToString(" → ")}."
                else "Smallest to largest gives: ${expected.joinToString(" → ")}."
            ),
            hints = listOf(
                if (reverse) "Start with the very last item (${seq.last()}) and work left." else "Find the smallest number first.",
                "Say the next item quietly before tapping."
            ),
            generator = GeneratorMeta("working_memory_order", 1, seed),
            variantGroup = "vg_wm_order_l$lvl",
            status = ItemStatus.LIVE,
            tags = listOf("generated", "working_memory"),
            visualPayload = VisualPayload.SequencePayload(
                itemsToOrder = rng.shuffled(seq),
                expectedOrder = expected,
                reverseInstruction = reverse
            ),
            choiceReason = "Challenges holding and updating a sequence in working memory"
        )
    }

    fun generateSymbolSearch(seed: Long, level: Int): QuestionItem {
        val rng = SeededRng(seed)
        val lvl = level.coerceIn(1, 5)
        val symbols = listOf("★", "✦", "◆", "▲", "●", "❖", "⬢", "✸")
        val target = rng.pick(symbols)
        val decoys = symbols.filter { it != target }
        val gridSize = 12
        val targetCount = rng.nextIntRange(3, 4)
        val targetIndices = rng.shuffled((0 until gridSize).toList()).take(targetCount).toSet()
        val grid = (0 until gridSize).map { idx ->
            if (idx in targetIndices) target else rng.pick(decoys)
        }

        return QuestionItem(
            id = "gen_spd_${lvl}_$seed",
            area = CognitiveArea.PROCESSING_SPEED,
            ageModes = explorerPlus,
            difficultyLevel = lvl,
            itemRating = EloEngine.levelDefaultRating(lvl),
            type = QuestionType.SYMBOL_SEARCH,
            stem = "Tap every $target symbol in the grid. Focus on accuracy first!",
            options = emptyList(),
            correctIndex = 0,
            openAnswer = targetIndices.sorted().joinToString(","),
            explanationSteps = listOf(
                "There are $targetCount matching $target symbols in the grid.",
                "Scanning row by row left-to-right keeps accuracy high without rushing."
            ),
            hints = listOf(
                "Scan one row at a time from left to right.",
                "There are $targetCount targets to find."
            ),
            generator = GeneratorMeta("symbol_search", 1, seed),
            variantGroup = "vg_symbol_search_l$lvl",
            status = ItemStatus.LIVE,
            tags = listOf("generated", "speed"),
            visualPayload = VisualPayload.SymbolSearchPayload(target, grid, targetIndices),
            choiceReason = "Practises steady visual scanning"
        )
    }

    fun generateLongTermPairs(seed: Long, level: Int): QuestionItem {
        val rng = SeededRng(seed)
        val lvl = level.coerceIn(1, 5)
        val bank = listOf(
            "Sun" to "Solar",
            "River" to "Delta",
            "Compass" to "North",
            "Clock" to "Minute",
            "Key" to "Lock",
            "Leaf" to "Tree",
            "Seed" to "Sprout",
            "Lens" to "Focus"
        )
        val chosen = rng.shuffled(bank).take(3)
        val left = chosen.map { it.first }
        val rightShuffled = rng.shuffled(chosen.map { it.second })
        val pairs = chosen.indices.associateWith { idx ->
            rightShuffled.indexOf(chosen[idx].second)
        }

        return QuestionItem(
            id = "gen_ltm_${lvl}_$seed",
            area = CognitiveArea.LONG_TERM,
            ageModes = explorerPlus,
            difficultyLevel = lvl,
            itemRating = EloEngine.levelDefaultRating(lvl),
            type = QuestionType.PAIRS_MATCH,
            stem = "Match each word on the left to its connected partner on the right.",
            options = emptyList(),
            correctIndex = 0,
            openAnswer = pairs.entries.sortedBy { it.key }.joinToString(",") { "${it.key}:${it.value}" },
            explanationSteps = chosen.map { "${it.first} connects naturally with ${it.second}." },
            hints = listOf(
                "Picture a mental image linking the two words together.",
                "Start with the clearest everyday link first."
            ),
            generator = GeneratorMeta("pairs_match", 1, seed),
            variantGroup = "vg_pairs_l$lvl",
            status = ItemStatus.LIVE,
            tags = listOf("generated", "pairs"),
            visualPayload = VisualPayload.PairsPayload(left, rightShuffled, pairs),
            choiceReason = "Strengthens associative recall across pairs"
        )
    }

    fun generateVariantForGroup(variantGroup: String, area: CognitiveArea, level: Int, seed: Long): QuestionItem? {
        return when {
            variantGroup.startsWith("vg_num_series") -> generateNumberSeries(seed, level)
            variantGroup.startsWith("vg_matrix") -> generateMatrix(seed, level)
            variantGroup.startsWith("vg_rotation") -> generateRotation(seed, level)
            variantGroup.startsWith("vg_memory_grid") -> generateMemoryGrid(seed, level)
            variantGroup.startsWith("vg_wm_order") -> generateWorkingMemoryOrder(seed, level)
            variantGroup.startsWith("vg_symbol_search") -> generateSymbolSearch(seed, level)
            variantGroup.startsWith("vg_pairs") -> generateLongTermPairs(seed, level)
            area == CognitiveArea.QUANTITATIVE -> generateNumberSeries(seed, level)
            area == CognitiveArea.FLUID -> generateMatrix(seed, level)
            area == CognitiveArea.VISUAL_SPATIAL -> generateRotation(seed, level)
            area == CognitiveArea.SHORT_TERM -> generateMemoryGrid(seed, level)
            area == CognitiveArea.WORKING_MEMORY -> generateWorkingMemoryOrder(seed, level)
            area == CognitiveArea.PROCESSING_SPEED -> generateSymbolSearch(seed, level)
            area == CognitiveArea.LONG_TERM -> generateLongTermPairs(seed, level)
            else -> null
        }
    }
}
