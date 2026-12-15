package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Book
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.Flag
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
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
import androidx.compose.ui.unit.sp
import com.example.design.KqButton
import com.example.design.KqButtonVariant
import com.example.design.KqCard
import com.example.design.KqChip
import com.example.design.KqEmptyState
import com.example.design.KqLime
import com.example.design.KqNight
import com.example.design.KqTag
import com.example.design.KqTopBar
import com.example.design.KqViolet
import com.example.design.LocalKnowIqPalette
import com.example.design.LocalKnowIqTokens
import com.example.engine.BlueprintCatalog
import com.example.mascot.Quo
import com.example.mascot.QuoExpression
import com.example.ui.state.KnowIqUiState
import com.example.ui.state.KnowIqViewModel

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CollectionsScreen(
    state: KnowIqUiState,
    viewModel: KnowIqViewModel,
    onBack: () -> Unit
) {
    val palette = LocalKnowIqPalette.current
    val tokens = LocalKnowIqTokens.current
    var subTab by remember { mutableIntStateOf(0) } // 0: Fun Facts, 1: Sticker Album, 2: Quo Wardrobe, 3: Golden Pages
    var factFilter by remember { mutableIntStateOf(0) } // 0: All, 1: New, 2: Favorites

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.background)
    ) {
        KqTopBar(title = "Collections", onBack = onBack)

        Column(modifier = Modifier.padding(horizontal = tokens.screenMargin, vertical = 8.dp)) {
            KqCard(containerColor = KqNight) {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.AutoAwesome, contentDescription = null, tint = KqLime)
                        Spacer(Modifier.width(8.dp))
                        Text("${state.gameProgress.sparks} Sparks", style = MaterialTheme.typography.titleLarge, color = KqLime)
                    }
                    KqTag(text = "Earned Only · Never Sold", containerColor = KqViolet, contentColor = Color.White)
                }
            }
            Spacer(Modifier.height(10.dp))
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("Fun Fact Book", "Sticker Album", "Quo Wardrobe", "Golden Pages").forEachIndexed { idx, title ->
                    KqChip(
                        label = title,
                        selected = subTab == idx,
                        onClick = { subTab = idx },
                        modifier = Modifier.testTag("collections_tab_$idx")
                    )
                }
            }
        }

        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .testTag("collections_list"),
            contentPadding = PaddingValues(horizontal = tokens.screenMargin, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            when (subTab) {
                0 -> {
                    item {
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            listOf("All (${state.gameProgress.collectedFacts.size})", "New", "Favorites").forEachIndexed { i, label ->
                                KqChip(label = label, selected = factFilter == i, onClick = { factFilter = i })
                            }
                        }
                    }
                    val facts = when (factFilter) {
                        1 -> state.gameProgress.collectedFacts.filter { it.isNew }
                        2 -> state.gameProgress.collectedFacts.filter { it.isFavorite }
                        else -> state.gameProgress.collectedFacts
                    }
                    if (facts.isEmpty()) {
                        item {
                            KqEmptyState(
                                icon = Icons.Default.Book,
                                title = "Fun Fact Book awaits",
                                subtitle = "Finish any world task to unlock a verified evergreen Fun Fact card for that unit."
                            )
                        }
                    } else {
                        items(facts, key = { it.taskId }) { card ->
                            KqCard {
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    KqTag(text = "${card.worldId} · ${card.unitTitle}")
                                    Row {
                                        IconButton(onClick = { viewModel.toggleFavoriteFunFact(card.taskId) }) {
                                            Icon(
                                                imageVector = if (card.isFavorite) Icons.Default.Favorite else Icons.Default.FavoriteBorder,
                                                contentDescription = "Favorite fact",
                                                tint = KqViolet
                                            )
                                        }
                                        IconButton(onClick = { viewModel.reportFunFact(card.taskId) }) {
                                            Icon(Icons.Default.Flag, contentDescription = "Report this fact", tint = palette.mutedText)
                                        }
                                    }
                                }
                                Text(card.fact, style = MaterialTheme.typography.bodyLarge, color = palette.text)
                                Spacer(Modifier.height(6.dp))
                                Text("Source: ${card.sourceNote}", style = MaterialTheme.typography.labelMedium, color = palette.mutedText)
                                if (card.reported) {
                                    Text("Flagged for verification review", style = MaterialTheme.typography.labelSmall, color = KqViolet)
                                }
                            }
                        }
                    }
                }

                1 -> {
                    item {
                        val unlockedCount = state.gameProgress.unlockedStickers.count { id ->
                            BlueprintCatalog.stickerCatalog.any { it.id == id }
                        }
                        KqCard(containerColor = palette.surfaceTint) {
                            Text(
                                text = "World Sticker Album ($unlockedCount/${BlueprintCatalog.stickerCatalog.size})",
                                style = MaterialTheme.typography.titleMedium,
                                color = palette.text
                            )
                            Text(
                                text = "Collect 30 world emblems by spending earned Sparks or defeating World Guardians!",
                                style = MaterialTheme.typography.bodyMedium,
                                color = palette.mutedText
                            )
                        }
                    }
                    items(BlueprintCatalog.stickerCatalog, key = { it.id }) { stk ->
                        val owned = stk.id in state.gameProgress.unlockedStickers
                        KqCard(borderColor = if (owned) KqLime else palette.border) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(if (owned) stk.emojiBadge else "❔", fontSize = 32.sp)
                                Spacer(Modifier.width(12.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                        KqTag(text = stk.chapterId)
                                        if (stk.bossUnlockedOnly) {
                                            KqTag(text = "GUARDIAN CREST", containerColor = KqNight, contentColor = KqLime)
                                        }
                                    }
                                    Spacer(Modifier.height(4.dp))
                                    Text(stk.title, style = MaterialTheme.typography.titleMedium, color = palette.text)
                                    Text(stk.description, style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                                }
                            }
                            if (!owned) {
                                Spacer(Modifier.height(10.dp))
                                KqButton(
                                    text = if (stk.bossUnlockedOnly) "Clear ${stk.chapterId} Guardian to Unlock" else "Collect Sticker (${stk.costSparks} Sparks)",
                                    variant = KqButtonVariant.SECONDARY,
                                    enabled = !stk.bossUnlockedOnly,
                                    onClick = { viewModel.unlockStickerWithSparks(stk) },
                                    testTag = "sticker_unlock_${stk.id}"
                                )
                            } else {
                                Spacer(Modifier.height(6.dp))
                                KqTag(text = "Collected in Album", containerColor = KqLime, contentColor = KqNight)
                            }
                        }
                    }
                }

                2 -> {
                    item {
                        KqCard(containerColor = palette.surfaceTint) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Quo(expression = QuoExpression.PROUD, size = 72.dp)
                                Spacer(Modifier.width(12.dp))
                                val equipped = BlueprintCatalog.wardrobeCatalog.firstOrNull { it.id == state.gameProgress.equippedWardrobeId }
                                Column {
                                    Text("Equipped: ${equipped?.emojiBadge ?: ""} ${equipped?.title ?: "Classic"}", style = MaterialTheme.typography.titleMedium, color = palette.text)
                                    Text("Unlock badges & themes purely with earned Sparks.", style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                                }
                            }
                        }
                    }
                    items(BlueprintCatalog.wardrobeCatalog, key = { it.id }) { item ->
                        val owned = item.id in state.gameProgress.ownedWardrobeIds
                        val equipped = item.id == state.gameProgress.equippedWardrobeId
                        KqCard(borderColor = if (equipped) KqLime else palette.border) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(item.emojiBadge, fontSize = 32.sp)
                                Spacer(Modifier.width(12.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(item.title, style = MaterialTheme.typography.titleMedium, color = palette.text)
                                    Text(item.description, style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                                }
                            }
                            Spacer(Modifier.height(10.dp))
                            KqButton(
                                text = when {
                                    equipped -> "Equipped"
                                    owned -> "Equip"
                                    else -> "Unlock (${item.costSparks} Sparks)"
                                },
                                variant = if (equipped) KqButtonVariant.LIME_ON_DARK else KqButtonVariant.SECONDARY,
                                enabled = !equipped,
                                onClick = { viewModel.buyOrEquipWardrobeItem(item) },
                                testTag = "wardrobe_${item.id}"
                            )
                        }
                    }
                }

                else -> {
                    item {
                        Text("Golden Pages Trophy Room (${state.gameProgress.restoredPages.size}/10)", style = MaterialTheme.typography.titleLarge, color = palette.text)
                    }
                    items(BlueprintCatalog.worldSpecs, key = { it.id }) { spec ->
                        val restored = spec.id in state.gameProgress.restoredPages
                        KqCard(
                            containerColor = if (restored) KqNight else palette.surface,
                            borderColor = if (restored) KqLime else palette.border
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(
                                    imageVector = Icons.Default.EmojiEvents,
                                    contentDescription = null,
                                    tint = if (restored) KqLime else palette.mutedText,
                                    modifier = Modifier.size(28.dp)
                                )
                                Spacer(Modifier.width(10.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = "${spec.number}. ${spec.title} Golden Page",
                                        style = MaterialTheme.typography.titleMedium,
                                        color = if (restored) Color.White else palette.text
                                    )
                                    Text(
                                        text = if (restored) "Restored! Guardian cleared & trophy earned." else "Defeat ${spec.title}'s World Guardian to restore this page.",
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = if (restored) Color.White.copy(alpha = 0.82f) else palette.mutedText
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
