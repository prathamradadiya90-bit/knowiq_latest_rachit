package com.example.engine

import com.example.model.QuestionItem
import com.example.model.QuestionType

data class ValidationResult(
    val valid: Boolean,
    val errors: List<String>
)

/**
 * Code-enforced quality gate for every generated and seeded item (A9).
 */
object ItemValidators {

    fun validate(item: QuestionItem): ValidationResult {
        val errors = mutableListOf<String>()

        if (item.id.isBlank()) errors.add("Missing item id")
        if (item.stem.isBlank() || item.stem.length > 260) {
            errors.add("Stem length invalid: ${item.stem.length}")
        }
        if (item.difficultyLevel !in 1..5) errors.add("Difficulty level out of 1..5")
        if (item.hints.size < 2) errors.add("Must include 2 progressive hints")
        if (item.explanationSteps.isEmpty()) errors.add("Must include explanation steps")
        if (item.ageModes.isEmpty()) errors.add("Must target at least one AgeMode")

        when (item.type) {
            QuestionType.NUMBER_INPUT -> {
                if (item.openAnswer.isNullOrBlank()) {
                    errors.add("Open answer missing for NUMBER_INPUT")
                }
            }
            QuestionType.MEMORY_GRID,
            QuestionType.SYMBOL_SEARCH,
            QuestionType.PAIRS_MATCH,
            QuestionType.ORDER_SEQUENCE -> {
                if (item.visualPayload == null) {
                    errors.add("Visual payload required for ${item.type}")
                }
            }
            else -> {
                if (item.options.size < 2) {
                    errors.add("Need at least 2 options for ${item.type}")
                }
                if (item.correctIndex !in item.options.indices) {
                    errors.add("correctIndex ${item.correctIndex} out of bounds")
                }
                val normalized = item.options.map { it.trim().lowercase() }
                if (normalized.distinct().size != normalized.size) {
                    errors.add("Duplicate or near-duplicate options found")
                }
                if (item.options.any { it.isBlank() }) {
                    errors.add("Blank option present")
                }
            }
        }

        if (item.generator != null && item.generator.seed == 0L) {
            // Note: allow any seed including 0 only if explicitly set, wait: check generator name
            if (item.generator.name.isBlank()) errors.add("Generator name blank")
        }

        return ValidationResult(errors.isEmpty(), errors)
    }
}
