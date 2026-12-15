package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Book
import androidx.compose.material.icons.filled.Explore
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Psychology
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.example.design.KqButton
import com.example.design.KqButtonVariant
import com.example.design.KqCard
import com.example.design.KqChip
import com.example.design.KqEmptyState
import com.example.design.KqLime
import com.example.design.KqNight
import com.example.design.KqTag
import com.example.design.KqViolet
import com.example.design.LocalKnowIqPalette
import com.example.design.LocalKnowIqTokens
import com.example.mascot.Quo
import com.example.mascot.QuoExpression
import com.example.model.CognitiveArea
import com.example.model.ScenarioCategory
import com.example.model.SessionMode
import com.example.ui.state.KnowIqUiState
import com.example.ui.state.KnowIqViewModel

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PracticeScreen(
    state: KnowIqUiState,
    viewModel: KnowIqViewModel
) {
    val palette = LocalKnowIqPalette.current
    val tokens = LocalKnowIqTokens.current
    var subTab by remember { mutableIntStateOf(0) } // 0: Recommended, 1: Mistakes, 2: Areas, 3: Scenarios, 4: Review Due

    val lowestArea = state.areaProgress.values.minByOrNull { it.rating }?.area ?: CognitiveArea.WORKING_MEMORY
    val dueReviews = state.reviewEntries.filter { it.nextReviewEpochDay <= state.effectiveEpochDay }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.background)
    ) {
        Column(modifier = Modifier.padding(horizontal = tokens.screenMargin, vertical = 12.dp)) {
            Text("Practice", style = MaterialTheme.typography.headlineMedium, color = palette.text)
            Spacer(Modifier.height(10.dp))
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                listOf("Recommended", "Mistakes (${state.mistakes.size})", "10 Areas", "Scenarios", "Due (${dueReviews.size})").forEachIndexed { idx, label ->
                    KqChip(
                        label = label,
                        selected = subTab == idx,
                        onClick = { subTab = idx }
                    )
                }
            }
        }

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(horizontal = tokens.screenMargin, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            when (subTab) {
                0 -> {
                    item {
                        KqCard(containerColor = KqNight, borderColor = KqViolet) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Column(modifier = Modifier.weight(1f)) {
                                    KqTag(text = "WHY THIS?", containerColor = KqLime, contentColor = KqNight)
                                    Spacer(Modifier.height(8.dp))
                                    Text(
                                        text = "${lowestArea.shortTitle} has the most room to grow. Try 2 minutes today.",
                                        style = MaterialTheme.typography.titleMedium,
                                        color = Color.White
                                    )
                                    Spacer(Modifier.height(6.dp))
                                    Text(
                                        text = "Selected gently from your recent pace—never a score label.",
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = Color.White.copy(alpha = 0.85f)
                                    )
                                }
                                Spacer(Modifier.width(8.dp))
                                Quo(expression = QuoExpression.ENCOURAGE, size = 72.dp)
                            }
                            Spacer(Modifier.height(12.dp))
                            KqButton(
                                text = "Practise ${lowestArea.shortTitle} (5q)",
                                variant = KqButtonVariant.LIME_ON_DARK,
                                leadingIcon = Icons.Default.PlayArrow,
                                onClick = { viewModel.startSession(SessionMode.QUICK, focusArea = lowestArea) },
                                testTag = "practice_recommended_btn"
                            )
                        }
                    }
                    item {
                        KqCard {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Quo(expression = QuoExpression.THINKING, size = 56.dp)
                                Spacer(Modifier.width(10.dp))
                                Column {
                                    Text("Gradual Progression — How KnowIQ Picks", style = MaterialTheme.typography.titleMedium, color = palette.text)
                                    Spacer(Modifier.height(4.dp))
                                    Text(
                                        text = "You start with beginner puzzles and climb gently around ~80% success. Two misses in a row automatically step down calmly.",
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = palette.mutedText
                                    )
                                }
                            }
                        }
                    }
                }

                1 -> {
                    if (state.mistakes.isEmpty()) {
                        item {
                            KqCard(containerColor = KqNight) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Quo(expression = QuoExpression.REST, size = 76.dp)
                                    Spacer(Modifier.width(12.dp))
                                    Column {
                                        Text("Mistakes Notebook is clear", style = MaterialTheme.typography.titleMedium, color = KqLime)
                                        Spacer(Modifier.height(4.dp))
                                        Text(
                                            text = "Whenever a question catches you out, it appears here with step-by-step reasoning and fresh practice variants.",
                                            style = MaterialTheme.typography.bodyMedium,
                                            color = Color.White.copy(alpha = 0.85f)
                                        )
                                    }
                                }
                            }
                        }
                    } else {
                        items(state.mistakes, key = { it.id }) { m ->
                            KqCard {
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    KqTag(text = m.item.area.shortTitle)
                                    Text("Attempts: ${m.attemptsCount}", style = MaterialTheme.typography.labelMedium, color = palette.mutedText)
                                }
                                Spacer(Modifier.height(8.dp))
                                Text(m.item.stem, style = MaterialTheme.typography.titleMedium, color = palette.text)
                                Spacer(Modifier.height(6.dp))
                                Text("Your answer: ${m.userAnswerText}", style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                                Text("Correct answer: ${m.correctAnswerText}", style = MaterialTheme.typography.bodyMedium, color = palette.linkAccent)
                                Spacer(Modifier.height(6.dp))
                                m.item.explanationSteps.forEach { step ->
                                    Text("• $step", style = MaterialTheme.typography.bodyMedium, color = palette.text)
                                }
                                Spacer(Modifier.height(8.dp))
                                Text(
                                    text = "Next review in ${(m.nextReviewEpochDay - state.effectiveEpochDay).coerceAtLeast(0)}d · Retention: ${m.retentionHistory.joinToString(" ") { if (it) "✓" else "·" }}",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = palette.mutedText
                                )
                                Spacer(Modifier.height(10.dp))
                                KqButton(
                                    text = "Practise Fresh Variant",
                                    variant = KqButtonVariant.SECONDARY,
                                    onClick = { viewModel.startSession(SessionMode.QUICK, focusArea = m.item.area) }
                                )
                            }
                        }
                    }
                }

                2 -> {
                    items(CognitiveArea.entries) { area ->
                        val prog = state.areaProgress[area]
                        KqCard(
                            onClick = { viewModel.startSession(SessionMode.QUICK, focusArea = area) },
                            modifier = Modifier.testTag("practice_area_${area.id}")
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Surface(
                                    shape = RoundedCornerShape(12.dp),
                                    color = palette.surfaceTint,
                                    modifier = Modifier.size(42.dp)
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Icon(Icons.Default.Psychology, contentDescription = null, tint = KqViolet)
                                    }
                                }
                                Spacer(Modifier.width(12.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(area.title, style = MaterialTheme.typography.titleMedium, color = palette.text)
                                    Text("Level ${prog?.level ?: 1} · ${area.focusHint}", style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                                }
                                KqTag(text = prog?.statusLabel ?: "Needs practice")
                            }
                        }
                    }
                }

                3 -> {
                    items(ScenarioCategory.entries) { scenario ->
                        KqCard(
                            onClick = { viewModel.startSession(SessionMode.QUICK, focusScenario = scenario) },
                            modifier = Modifier.testTag("practice_scenario_${scenario.id}")
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Surface(
                                    shape = RoundedCornerShape(12.dp),
                                    color = KqNight,
                                    modifier = Modifier.size(42.dp)
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Icon(Icons.Default.Explore, contentDescription = null, tint = KqLime)
                                    }
                                }
                                Spacer(Modifier.width(12.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(scenario.label, style = MaterialTheme.typography.titleMedium, color = palette.text)
                                    Text("Real-world practice situations across multiple skills.", style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                                }
                            }
                        }
                    }
                }

                else -> {
                    if (dueReviews.isEmpty()) {
                        item {
                            KqEmptyState(
                                icon = Icons.Default.Book,
                                title = "No reviews due right now",
                                subtitle = "Spaced reviews appear at 1, 3, 7, 16, and 30 days as you practise."
                            )
                        }
                    } else {
                        items(dueReviews, key = { it.variantGroup }) { rev ->
                            KqCard {
                                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(rev.area.title, style = MaterialTheme.typography.titleMedium, color = palette.text)
                                        Text(
                                            text = "Interval: ${rev.intervalDays}d" + if (rev.needsPracticeLabel) " · Needs practice" else "",
                                            style = MaterialTheme.typography.bodyMedium,
                                            color = palette.mutedText
                                        )
                                    }
                                    KqButton(
                                        text = "Review",
                                        variant = KqButtonVariant.SECONDARY,
                                        onClick = { viewModel.startSession(SessionMode.QUICK, focusArea = rev.area) }
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
