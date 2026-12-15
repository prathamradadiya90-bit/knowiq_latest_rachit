package com.example.ui.screens

import androidx.activity.compose.BackHandler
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
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.design.KqButton
import com.example.design.KqButtonVariant
import com.example.design.KqCard
import com.example.design.KqChip
import com.example.design.KqLime
import com.example.design.KqNight
import com.example.design.KqProgressBar
import com.example.design.KqRing
import com.example.design.KqTag
import com.example.design.KqToggleRow
import com.example.design.KqTopBar
import com.example.design.KqViolet
import com.example.design.LocalKnowIqPalette
import com.example.engine.BlueprintCatalog
import com.example.engine.SessionPlanner
import com.example.mascot.GuideExpression
import com.example.mascot.Quo
import com.example.mascot.QuoExpression
import com.example.mascot.WorldGuideMascot
import com.example.model.AgeMode
import com.example.model.AppThemeMode
import com.example.model.ItemStatus
import com.example.ui.state.KnowIqUiState
import com.example.ui.state.KnowIqViewModel

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun DevToolsScreen(
    state: KnowIqUiState,
    viewModel: KnowIqViewModel,
    onBack: () -> Unit,
    onJumpToWorld: (String) -> Unit = {}
) {
    val palette = LocalKnowIqPalette.current
    val sampleCatalog = SessionPlanner.buildCatalog(state.effectiveEpochDay).take(10)
    val bp = state.blueprintSummary
    var devTab by remember { mutableIntStateOf(0) } // 0: Overview & Sims, 1: Content Factory, 2: /dev/components
    var selectedWorldFilter by remember { mutableStateOf("C01") }
    var showcaseChipSelected by remember { mutableStateOf(true) }

    BackHandler(onBack = onBack)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.background)
            .safeDrawingPadding()
    ) {
        KqTopBar(title = "Developer Lab & QA", onBack = onBack)

        FlowRow(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 6.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            listOf("Overview & Sims", "Content Factory", "Showcase (/dev/components)").forEachIndexed { idx, label ->
                KqChip(
                    label = label,
                    selected = devTab == idx,
                    onClick = { devTab = idx },
                    modifier = Modifier.testTag("dev_tab_$idx")
                )
            }
        }

        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .testTag("dev_tools_list"),
            contentPadding = PaddingValues(20.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            when (devTab) {
                0 -> {
                    // Blueprint Acceptance Report
                    item {
                        KqCard {
                            Text("Course Blueprint Acceptance Report", style = MaterialTheme.typography.titleMedium, color = palette.text)
                            Text(
                                text = "${bp.chapterCount} Chapters · ${bp.unitCount} Units · ${bp.taskCount} Tasks · ${bp.questionCount13Plus} Questions (13+)",
                                style = MaterialTheme.typography.labelLarge,
                                color = palette.linkAccent
                            )
                            Spacer(Modifier.height(6.dp))
                            bp.perWorldCounts.forEach { w ->
                                Text(
                                    text = "${w.chapterId} ${w.title}: ${w.units}u · ${w.core}c/${w.side}s/${w.mystery}m/${w.boss}b/${w.secret}sec/1g = ${w.totalTasks} (${w.totalQuestions}q)",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = palette.mutedText
                                )
                            }
                            Spacer(Modifier.height(10.dp))
                            KqButton(
                                text = if (state.gameProgress.unlockAllDevOverride) "Unlock All Active (Tap to Restore)" else "Unlock All 10 Worlds & 112 Units",
                                variant = KqButtonVariant.SECONDARY,
                                onClick = { viewModel.toggleDevUnlockAllWorlds() },
                                testTag = "dev_unlock_all_btn"
                            )
                            Spacer(Modifier.height(8.dp))
                            Text("Jump to World:", style = MaterialTheme.typography.labelMedium, color = palette.text)
                            Spacer(Modifier.height(4.dp))
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                bp.perWorldCounts.forEach { w ->
                                    KqChip(
                                        label = w.chapterId,
                                        selected = false,
                                        onClick = { onJumpToWorld(w.chapterId) }
                                    )
                                }
                            }
                        }
                    }

                    // Theme & Age-Mode Switcher + Date Override
                    item {
                        KqCard {
                            Text("Theme & Age-Mode Switcher", style = MaterialTheme.typography.titleMedium, color = palette.text)
                            Spacer(Modifier.height(6.dp))
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                AppThemeMode.entries.forEach { tm ->
                                    KqChip(label = tm.label, selected = state.themeMode == tm, onClick = { viewModel.setThemeMode(tm) })
                                }
                            }
                            Spacer(Modifier.height(8.dp))
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                AgeMode.entries.filter { it != AgeMode.UNKNOWN }.forEach { am ->
                                    KqChip(
                                        label = "${am.label} (${am.rangeLabel})",
                                        selected = state.profile.ageMode == am,
                                        onClick = { viewModel.updateProfile { it.copy(ageMode = am) } }
                                    )
                                }
                            }
                            Spacer(Modifier.height(10.dp))
                            Text("Date Override Simulator (+${state.simulatedDayOffset} days)", style = MaterialTheme.typography.labelLarge, color = palette.linkAccent)
                            Spacer(Modifier.height(6.dp))
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                KqButton(text = "+1d", variant = KqButtonVariant.SECONDARY, onClick = { viewModel.advanceSimulatedDays(1) }, modifier = Modifier.weight(1f))
                                KqButton(text = "+2d", variant = KqButtonVariant.SECONDARY, onClick = { viewModel.advanceSimulatedDays(2) }, modifier = Modifier.weight(1f))
                                KqButton(text = "+7d", variant = KqButtonVariant.SECONDARY, onClick = { viewModel.advanceSimulatedDays(7) }, modifier = Modifier.weight(1f))
                                KqButton(text = "+30d", variant = KqButtonVariant.SECONDARY, onClick = { viewModel.advanceSimulatedDays(30) }, modifier = Modifier.weight(1f))
                            }
                            Spacer(Modifier.height(8.dp))
                            KqToggleRow(
                                title = "Online mode",
                                subtitle = "Toggle off to verify cached offline sessions & hidden rewarded ads",
                                checked = state.isOnline,
                                onCheckedChange = { viewModel.toggleOnlineSimulation() }
                            )
                            KqToggleRow(
                                title = "Streak Repair feature flag (48h)",
                                checked = state.flags.streakRepairEnabled,
                                onCheckedChange = { v -> viewModel.toggleFeatureFlag { it.copy(streakRepairEnabled = v) } }
                            )
                        }
                    }

                    // Engine Lab Monte Carlo Simulator
                    item {
                        KqCard {
                            Text("Engine Lab (Elo, World Sim & Validators)", style = MaterialTheme.typography.titleMedium, color = palette.text)
                            Text("Simulates true skill 800/1000/1200 + 1,000 simulated runs across Worlds 1–5.", style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                            Spacer(Modifier.height(8.dp))
                            KqButton(
                                text = "Run 100-Step Elo & 500-Item Check",
                                onClick = { viewModel.runEngineLabSimulation() }
                            )
                            Spacer(Modifier.height(6.dp))
                            KqButton(
                                text = "Run 1,000-Player World Simulation",
                                variant = KqButtonVariant.SECONDARY,
                                onClick = { viewModel.runWorldEngineLabSimulation() }
                            )
                            if (state.engineSimResults.isNotEmpty()) {
                                Spacer(Modifier.height(10.dp))
                                state.engineSimResults.forEach { res ->
                                    Text(
                                        text = "${res.label}: Accuracy ${(res.accuracyRate * 100).toInt()}% · Final Rating ${res.finalRating.toInt()}",
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = palette.text
                                    )
                                }
                            }
                            if (state.worldSimResults.isNotEmpty()) {
                                Spacer(Modifier.height(8.dp))
                                state.worldSimResults.forEach { ws ->
                                    Text(
                                        text = "${ws.worldId}: Avg ${(ws.averageSuccessRate * 100).toInt()}% | ★${ws.oneStarPct}% ★★${ws.twoStarPct}% ★★★${ws.threeStarPct}%",
                                        style = MaterialTheme.typography.labelMedium,
                                        color = palette.linkAccent
                                    )
                                }
                            }
                        }
                    }
                }

                1 -> {
                    val factoryRows = BlueprintCatalog.buildContentFactoryTable(
                        customStatuses = state.contentStatuses,
                        extraDraftOffset = state.extraDraftBatchCount
                    )
                    item {
                        KqCard {
                            Text("Content Factory Status Dashboard", style = MaterialTheme.typography.titleMedium, color = palette.text)
                            Text(
                                text = "Playable Day-1 Procedural: ${bp.taskCount}/${bp.taskCount} tasks · Tracks: Kids 3–7, Junior 8–12, Teen/Adult 13+ · Batch Drafts: +${state.extraDraftBatchCount}",
                                style = MaterialTheme.typography.bodyMedium,
                                color = palette.mutedText
                            )
                            Spacer(Modifier.height(10.dp))
                            KqButton(
                                text = "Generate +10 Draft Batch Items",
                                variant = KqButtonVariant.SECONDARY,
                                onClick = { viewModel.generateDevContentBatchDraft() },
                                testTag = "dev_batch_draft_btn"
                            )
                            Spacer(Modifier.height(10.dp))
                            Text("Filter World Status Table:", style = MaterialTheme.typography.labelMedium, color = palette.text)
                            Spacer(Modifier.height(4.dp))
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                BlueprintCatalog.worldSpecs.forEach { spec ->
                                    KqChip(
                                        label = spec.id,
                                        selected = selectedWorldFilter == spec.id,
                                        onClick = { selectedWorldFilter = spec.id }
                                    )
                                }
                            }
                        }
                    }

                    val filteredRows = factoryRows.filter { it.worldId == selectedWorldFilter }
                    item {
                        KqCard {
                            Text("$selectedWorldFilter Per-Age-Track Content Pipeline", style = MaterialTheme.typography.titleMedium, color = palette.text)
                            Spacer(Modifier.height(8.dp))
                            filteredRows.forEach { row ->
                                Text(
                                    text = "${row.trackLabel}: Generated ${row.generatedCount} · Draft ${row.draftCount} · Reviewed ${row.reviewedCount} · Live ${row.liveCount}",
                                    style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
                                    color = palette.text
                                )
                                Spacer(Modifier.height(4.dp))
                                KqProgressBar(
                                    progress = if (row.generatedCount == 0) 0f else row.liveCount.toFloat() / row.generatedCount,
                                    fillColor = KqViolet,
                                    height = 8.dp
                                )
                                Spacer(Modifier.height(8.dp))
                            }
                        }
                    }

                    // Unit Learning Outcomes Inspector (5-8 per unit)
                    val chapterObj = BlueprintCatalog.findChapter(selectedWorldFilter)
                    if (chapterObj != null) {
                        item {
                            val sampleUnit = chapterObj.units.first()
                            KqCard(containerColor = palette.surfaceTint) {
                                Text(
                                    text = "${sampleUnit.id} · ${sampleUnit.title} Outcomes (${sampleUnit.learningOutcomes.size})",
                                    style = MaterialTheme.typography.titleMedium,
                                    color = palette.text
                                )
                                Spacer(Modifier.height(6.dp))
                                sampleUnit.learningOutcomes.forEachIndexed { idx, outcome ->
                                    Text(
                                        text = "${idx + 1}. $outcome",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = palette.mutedText
                                    )
                                }
                            }
                        }
                    }

                    item {
                        Text("Item Health & Content Review (${state.reports.size} reports)", style = MaterialTheme.typography.titleMedium, color = palette.text)
                    }

                    items(sampleCatalog, key = { it.id }) { item ->
                        val status = state.contentStatuses[item.id] ?: item.status
                        val itemAttempts = state.attempts.filter { it.itemId == item.id }
                        val acc = if (itemAttempts.isEmpty()) "No attempts" else "${(itemAttempts.count { it.correct } * 100) / itemAttempts.size}%"
                        KqCard {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("${item.id} (${item.area.shortTitle})", style = MaterialTheme.typography.labelLarge, color = palette.text)
                                KqTag(text = status.name)
                            }
                            Text(item.stem, style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                            Text("Accuracy: $acc · Seed: ${item.generator?.seed ?: "written"}", style = MaterialTheme.typography.labelMedium, color = palette.linkAccent)
                            Spacer(Modifier.height(6.dp))
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                ItemStatus.entries.forEach { st ->
                                    KqChip(
                                        label = st.name,
                                        selected = status == st,
                                        onClick = { viewModel.updateContentStatus(item.id, st) }
                                    )
                                }
                            }
                        }
                    }
                }

                else -> {
                    // /dev/components Design System Showcase
                    item {
                        KqCard(modifier = Modifier.testTag("dev_components_showcase")) {
                            Text("Design System Showcase (/dev/components)", style = MaterialTheme.typography.titleLarge, color = palette.text)
                            Text(
                                text = "Live preview under ${state.themeMode.label} theme & ${state.effectiveAgeMode.label} density.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = palette.mutedText
                            )
                            Spacer(Modifier.height(8.dp))
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                AppThemeMode.entries.forEach { tm ->
                                    KqChip(label = tm.label, selected = state.themeMode == tm, onClick = { viewModel.setThemeMode(tm) })
                                }
                            }
                        }
                    }

                    item {
                        KqCard {
                            Text("Buttons & Tactile States", style = MaterialTheme.typography.titleMedium, color = palette.text)
                            Spacer(Modifier.height(8.dp))
                            KqButton(text = "Primary Tactile CTA", leadingIcon = Icons.Default.PlayArrow, onClick = {})
                            Spacer(Modifier.height(8.dp))
                            KqButton(text = "Secondary Outlined CTA", variant = KqButtonVariant.SECONDARY, onClick = {})
                            Spacer(Modifier.height(8.dp))
                            KqButton(text = "Disabled CTA", enabled = false, onClick = {})
                            Spacer(Modifier.height(10.dp))
                            KqCard(containerColor = KqNight) {
                                KqButton(
                                    text = "Lime on Night Surface",
                                    variant = KqButtonVariant.LIME_ON_DARK,
                                    leadingIcon = Icons.Default.AutoAwesome,
                                    onClick = {}
                                )
                            }
                        }
                    }

                    item {
                        KqCard {
                            Text("Chips, Tags, Progress & Rings", style = MaterialTheme.typography.titleMedium, color = palette.text)
                            Spacer(Modifier.height(8.dp))
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                KqChip(
                                    label = if (showcaseChipSelected) "Selected Chip" else "Tap Chip",
                                    selected = showcaseChipSelected,
                                    onClick = { showcaseChipSelected = !showcaseChipSelected }
                                )
                                KqTag(text = "DAY 7 STREAK", containerColor = KqLime, contentColor = KqNight)
                                KqTag(text = "NEW FACT", containerColor = KqViolet, contentColor = Color.White)
                                KqTag(text = "2x SPARKS")
                            }
                            Spacer(Modifier.height(12.dp))
                            KqProgressBar(progress = 0.72f, fillColor = KqLime)
                            Spacer(Modifier.height(12.dp))
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceEvenly,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                KqRing(progress = 0.85f, centerText = "85%", ringColor = KqLime)
                                KqRing(progress = 0.55f, centerText = "55%", ringColor = KqViolet)
                                KqCard(modifier = Modifier.width(150.dp), containerColor = KqNight) {
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Icons.Default.Bolt.let {
                                            androidx.compose.material3.Icon(it, contentDescription = null, tint = KqLime)
                                        }
                                        Spacer(Modifier.width(6.dp))
                                        Text("8/8 Bolts", style = MaterialTheme.typography.labelLarge, color = Color.White)
                                    }
                                }
                            }
                        }
                    }

                    item {
                        KqCard {
                            Text("Quo — All 8 Expressions", style = MaterialTheme.typography.titleMedium, color = palette.text)
                            Spacer(Modifier.height(8.dp))
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                                QuoExpression.entries.forEach { expr ->
                                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                        Quo(expression = expr, size = 64.dp, animate = false)
                                        Spacer(Modifier.height(4.dp))
                                        Text(expr.name, style = MaterialTheme.typography.labelSmall, color = palette.mutedText)
                                    }
                                }
                            }
                        }
                    }

                    item {
                        KqCard {
                            Text("All 10 World Guide Mascots", style = MaterialTheme.typography.titleMedium, color = palette.text)
                            Spacer(Modifier.height(8.dp))
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                                BlueprintCatalog.worldSpecs.forEach { spec ->
                                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                        WorldGuideMascot(
                                            chapterId = spec.id,
                                            expression = GuideExpression.GREET,
                                            size = 64.dp,
                                            animate = false
                                        )
                                        Spacer(Modifier.height(4.dp))
                                        Text("${spec.id} ${spec.guideName}", style = MaterialTheme.typography.labelSmall, color = palette.text)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
