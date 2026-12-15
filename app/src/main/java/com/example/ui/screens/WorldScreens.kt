package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Help
import androidx.compose.material.icons.automirrored.filled.VolumeOff
import androidx.compose.material.icons.automirrored.filled.VolumeUp
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.CollectionsBookmark
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Explore
import androidx.compose.material.icons.filled.Extension
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.WorkspacePremium
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.avatar.UserIdentityAvatar
import com.example.data.StringsI18n
import com.example.design.KqButton
import com.example.design.KqButtonVariant
import com.example.design.KqCard
import com.example.design.KqChip
import com.example.design.KqLime
import com.example.design.KqNight
import com.example.design.KqPathNode3D
import com.example.design.KqProgressBar
import com.example.design.KqRing
import com.example.design.KqTag
import com.example.design.KqTopBar
import com.example.design.KqViolet
import com.example.design.KqVioletDeep
import com.example.design.LocalKnowIqPalette
import com.example.design.LocalKnowIqTokens
import com.example.design.WorldPortalTransitionOverlay
import com.example.design.WorldSceneryBackdrop
import com.example.design.unitIconFor
import com.example.design.worldBadgeShape
import com.example.engine.AuthorityService
import com.example.engine.BlueprintCatalog
import com.example.engine.GameEngine
import com.example.engine.WorldStatus
import com.example.mascot.GuideExpression
import com.example.mascot.Quo
import com.example.mascot.QuoExpression
import com.example.mascot.WorldGuideMascot
import com.example.model.AgeMode
import com.example.model.AppLanguage
import com.example.model.BlueprintChapter
import com.example.model.SessionMode
import com.example.model.TaskType
import com.example.model.WorldSpec
import com.example.ui.state.KnowIqUiState
import com.example.ui.state.KnowIqViewModel

@Composable
fun WorldParallaxBackdrop(
    spec: WorldSpec,
    modifier: Modifier = Modifier
) {
    WorldSceneryBackdrop(spec = spec, modifier = modifier)
}

@Composable
fun WorldMapScreen(
    state: KnowIqUiState,
    viewModel: KnowIqViewModel,
    onOpenChapter: (String) -> Unit,
    onOpenCollections: () -> Unit,
    onOpenPractice: () -> Unit,
    onOpenProfile: () -> Unit,
    onOpenChallenge: () -> Unit = {}
) {
    val palette = LocalKnowIqPalette.current
    val tokens = LocalKnowIqTokens.current
    val copy = StringsI18n.get(state.profile.language)
    val isChild = state.effectiveAgeMode.isUnder13
    val isTinyOrLittle = state.effectiveAgeMode == AgeMode.TINY || state.effectiveAgeMode == AgeMode.LITTLE
    val today = state.effectiveEpochDay
    val weeklyDays = AuthorityService.weeklyDaysCompleted(state.streak, today)
    val chapters = BlueprintCatalog.chapters
    val dailyMystery = androidx.compose.runtime.remember(today, state.gameProgress.taskRecords.size, state.profile.isPremium) {
        GameEngine.dailyMysteryTask(chapters, state.gameProgress, state.profile.isPremium, today)
    }

    // Mystery preview dialog (fixed Spark range, never random-chance lootboxes!)
    val pendingMystery = state.pendingMysteryTask
    if (pendingMystery != null) {
        val ch = BlueprintCatalog.findChapter(pendingMystery.chapterId)
        AlertDialog(
            onDismissRequest = { viewModel.dismissMysteryReveal() },
            title = { Text("Mystery Task Revealed!") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = "Skin: ${pendingMystery.skin}",
                        style = MaterialTheme.typography.titleMedium,
                        color = KqViolet
                    )
                    Text(
                        text = "World: ${ch?.spec?.title ?: "Quest"} · ${pendingMystery.scaledQuestionCount(state.effectiveAgeMode)} puzzles (Level ${pendingMystery.baseDifficulty})",
                        style = MaterialTheme.typography.bodyMedium
                    )
                    Text(
                        text = "Fixed reward range: 2–4 Sparks + Fun Fact Card (+1 Spark).",
                        style = MaterialTheme.typography.labelLarge,
                        color = palette.linkAccent
                    )
                }
            },
            confirmButton = {
                KqButton(
                    text = "Play Now",
                    onClick = { viewModel.startWorldTask(pendingMystery.id) },
                    testTag = "mystery_play_btn"
                )
            },
            dismissButton = {
                TextButton(onClick = { viewModel.dismissMysteryReveal() }) { Text("Not now") }
            }
        )
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.background)
            .testTag("world_map_list"),
        contentPadding = PaddingValues(horizontal = tokens.screenMargin, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // 1. Top Gamified HUD: Avatar, Streak Flame, Energy Bolts (13+) or Play-Time Ring (Kids), Sparks
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.clickable { onOpenProfile() }
                ) {
                    UserIdentityAvatar(
                        identityKind = state.profile.identityKind,
                        recipe = state.profile.avatarRecipe,
                        photoUri = state.profile.photoUri,
                        photoZoom = state.profile.photoZoom,
                        size = 46.dp,
                        isRoundedSquare = true
                    )
                    Spacer(Modifier.width(10.dp))
                    Column {
                        Text(
                            text = "Hi, ${state.profile.nickname}",
                            style = MaterialTheme.typography.titleMedium,
                            color = palette.text
                        )
                        Text(
                            text = "${state.gameProgress.restoredPages.size}/10 Golden Pages",
                            style = MaterialTheme.typography.labelMedium,
                            color = palette.mutedText
                        )
                    }
                }

                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                    // Streak Flame Pill (always visible — holds learner via streak!)
                    Surface(
                        shape = RoundedCornerShape(999.dp),
                        color = KqNight,
                        border = BorderStroke(1.5.dp, KqViolet),
                        modifier = Modifier.testTag("hud_streak_pill")
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = if (isTinyOrLittle) Icons.Default.Star else Icons.Default.LocalFireDepartment,
                                contentDescription = "Streak",
                                tint = KqLime,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(Modifier.width(3.dp))
                            Text(
                                text = if (isTinyOrLittle) "${state.streak.completedEpochDays.size}" else "${state.streak.currentStreak}d",
                                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Black),
                                color = KqLime
                            )
                        }
                    }

                    // Sparks Pill (earned only, never sold)
                    Surface(
                        shape = RoundedCornerShape(999.dp),
                        color = palette.surfaceTint,
                        border = BorderStroke(1.5.dp, KqViolet),
                        modifier = Modifier
                            .clickable { onOpenCollections() }
                            .testTag("hud_sparks_pill")
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Default.AutoAwesome, contentDescription = "Sparks", tint = KqViolet, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(3.dp))
                            Text(
                                text = "${state.gameProgress.sparks}",
                                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Black),
                                color = palette.text
                            )
                        }
                    }

                    // Ambient Sound Mute/Unmute Toggle (Muted by default)
                    Surface(
                        shape = RoundedCornerShape(999.dp),
                        color = palette.surface,
                        border = BorderStroke(1.5.dp, palette.border),
                        modifier = Modifier
                            .clickable { viewModel.toggleAmbientAudio() }
                            .testTag("ambient_audio_toggle")
                    ) {
                        Box(modifier = Modifier.padding(7.dp), contentAlignment = Alignment.Center) {
                            Icon(
                                imageVector = if (state.gameProgress.ambientAudioEnabled) {
                                    Icons.AutoMirrored.Filled.VolumeUp
                                } else {
                                    Icons.AutoMirrored.Filled.VolumeOff
                                },
                                contentDescription = if (state.gameProgress.ambientAudioEnabled) "Mute ambient sound" else "Enable ambient sound",
                                tint = if (state.gameProgress.ambientAudioEnabled) KqViolet else palette.mutedText,
                                modifier = Modifier.size(16.dp)
                            )
                        }
                    }

                    // Energy Bolts (13+ ONLY) or Kid Play-Time Pill (Under-13 has NO energy bar!)
                    if (isChild) {
                        Surface(
                            shape = RoundedCornerShape(999.dp),
                            color = palette.surface,
                            border = BorderStroke(1.5.dp, palette.border),
                            modifier = Modifier.testTag("hud_kids_time_pill")
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 9.dp, vertical = 6.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(Icons.Default.Schedule, contentDescription = "Daily playtime", tint = KqViolet, modifier = Modifier.size(15.dp))
                                Spacer(Modifier.width(3.dp))
                                Text(
                                    text = "${state.gameProgress.kidsMinutesPlayedToday}/${state.gameProgress.kidsDailyLimitMinutes}m",
                                    style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold),
                                    color = palette.text
                                )
                            }
                        }
                    } else {
                        Surface(
                            shape = RoundedCornerShape(999.dp),
                            color = palette.surface,
                            border = BorderStroke(1.5.dp, palette.border),
                            modifier = Modifier.testTag("hud_bolts_pill")
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 9.dp, vertical = 6.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(Icons.Default.Bolt, contentDescription = "Energy Bolts", tint = KqViolet, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(2.dp))
                                Text(
                                    text = "${state.gameProgress.energyBolts}/${state.gameProgress.maxEnergyBolts}",
                                    style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Black),
                                    color = palette.text
                                )
                            }
                        }
                    }
                }
            }
        }

        // 2. Story Hero Banner + Daily Spark (Always Free, Keeps Your Streak!)
        item {
            val shape = RoundedCornerShape(tokens.cornerLarge())
            Box(modifier = Modifier.fillMaxWidth()) {
                Box(
                    modifier = Modifier
                        .matchParentSize()
                        .padding(top = 5.dp)
                        .clip(shape)
                        .background(Color(0xFF100436))
                )
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(bottom = 5.dp),
                    shape = shape,
                    color = KqNight,
                    border = BorderStroke(2.dp, KqViolet)
                ) {
                    Box(modifier = Modifier.fillMaxWidth()) {
                        Image(
                            painter = painterResource(id = R.drawable.img_hero_brain_path),
                            contentDescription = null,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.matchParentSize()
                        )
                        Box(
                            modifier = Modifier
                                .matchParentSize()
                                .background(
                                    Brush.verticalGradient(
                                        listOf(KqNight.copy(alpha = 0.72f), KqNight.copy(alpha = 0.94f))
                                    )
                                )
                        )
                        Column(modifier = Modifier.padding(tokens.cardPadding)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Column(modifier = Modifier.weight(1f)) {
                                    KqTag(
                                        text = if (today in state.streak.completedEpochDays) "STREAK LIT TODAY!" else "DAILY SPARK · FREE",
                                        containerColor = KqLime,
                                        contentColor = KqNight
                                    )
                                    Spacer(Modifier.height(8.dp))
                                    Text(
                                        text = "10 Golden Pages",
                                        style = MaterialTheme.typography.headlineMedium,
                                        color = Color.White
                                    )
                                    Spacer(Modifier.height(4.dp))
                                    Text(
                                        text = "Easy start · Daily streak climbs",
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = Color.White.copy(alpha = 0.88f)
                                    )
                                }
                                Spacer(Modifier.width(8.dp))
                                Quo(expression = QuoExpression.WELCOME, size = 84.dp)
                            }
                            Spacer(Modifier.height(12.dp))
                            KqButton(
                                text = if (today in state.streak.completedEpochDays) "Play Daily Spark (Free)" else "Start Daily Spark · Keep Streak",
                                variant = KqButtonVariant.LIME_ON_DARK,
                                leadingIcon = Icons.Default.PlayArrow,
                                onClick = {
                                    val firstCore = chapters.first().units.first().coreTasks.first().id
                                    viewModel.startWorldTask(firstCore, isDailySpark = true)
                                },
                                testTag = "home_start_daily_btn"
                            )
                        }
                    }
                }
            }
        }

        // 3. Today Strip: Daily Puzzle + Week Ring + Collections + Daily Mystery
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                KqCard(
                    modifier = Modifier.weight(1f).testTag("daily_puzzle_card"),
                    onClick = { viewModel.startSession(SessionMode.DAILY_PUZZLE) }
                ) {
                    KqTag(text = "DAILY PUZZLE", containerColor = KqLime, contentColor = KqNight)
                    Spacer(Modifier.height(6.dp))
                    Text("Daily KnowIQ Puzzle", style = MaterialTheme.typography.titleMedium, color = palette.text)
                    Text("Matched gently to Level ${((state.averageUserRating - 750.0) / 110.0).toInt().coerceIn(1, 5)}", style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                }

                KqCard(
                    modifier = Modifier.weight(1f).testTag("collections_card"),
                    onClick = onOpenCollections
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.CollectionsBookmark, contentDescription = null, tint = KqViolet)
                        Spacer(Modifier.width(6.dp))
                        Text("Collections", style = MaterialTheme.typography.titleMedium, color = palette.text)
                    }
                    Spacer(Modifier.height(6.dp))
                    Text("${state.gameProgress.collectedFacts.size} Fun Facts · Wardrobe", style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                }
            }
        }

        // Share-Code Speed Duel Challenge Arena card
        item {
            KqCard(
                containerColor = KqNight,
                borderColor = KqLime,
                onClick = onOpenChallenge,
                modifier = Modifier.testTag("home_challenge_arena_card")
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                        Icon(Icons.Default.Bolt, contentDescription = null, tint = KqLime, modifier = Modifier.size(28.dp))
                        Spacer(Modifier.width(10.dp))
                        Column {
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                Text("Challenge Arena", style = MaterialTheme.typography.titleMedium, color = Color.White)
                                KqTag(text = "SHARE CODE", containerColor = KqLime, contentColor = KqNight)
                            }
                            Text(
                                text = "Race friends · Fastest wins!",
                                style = MaterialTheme.typography.bodyMedium,
                                color = Color.White.copy(alpha = 0.82f)
                            )
                        }
                    }
                    Icon(Icons.Default.PlayArrow, contentDescription = "Open Challenge Arena", tint = KqLime)
                }
            }
        }

        // Daily Mystery + Week Ring + Today's Brain Path quick strip
        item {
            KqCard(containerColor = palette.surfaceTint) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                        KqRing(
                            progress = weeklyDays / 5f,
                            centerText = "$weeklyDays/5",
                            size = 52.dp,
                            strokeWidth = 6.dp,
                            ringColor = KqViolet,
                            trackColor = palette.surface
                        )
                        Spacer(Modifier.width(12.dp))
                        Column {
                            Text("Weekly Ring", style = MaterialTheme.typography.titleMedium, color = palette.text)
                            Text(
                                text = if (!isChild) "${state.streak.freezesHeld}/2 freezes · Mystery ?" else "1 quest a day = stars",
                                style = MaterialTheme.typography.bodyMedium,
                                color = palette.mutedText
                            )
                        }
                    }
                    KqPathNode3D(
                        icon = Icons.AutoMirrored.Filled.Help,
                        contentDesc = "Daily Mystery Task",
                        faceColor = KqLime,
                        lipColor = Color(0xFF93BA00),
                        iconTint = KqNight,
                        isActivePulse = true,
                        size = 54.dp,
                        onClick = { viewModel.requestMysteryReveal(dailyMystery) },
                        modifier = Modifier.testTag("daily_mystery_node")
                    )
                }
            }
        }

        // 4. The 10 Floating Worlds Overworld
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Column {
                    Text("10 Cognitive Worlds", style = MaterialTheme.typography.headlineMedium, color = palette.text)
                    Text("112 units · 3,263 tasks · Unlock all 10 one by one", style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                }
                if (state.gameProgress.unlockAllDevOverride) {
                    KqTag(text = "Dev Unlocked", containerColor = KqLime, contentColor = KqNight)
                }
            }
        }

        itemsIndexed(chapters, key = { _, ch -> ch.spec.id }) { idx, chapter ->
            val worldStatus = GameEngine.worldStatus(idx, chapters, state.gameProgress, state.profile.isPremium)
            val doneTasksInWorld = chapter.units.sumOf { u ->
                u.tasks.count { (state.gameProgress.taskRecords[it.id]?.stars ?: 0) >= 1 }
            }

            WorldIslandCard(
                chapter = chapter,
                worldStatus = worldStatus,
                doneTasks = doneTasksInWorld,
                onClick = { onOpenChapter(chapter.spec.id) }
            )
        }

        // Quick shortcut to Today's Brain Path Practice
        item {
            KqCard(onClick = onOpenPractice) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Default.Extension, contentDescription = null, tint = KqViolet)
                    Spacer(Modifier.width(10.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Need targeted skill practice?", style = MaterialTheme.typography.titleMedium, color = palette.text)
                        Text("Open 10 Areas, Mistakes Notebook & Spaced Review", style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                    }
                }
            }
        }
    }
}

@Composable
private fun WorldIslandCard(
    chapter: BlueprintChapter,
    worldStatus: WorldStatus,
    doneTasks: Int,
    onClick: () -> Unit
) {
    val palette = LocalKnowIqPalette.current
    val tokens = LocalKnowIqTokens.current
    val spec = chapter.spec
    val isLocked = worldStatus == WorldStatus.LOCKED
    val shape = RoundedCornerShape(tokens.cornerLarge())

    Box(modifier = Modifier.fillMaxWidth()) {
        Box(
            modifier = Modifier
                .matchParentSize()
                .padding(top = 5.dp)
                .clip(shape)
                .background(if (isLocked) palette.border else KqVioletDeep)
        )
        Surface(
            modifier = Modifier
                .fillMaxWidth()
                .padding(bottom = 5.dp)
                .clip(shape)
                .clickable(onClick = onClick)
                .testTag("world_card_${spec.id}"),
            shape = shape,
            color = if (isLocked) palette.surface else KqNight,
            border = BorderStroke(2.dp, if (isLocked) palette.border else spec.accentColor)
        ) {
            Box(modifier = Modifier.fillMaxWidth()) {
                if (!isLocked) {
                    WorldParallaxBackdrop(spec = spec, modifier = Modifier.matchParentSize())
                }
                Column(modifier = Modifier.padding(16.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                            KqTag(
                                text = "WORLD ${spec.number}",
                                containerColor = if (isLocked) palette.surfaceTint else spec.accentColor,
                                contentColor = KqNight
                            )
                            KqTag(
                                text = when (worldStatus) {
                                    WorldStatus.CLEARED -> "PAGE RESTORED"
                                    WorldStatus.CURRENT -> "OPEN"
                                    WorldStatus.LOCKED -> "WORLD ${spec.number - 1} BOSS"
                                },
                                containerColor = if (!isLocked) KqLime else palette.surfaceTint,
                                contentColor = KqNight
                            )
                        }
                        when (worldStatus) {
                            WorldStatus.CLEARED -> Icon(Icons.Default.EmojiEvents, contentDescription = "Golden Page Restored", tint = KqLime)
                            WorldStatus.LOCKED -> Icon(Icons.Default.Lock, contentDescription = "Locked", tint = palette.mutedText)
                            WorldStatus.CURRENT -> Icon(Icons.Default.Explore, contentDescription = "Open", tint = KqLime)
                        }
                    }
                    Spacer(Modifier.height(10.dp))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        WorldGuideMascot(
                            chapterId = spec.id,
                            expression = when (worldStatus) {
                                WorldStatus.CLEARED -> GuideExpression.CELEBRATE
                                WorldStatus.CURRENT -> GuideExpression.CHEER
                                WorldStatus.LOCKED -> GuideExpression.THINK
                            },
                            size = 56.dp
                        )
                        Spacer(Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = spec.title,
                                style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Black),
                                color = if (isLocked) palette.text else Color.White
                            )
                            Text(
                                text = "Guide: ${spec.guideName} ${spec.guideSpecies} · ${spec.mainArea.shortTitle}",
                                style = MaterialTheme.typography.bodyMedium,
                                color = if (isLocked) palette.mutedText else Color.White.copy(alpha = 0.88f)
                            )
                        }
                    }
                    Spacer(Modifier.height(10.dp))
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text(
                            text = "${chapter.units.size} Units · ${chapter.totalTasks} Tasks",
                            style = MaterialTheme.typography.labelMedium,
                            color = if (isLocked) palette.mutedText else KqLime
                        )
                        Text(
                            text = "$doneTasks cleared",
                            style = MaterialTheme.typography.labelMedium,
                            color = if (isLocked) palette.mutedText else Color.White
                        )
                    }
                    Spacer(Modifier.height(6.dp))
                    KqProgressBar(
                        progress = (doneTasks.toFloat() / chapter.totalTasks.coerceAtLeast(1)).coerceIn(0f, 1f),
                        fillColor = if (isLocked) palette.mutedText else KqLime,
                        trackColor = if (isLocked) palette.surfaceTint else Color.White.copy(alpha = 0.2f),
                        height = 10.dp
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ChapterMapScreen(
    chapterId: String,
    state: KnowIqUiState,
    viewModel: KnowIqViewModel,
    onBack: () -> Unit,
    onOpenUnit: (String) -> Unit,
    onOpenSecretIsland: (String) -> Unit = {}
) {
    val palette = LocalKnowIqPalette.current
    val tokens = LocalKnowIqTokens.current
    val chapter = BlueprintCatalog.findChapter(chapterId) ?: BlueprintCatalog.chapters.first()
    val spec = chapter.spec
    val isSecretOpen = GameEngine.isSecretIslandUnlocked(chapter, state.gameProgress)
    val greeting = if (state.profile.language == AppLanguage.HI) spec.guideGreetingHi else spec.guideGreetingEn
    val isFirstArrival = chapterId !in state.gameProgress.visitedWorldIds
    val chIndex = BlueprintCatalog.chapters.indexOfFirst { it.spec.id == chapterId }.coerceAtLeast(0)
    val isWorldOpen = GameEngine.isWorldUnlocked(chIndex, BlueprintCatalog.chapters, state.gameProgress, state.profile.isPremium)
    var showPortal by remember(chapterId) { mutableStateOf(!tokens.reduceMotion) }

    Box(modifier = Modifier.fillMaxSize()) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.background)
    ) {
        KqTopBar(
            title = "${spec.number}. ${spec.title}",
            onBack = onBack,
            trailing = {
                IconButton(
                    onClick = { viewModel.toggleAmbientAudio(spec.id) },
                    modifier = Modifier.testTag("chapter_ambient_toggle")
                ) {
                    Icon(
                        imageVector = if (state.gameProgress.ambientAudioEnabled) Icons.AutoMirrored.Filled.VolumeUp else Icons.AutoMirrored.Filled.VolumeOff,
                        contentDescription = if (state.gameProgress.ambientAudioEnabled) "Mute world chimes" else "Enable world chimes",
                        tint = if (state.gameProgress.ambientAudioEnabled) KqViolet else palette.mutedText
                    )
                }
            }
        )

        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .testTag("chapter_map_list"),
            contentPadding = PaddingValues(horizontal = tokens.screenMargin, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // World Guide Arrival & Welcome Scene
            item {
                Surface(
                    shape = RoundedCornerShape(tokens.cornerLarge()),
                    color = KqNight,
                    border = BorderStroke(2.dp, spec.accentColor),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Box(modifier = Modifier.fillMaxWidth()) {
                        WorldParallaxBackdrop(spec = spec, modifier = Modifier.matchParentSize())
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                WorldGuideMascot(
                                    chapterId = spec.id,
                                    expression = if (isFirstArrival) GuideExpression.GREET else GuideExpression.CHEER,
                                    size = if (isFirstArrival) 84.dp else 72.dp
                                )
                                Spacer(Modifier.width(12.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                        KqTag(text = "${spec.guideName} ${spec.guideSpecies}", containerColor = spec.accentColor, contentColor = KqNight)
                                        if (isFirstArrival) {
                                            KqTag(text = "ARRIVAL", containerColor = KqLime, contentColor = KqNight)
                                        }
                                    }
                                    Spacer(Modifier.height(6.dp))
                                    Text(greeting, style = MaterialTheme.typography.bodyMedium, color = Color.White)
                                    Spacer(Modifier.height(4.dp))
                                    Text("You quietly learn: ${spec.whatPlayersLearn}", style = MaterialTheme.typography.labelMedium, color = KqLime)
                                }
                            }
                            if (isFirstArrival) {
                                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    KqChip(
                                        label = if (state.gameProgress.ambientAudioEnabled) "Sound: On" else "Sound: Muted",
                                        selected = state.gameProgress.ambientAudioEnabled,
                                        onClick = { viewModel.toggleAmbientAudio(spec.id) }
                                    )
                                    KqButton(
                                        text = "Say Hi & Explore ${spec.title}",
                                        variant = KqButtonVariant.LIME_ON_DARK,
                                        onClick = { viewModel.markWorldVisited(spec.id) },
                                        testTag = "world_arrival_enter_btn"
                                    )
                                }
                            }
                        }
                    }
                }
            }

            if (!isWorldOpen) {
                item {
                    KqCard(containerColor = palette.surfaceTint, borderColor = spec.accentColor) {
                        Text("World Locked Preview", style = MaterialTheme.typography.titleMedium, color = palette.text)
                        Text(
                            text = "Pass World ${spec.number - 1}'s final Gatekeeper Boss to unlock ${spec.title} sequentially, or enable Unlock All in Developer Lab.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = palette.mutedText
                        )
                    }
                }
            }

            // Secret Island + World Guardian Card (unlocks when all unit Bosses are cleared)
            item {
                KqCard(
                    containerColor = if (isSecretOpen) KqNight else palette.surfaceTint,
                    borderColor = if (isSecretOpen) KqLime else palette.border
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = if (isSecretOpen) Icons.Default.WorkspacePremium else Icons.Default.Lock,
                            contentDescription = null,
                            tint = if (isSecretOpen) KqLime else palette.mutedText
                        )
                        Spacer(Modifier.width(10.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "Secret Island & World Guardian",
                                style = MaterialTheme.typography.titleMedium,
                                color = if (isSecretOpen) Color.White else palette.text
                            )
                            Text(
                                text = if (isSecretOpen) "Unlocked! ${chapter.secretTasks.size} rare quests + Guardian Showdown for the Golden Page."
                                else "Clear all ${chapter.units.size} unit Bosses to reveal Secret Island & the Golden Page.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = if (isSecretOpen) Color.White.copy(alpha = 0.85f) else palette.mutedText
                            )
                        }
                    }
                    if (isSecretOpen) {
                        Spacer(Modifier.height(10.dp))
                        KqButton(
                            text = "Explore Secret Island (${chapter.secretTasks.size} Quests)",
                            variant = KqButtonVariant.LIME_ON_DARK,
                            onClick = { onOpenSecretIsland(chapter.spec.id) },
                            testTag = "open_secret_island_btn"
                        )
                        Spacer(Modifier.height(6.dp))
                        KqButton(
                            text = "Challenge World Guardian (Restore Golden Page)",
                            variant = KqButtonVariant.SECONDARY,
                            onClick = { viewModel.startWorldTask(chapter.guardianTask.id) },
                            testTag = "guardian_challenge_btn"
                        )
                    }
                }
            }

            itemsIndexed(chapter.units, key = { _, u -> u.id }) { idx, unit ->
                val unlocked = isWorldOpen && GameEngine.isUnitUnlocked(chapter, idx, state.gameProgress)
                val coreDone = GameEngine.unitCoreDoneCount(unit, state.gameProgress)
                val coreTotal = unit.coreTasks.size
                val bossRec = unit.bossTask?.let { state.gameProgress.taskRecords[it.id] }
                val starsEarned = GameEngine.unitStarsCount(unit, state.gameProgress)

                KqCard(
                    containerColor = if (unlocked) palette.surface else palette.background,
                    borderColor = if (unlocked) spec.accentColor else palette.border,
                    onClick = if (unlocked) {
                        { onOpenUnit(unit.id) }
                    } else null,
                    modifier = Modifier.testTag("unit_card_${unit.id}")
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Surface(
                            shape = worldBadgeShape(spec.number),
                            color = if (unlocked) spec.accentColor.copy(alpha = 0.16f) else palette.surfaceTint,
                            border = BorderStroke(1.5.dp, if (unlocked) spec.accentColor else palette.border),
                            modifier = Modifier.size(44.dp)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(
                                    imageVector = unitIconFor(spec.id, idx),
                                    contentDescription = null,
                                    tint = if (unlocked) KqViolet else palette.mutedText,
                                    modifier = Modifier.size(22.dp)
                                )
                            }
                        }
                        Spacer(Modifier.width(10.dp))
                        KqRing(
                            progress = coreDone.toFloat() / coreTotal.coerceAtLeast(1),
                            centerText = "$coreDone/$coreTotal",
                            size = 54.dp,
                            strokeWidth = 6.dp,
                            ringColor = if (unlocked) spec.accentColor else palette.border,
                            trackColor = palette.surfaceTint
                        )
                        Spacer(Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                KqTag(
                                    text = "Unit ${idx + 1} · Level ${unit.baseDifficulty}",
                                    containerColor = if (unlocked) palette.surfaceTint else palette.background,
                                    contentColor = palette.text
                                )
                                if ((bossRec?.stars ?: 0) >= 1) {
                                    KqTag(text = "Boss Cleared", containerColor = KqLime, contentColor = KqNight)
                                }
                            }
                            Spacer(Modifier.height(4.dp))
                            Text(unit.title, style = MaterialTheme.typography.titleMedium, color = palette.text)
                            Text(
                                text = if (unlocked) {
                                    "Need ${unit.requiredCoreToUnlockNext}/$coreTotal core + Boss (or ≥90% Boss test-out) · ★ $starsEarned"
                                } else {
                                    "Locked · Pass previous unit Boss & 60% core (or ≥90% Boss test-out)"
                                },
                                style = MaterialTheme.typography.bodyMedium,
                                color = palette.mutedText
                            )
                        }
                        if (!unlocked) {
                            Icon(Icons.Default.Lock, contentDescription = "Unit locked", tint = palette.mutedText)
                        }
                    }
                }
            }
        }
    }
    if (showPortal) {
        WorldPortalTransitionOverlay(
            spec = spec,
            subtitle = "World ${spec.number}",
            onFinished = { showPortal = false }
        )
    }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun UnitRegionScreen(
    unitId: String,
    state: KnowIqUiState,
    viewModel: KnowIqViewModel,
    onBack: () -> Unit
) {
    val palette = LocalKnowIqPalette.current
    val tokens = LocalKnowIqTokens.current
    val unit = BlueprintCatalog.findUnit(unitId) ?: BlueprintCatalog.chapters.first().units.first()
    val chapter = BlueprintCatalog.findChapter(unit.chapterId) ?: BlueprintCatalog.chapters.first()
    val spec = chapter.spec

    val coreTasks = androidx.compose.runtime.remember(unit.id, state.gameProgress.layoutSeed) {
        GameEngine.orderedCoreTasks(unit, state.gameProgress.layoutSeed)
    }
    val revealedOptionals = androidx.compose.runtime.remember(unit.id, state.gameProgress.taskRecords, state.gameProgress.unlockAllDevOverride) {
        GameEngine.revealedOptionalTasks(unit, state.gameProgress)
    }
    val coreDone = GameEngine.unitCoreDoneCount(unit, state.gameProgress)
    val neededCore = (unit.requiredCoreToUnlockNext - coreDone).coerceAtLeast(0)
    val bossTask = unit.bossTask

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.background)
    ) {
        KqTopBar(title = unit.title, onBack = onBack)

        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .testTag("unit_region_list"),
            contentPadding = PaddingValues(horizontal = tokens.screenMargin, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            // Honest Mastery & Boss Gate Status
            item {
                KqCard(containerColor = KqNight, borderColor = spec.accentColor) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        KqRing(
                            progress = coreDone.toFloat() / unit.coreTasks.size.coerceAtLeast(1),
                            centerText = "$coreDone/${unit.coreTasks.size}",
                            size = 58.dp,
                            strokeWidth = 6.dp,
                            ringColor = KqLime,
                            trackColor = Color.White.copy(alpha = 0.2f),
                            textColor = Color.White
                        )
                        Spacer(Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text("Free-Choice Cluster · Level ${unit.baseDifficulty}", style = MaterialTheme.typography.titleMedium, color = Color.White)
                            Text(
                                text = if (neededCore > 0) "$neededCore more core tasks + Boss to unlock next unit (or ≥90% Boss Test-Out)."
                                else "Core requirement met! Beat the Gatekeeper Boss to open the next unit.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = Color.White.copy(alpha = 0.85f)
                            )
                        }
                    }
                }
            }

            // Core Task Nodes (Free choice, seeded layout!)
            item {
                Text("Core Quests (All Open — Play in Any Order)", style = MaterialTheme.typography.titleMedium, color = palette.text)
                Spacer(Modifier.height(8.dp))
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    coreTasks.forEachIndexed { idx, task ->
                        val rec = state.gameProgress.taskRecords[task.id]
                        val stars = rec?.stars ?: 0
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            modifier = Modifier.width(96.dp)
                        ) {
                            KqPathNode3D(
                                icon = if (stars > 0) Icons.Default.Check else Icons.Default.PlayArrow,
                                contentDesc = "${task.skin}, ${task.scaledQuestionCount(state.effectiveAgeMode)} questions",
                                faceColor = if (stars > 0) KqLime else spec.accentColor,
                                lipColor = if (stars > 0) Color(0xFF93BA00) else KqVioletDeep,
                                iconTint = KqNight,
                                isActivePulse = stars == 0 && idx == 0,
                                size = 62.dp,
                                onClick = { viewModel.startWorldTask(task.id) },
                                modifier = Modifier.testTag("task_node_${task.id}")
                            )
                            Spacer(Modifier.height(4.dp))
                            Text(
                                text = task.skin,
                                style = MaterialTheme.typography.labelMedium,
                                color = palette.text,
                                maxLines = 1
                            )
                            Text(
                                text = "${"★".repeat(stars)}${"☆".repeat(3 - stars)} · ${task.scaledQuestionCount(state.effectiveAgeMode)}q",
                                style = MaterialTheme.typography.labelSmall,
                                color = palette.mutedText
                            )
                        }
                    }
                }
            }

            // Gradually Revealed Side Quests & Mystery "?" Bubbles
            if (revealedOptionals.isNotEmpty()) {
                item {
                    Text("Discovered Side Quests & Mystery ?", style = MaterialTheme.typography.titleMedium, color = palette.text)
                    Spacer(Modifier.height(8.dp))
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        revealedOptionals.forEach { task ->
                            val rec = state.gameProgress.taskRecords[task.id]
                            val stars = rec?.stars ?: 0
                            val isMystery = task.type == TaskType.MYSTERY && stars == 0
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                modifier = Modifier.width(96.dp)
                            ) {
                                KqPathNode3D(
                                    icon = if (isMystery) Icons.AutoMirrored.Filled.Help else Icons.Default.AutoAwesome,
                                    contentDesc = if (isMystery) "Mystery task" else task.skin,
                                    faceColor = if (stars > 0) KqLime else KqViolet,
                                    lipColor = KqVioletDeep,
                                    iconTint = if (stars > 0) KqNight else Color.White,
                                    size = 58.dp,
                                    onClick = {
                                        if (isMystery) viewModel.requestMysteryReveal(task)
                                        else viewModel.startWorldTask(task.id)
                                    },
                                    modifier = Modifier.testTag("optional_node_${task.id}")
                                )
                                Spacer(Modifier.height(4.dp))
                                Text(
                                    text = if (isMystery) "Mystery ?" else task.skin,
                                    style = MaterialTheme.typography.labelMedium,
                                    color = palette.text,
                                    maxLines = 1
                                )
                            }
                        }
                    }
                }
            } else {
                item {
                    KqCard(containerColor = palette.surfaceTint) {
                        Text(
                            text = "Explore & Discover: Complete any 2 Core Quests to reveal hidden Side Quests & Mystery ? challenges!",
                            style = MaterialTheme.typography.bodyMedium,
                            color = palette.text
                        )
                    }
                }
            }

            // Gatekeeper Boss Node
            if (bossTask != null) {
                item {
                    val bossRec = state.gameProgress.taskRecords[bossTask.id]
                    val bossStars = bossRec?.stars ?: 0
                    KqCard(
                        containerColor = KqNight,
                        borderColor = KqLime,
                        lipColor = KqVioletDeep
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Default.Shield, contentDescription = "Gatekeeper Boss", tint = KqLime, modifier = Modifier.size(34.dp))
                            Spacer(Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                KqTag(text = "UNIT GATEKEEPER BOSS", containerColor = KqLime, contentColor = KqNight)
                                Spacer(Modifier.height(4.dp))
                                Text("${unit.title} Gatekeeper", style = MaterialTheme.typography.titleMedium, color = Color.White)
                                Text(
                                    text = "${bossTask.scaledQuestionCount(state.effectiveAgeMode)} questions · Calm meter (you can never lose HP!). Score ≥90% to Test-Out immediately.",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = Color.White.copy(alpha = 0.85f)
                                )
                            }
                        }
                        Spacer(Modifier.height(10.dp))
                        KqButton(
                            text = if (bossStars > 0) "Replay Gatekeeper (Best ${bossRec?.bestAccuracyPct ?: 0}%)" else "Challenge Gatekeeper Boss",
                            variant = KqButtonVariant.LIME_ON_DARK,
                            onClick = { viewModel.startWorldTask(bossTask.id) },
                            testTag = "unit_boss_btn"
                        )
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SecretIslandScreen(
    chapterId: String,
    state: KnowIqUiState,
    viewModel: KnowIqViewModel,
    onBack: () -> Unit
) {
    val palette = LocalKnowIqPalette.current
    val tokens = LocalKnowIqTokens.current
    val chapter = BlueprintCatalog.findChapter(chapterId) ?: BlueprintCatalog.chapters.first()
    val spec = chapter.spec
    val isSecretUnlocked = GameEngine.isSecretIslandUnlocked(chapter, state.gameProgress)
    val guardian = chapter.guardianTask
    val guardianStars = state.gameProgress.taskRecords[guardian.id]?.stars ?: 0
    val rareSticker = BlueprintCatalog.stickerCatalog.firstOrNull { it.chapterId == spec.id && it.bossUnlockedOnly }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.background)
    ) {
        KqTopBar(title = "${spec.title} · Secret Island", onBack = onBack)

        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .testTag("secret_island_list"),
            contentPadding = PaddingValues(horizontal = tokens.screenMargin, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            item {
                Surface(
                    shape = RoundedCornerShape(tokens.cornerLarge()),
                    color = KqNight,
                    border = BorderStroke(2.dp, KqLime),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Box(modifier = Modifier.fillMaxWidth()) {
                        WorldParallaxBackdrop(spec = spec, modifier = Modifier.matchParentSize())
                        Row(
                            modifier = Modifier.padding(16.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            WorldGuideMascot(
                                chapterId = spec.id,
                                expression = GuideExpression.CELEBRATE,
                                size = 76.dp
                            )
                            Spacer(Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                KqTag(text = "SECRET ISLAND · ${chapter.secretTasks.size} QUESTS", containerColor = KqLime, contentColor = KqNight)
                                Spacer(Modifier.height(6.dp))
                                Text(
                                    text = "${spec.guideName}: Welcome to the hidden shore! Earn double-shine Sparks and restore ${spec.title}'s Golden Page.",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = Color.White
                                )
                            }
                        }
                    }
                }
            }

            if (rareSticker != null) {
                item {
                    KqCard(containerColor = palette.surfaceTint, borderColor = spec.accentColor) {
                        Text("Rare Emblem & Trophy Reward", style = MaterialTheme.typography.titleMedium, color = palette.text)
                        Text(
                            text = "${rareSticker.emojiBadge} ${rareSticker.title}: ${rareSticker.description}",
                            style = MaterialTheme.typography.bodyMedium,
                            color = palette.mutedText
                        )
                    }
                }
            }

            item {
                Text("Secret Island Quests", style = MaterialTheme.typography.titleMedium, color = palette.text)
                Spacer(Modifier.height(8.dp))
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    chapter.secretTasks.forEach { task ->
                        val stars = state.gameProgress.taskRecords[task.id]?.stars ?: 0
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            modifier = Modifier.width(98.dp)
                        ) {
                            KqPathNode3D(
                                icon = if (stars > 0) Icons.Default.Check else Icons.Default.Star,
                                contentDesc = task.skin,
                                faceColor = if (stars > 0) KqLime else spec.accentColor,
                                lipColor = KqVioletDeep,
                                iconTint = KqNight,
                                isActivePulse = isSecretUnlocked && stars == 0,
                                size = 60.dp,
                                onClick = { if (isSecretUnlocked) viewModel.startWorldTask(task.id) },
                                modifier = Modifier.testTag("secret_node_${task.id}")
                            )
                            Spacer(Modifier.height(4.dp))
                            Text(task.skin, style = MaterialTheme.typography.labelMedium, color = palette.text, maxLines = 1)
                            Text("${"★".repeat(stars)}${"☆".repeat(3 - stars)} · ${task.scaledQuestionCount(state.effectiveAgeMode)}q", style = MaterialTheme.typography.labelSmall, color = palette.mutedText)
                        }
                    }
                }
            }

            item {
                KqCard(containerColor = KqNight, borderColor = KqLime, lipColor = KqVioletDeep) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.WorkspacePremium, contentDescription = "World Guardian", tint = KqLime, modifier = Modifier.size(34.dp))
                        Spacer(Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            KqTag(text = "WORLD GUARDIAN SHOWDOWN", containerColor = KqLime, contentColor = KqNight)
                            Spacer(Modifier.height(4.dp))
                            Text("${spec.title} Guardian", style = MaterialTheme.typography.titleMedium, color = Color.White)
                            Text(
                                text = "${guardian.scaledQuestionCount(state.effectiveAgeMode)} puzzles · Restores the ${spec.title} Golden Page & +40 Sparks.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = Color.White.copy(alpha = 0.85f)
                            )
                        }
                    }
                    Spacer(Modifier.height(10.dp))
                    KqButton(
                        text = if (guardianStars > 0) "Replay World Guardian (Restored ★$guardianStars)" else "Challenge World Guardian",
                        variant = KqButtonVariant.LIME_ON_DARK,
                        enabled = isSecretUnlocked,
                        onClick = { viewModel.startWorldTask(guardian.id) },
                        testTag = "secret_guardian_btn"
                    )
                }
            }
        }
    }
}
