package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AcUnit
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.CloudOff
import androidx.compose.material.icons.filled.Extension
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.avatar.UserIdentityAvatar
import com.example.data.StringsI18n
import com.example.design.KqAmber
import com.example.design.KqButton
import com.example.design.KqButtonVariant
import com.example.design.KqCard
import com.example.design.KqLime
import com.example.design.KqNight
import com.example.design.KqPathNode3D
import com.example.design.KqProgressBar
import com.example.design.KqRing
import com.example.design.KqTag
import com.example.design.KqViolet
import com.example.design.KqVioletDeep
import com.example.design.LocalKnowIqPalette
import com.example.design.LocalKnowIqTokens
import com.example.engine.AuthorityService
import com.example.mascot.Quo
import com.example.mascot.QuoExpression
import com.example.model.AgeMode
import com.example.model.SessionMode
import com.example.ui.state.KnowIqUiState
import com.example.ui.state.KnowIqViewModel

@Composable
fun HomeScreen(
    state: KnowIqUiState,
    viewModel: KnowIqViewModel,
    onOpenPractice: () -> Unit,
    onOpenProfile: () -> Unit
) {
    val palette = LocalKnowIqPalette.current
    val tokens = LocalKnowIqTokens.current
    val copy = StringsI18n.get(state.profile.language)
    val isTinyOrLittle = state.effectiveAgeMode == AgeMode.TINY || state.effectiveAgeMode == AgeMode.LITTLE
    val isChild = state.effectiveAgeMode.isUnder13
    val today = state.effectiveEpochDay
    val weeklyDays = AuthorityService.weeklyDaysCompleted(state.streak, today)
    val dueReviews = state.reviewEntries.filter { it.nextReviewEpochDay <= today }
    val (areaA, areaB) = state.todaysAreas

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.background),
        contentPadding = PaddingValues(horizontal = tokens.screenMargin, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Duolingo-grade Gamified Top HUD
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
                        size = 48.dp,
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
                            text = if (isTinyOrLittle) "${state.streak.completedEpochDays.size} Stars" else "Lvl ${state.streak.engagementLevel} · ${state.streak.engagementTitle}",
                            style = MaterialTheme.typography.labelMedium,
                            color = palette.mutedText
                        )
                    }
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    if (!state.isOnline) {
                        KqTag(
                            text = "Offline",
                            containerColor = palette.amberSurface,
                            contentColor = palette.text
                        )
                    }
                    // 3D Streak / Stars Pill
                    Surface(
                        shape = RoundedCornerShape(999.dp),
                        color = KqNight,
                        border = BorderStroke(1.5.dp, KqViolet)
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 11.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = if (isTinyOrLittle) Icons.Default.Star else Icons.Default.LocalFireDepartment,
                                contentDescription = if (isTinyOrLittle) "Stars" else "Streak",
                                tint = KqLime,
                                modifier = Modifier.size(18.dp)
                            )
                            Spacer(Modifier.width(4.dp))
                            Text(
                                text = if (isTinyOrLittle) "${state.streak.completedEpochDays.size}" else "${state.streak.currentStreak}d",
                                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Black),
                                color = KqLime
                            )
                        }
                    }

                    // 3D Tries / Hearts Pill
                    Surface(
                        shape = RoundedCornerShape(999.dp),
                        color = palette.surface,
                        border = BorderStroke(1.5.dp, palette.border)
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 11.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = if (state.profile.isPremium) Icons.Default.Favorite else Icons.Default.Bolt,
                                contentDescription = "Tries left",
                                tint = KqViolet,
                                modifier = Modifier.size(18.dp)
                            )
                            Spacer(Modifier.width(3.dp))
                            Text(
                                text = "${state.triesRemaining}",
                                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Black),
                                color = palette.text
                            )
                        }
                    }
                }
            }
        }

        if (!state.isOnline) {
            item {
                KqCard(containerColor = palette.surfaceTint) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.CloudOff, contentDescription = null, tint = palette.linkAccent)
                        Spacer(Modifier.width(10.dp))
                        Text(
                            text = "Offline mode — ${state.offlineCachedItems.size} cached challenges ready. Your streak still counts!",
                            style = MaterialTheme.typography.bodyMedium,
                            color = palette.text
                        )
                    }
                }
            }
        }

        if (!isChild && state.flags.streakRepairEnabled && state.streak.missedDayForRepair != null) {
            item {
                KqCard(containerColor = palette.amberSurface, borderColor = KqAmber) {
                    Text("Welcome back. Your progress is still here.", style = MaterialTheme.typography.titleMedium, color = palette.text)
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = "Streak Repair active (within 48h): complete 2 sessions to restore your streak (${state.streak.repairSessionsCompleted}/2 done).",
                        style = MaterialTheme.typography.bodyMedium,
                        color = palette.text
                    )
                }
            }
        }

        if (!state.profile.starterCheckComplete) {
            item {
                KqCard(containerColor = palette.surfaceTint, borderColor = KqViolet, lipColor = KqViolet) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Quo(expression = QuoExpression.THINKING, size = 68.dp)
                        Spacer(Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(copy.starterProfileTitle, style = MaterialTheme.typography.titleMedium, color = palette.text)
                            Text("Discover strengths across all 10 areas in ~6 min.", style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                        }
                    }
                    Spacer(Modifier.height(10.dp))
                    KqButton(
                        text = "Take Starter Check",
                        variant = KqButtonVariant.SECONDARY,
                        onClick = { viewModel.startSession(SessionMode.STARTER) },
                        testTag = "home_starter_check_btn"
                    )
                }
            }
        }

        // 3D Illustrated Hero Banner Card (Today's Brain Challenge)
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
                                        listOf(
                                            KqNight.copy(alpha = 0.72f),
                                            KqNight.copy(alpha = 0.92f)
                                        )
                                    )
                                )
                        )
                        Column(modifier = Modifier.padding(tokens.cardPadding)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Column(modifier = Modifier.weight(1f)) {
                                    KqTag(
                                        text = "TODAY'S FOCUS",
                                        containerColor = KqLime,
                                        contentColor = KqNight
                                    )
                                    Spacer(Modifier.height(8.dp))
                                    Text(
                                        text = if (isTinyOrLittle) "Play & Discover!" else "Today's Brain Challenge",
                                        style = MaterialTheme.typography.headlineMedium,
                                        color = Color.White
                                    )
                                    Spacer(Modifier.height(4.dp))
                                    Text(
                                        text = "${areaA.shortTitle} + ${areaB.shortTitle} · ${SessionMode.DAILY.minutesLabel}",
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = Color.White.copy(alpha = 0.88f)
                                    )
                                }
                                Spacer(Modifier.width(8.dp))
                                Quo(expression = QuoExpression.WELCOME, size = 88.dp)
                            }
                            Spacer(Modifier.height(14.dp))
                            KqButton(
                                text = if (today in state.streak.completedEpochDays) "Play Another Session" else copy.startChallenge,
                                variant = KqButtonVariant.LIME_ON_DARK,
                                leadingIcon = Icons.Default.PlayArrow,
                                onClick = { viewModel.startSession(SessionMode.DAILY) },
                                testTag = "home_start_daily_btn"
                            )
                            if (!tokens.simpleLayout) {
                                Spacer(Modifier.height(10.dp))
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    KqButton(
                                        text = "Quick (5q)",
                                        variant = KqButtonVariant.SECONDARY,
                                        onClick = { viewModel.startSession(SessionMode.QUICK) },
                                        modifier = Modifier.weight(1f)
                                    )
                                    KqButton(
                                        text = "Deep (15q)",
                                        variant = KqButtonVariant.SECONDARY,
                                        onClick = { viewModel.startSession(SessionMode.DEEP) },
                                        modifier = Modifier.weight(1f)
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // Daily KnowIQ Puzzle + Week Ring Bento Row
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.fillMaxWidth()) {
                KqCard(
                    modifier = Modifier.weight(1f),
                    containerColor = palette.surface,
                    onClick = { viewModel.startSession(SessionMode.DAILY_PUZZLE) }
                ) {
                    KqTag(text = "DAILY PUZZLE", containerColor = KqLime, contentColor = KqNight)
                    Spacer(Modifier.height(8.dp))
                    Text("Daily KnowIQ Puzzle", style = MaterialTheme.typography.titleMedium, color = palette.text)
                    Spacer(Modifier.height(4.dp))
                    Text("1 shared puzzle today", style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                }

                KqCard(modifier = Modifier.weight(1f)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        KqRing(
                            progress = weeklyDays / 5f,
                            centerText = "$weeklyDays/5",
                            size = 56.dp,
                            strokeWidth = 6.dp,
                            ringColor = KqViolet,
                            trackColor = palette.surfaceTint
                        )
                        Spacer(Modifier.width(10.dp))
                        Column {
                            Text("Week Ring", style = MaterialTheme.typography.titleMedium, color = palette.text)
                            Text("5 days = badge", style = MaterialTheme.typography.labelMedium, color = palette.mutedText)
                            if (!isChild) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(Icons.Default.AcUnit, contentDescription = "Freezes", tint = palette.linkAccent, modifier = Modifier.size(14.dp))
                                    Spacer(Modifier.width(3.dp))
                                    Text("${state.streak.freezesHeld}/2 freezes", style = MaterialTheme.typography.labelMedium, color = palette.linkAccent)
                                }
                            }
                        }
                    }
                }
            }
        }

        // Winding 3D Stepping-Stone Brain Path (or Star Garden for Tiny/Little)
        item {
            KqCard {
                Text(
                    text = if (isTinyOrLittle) "Your 3D Star Garden" else "Today's Brain Path",
                    style = MaterialTheme.typography.titleLarge,
                    color = palette.text
                )
                Spacer(Modifier.height(4.dp))
                Text(
                    text = if (isTinyOrLittle) "Every game grows a bright star flower!" else "Follow the stepping stones—new lessons mixed with smart review.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = palette.mutedText
                )
                Spacer(Modifier.height(14.dp))

                if (isTinyOrLittle) {
                    val stars = state.streak.completedEpochDays.size.coerceAtLeast(1)
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceEvenly
                    ) {
                        repeat(4) { idx ->
                            val lit = idx < stars
                            KqPathNode3D(
                                icon = if (lit) Icons.Default.Star else Icons.Default.AutoAwesome,
                                contentDesc = "Star flower ${idx + 1}",
                                faceColor = if (lit) KqLime else palette.surfaceTint,
                                lipColor = if (lit) Color(0xFF93BA00) else palette.border,
                                iconTint = if (lit) KqNight else palette.mutedText,
                                isActivePulse = idx == stars - 1,
                                size = 62.dp,
                                onClick = { viewModel.startSession(SessionMode.QUICK) }
                            )
                        }
                    }
                } else {
                    val todayDone = today in state.streak.completedEpochDays
                    val nodes = listOf(
                        Triple("1. ${areaA.shortTitle} Challenge", todayDone, SessionMode.DAILY to Icons.Default.PlayArrow),
                        Triple("2. Spaced Review (${dueReviews.size} due)", false, SessionMode.QUICK to Icons.Default.Refresh),
                        Triple("3. Daily KnowIQ Puzzle", false, SessionMode.DAILY_PUZZLE to Icons.Default.Extension),
                        Triple("4. Monthly Unseen Check", false, SessionMode.MONTHLY_CHECK to Icons.Default.CalendarMonth)
                    )
                    Box(modifier = Modifier.fillMaxWidth()) {
                        // Dashed stepping-stone connector rail
                        Canvas(
                            modifier = Modifier
                                .matchParentSize()
                                .padding(vertical = 32.dp)
                        ) {
                            val cx = size.width * 0.25f
                            val stepY = size.height / 3f
                            val offsets = listOf(-36f, 36f, -36f, 10f)
                            for (i in 0 until 3) {
                                drawLine(
                                    color = palette.border,
                                    start = Offset(cx + offsets[i], i * stepY),
                                    end = Offset(cx + offsets[i + 1], (i + 1) * stepY),
                                    strokeWidth = 8f,
                                    cap = StrokeCap.Round,
                                    pathEffect = PathEffect.dashPathEffect(floatArrayOf(16f, 14f))
                                )
                            }
                        }

                        Column(
                            modifier = Modifier.fillMaxWidth(),
                            verticalArrangement = Arrangement.spacedBy(16.dp)
                        ) {
                            nodes.forEachIndexed { idx, (label, done, pair) ->
                                val (mode, icon) = pair
                                val xShift = when (idx) {
                                    0 -> (-18).dp
                                    1 -> 18.dp
                                    2 -> (-18).dp
                                    else -> 6.dp
                                }
                                val isCurrent = (idx == 0 && !todayDone) || (idx == 1 && todayDone)
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .offset(x = xShift),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Spacer(Modifier.width(24.dp))
                                    KqPathNode3D(
                                        icon = if (done) Icons.Default.Check else icon,
                                        contentDesc = label,
                                        faceColor = when {
                                            done -> KqLime
                                            isCurrent -> KqViolet
                                            else -> palette.surfaceTint
                                        },
                                        lipColor = when {
                                            done -> Color(0xFF93BA00)
                                            isCurrent -> KqVioletDeep
                                            else -> palette.border
                                        },
                                        iconTint = when {
                                            done -> KqNight
                                            isCurrent -> Color.White
                                            else -> palette.linkAccent
                                        },
                                        isActivePulse = isCurrent,
                                        size = 66.dp,
                                        onClick = { viewModel.startSession(mode) }
                                    )
                                    Spacer(Modifier.width(12.dp))
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = label,
                                            style = MaterialTheme.typography.titleMedium,
                                            color = palette.text
                                        )
                                        if (isCurrent) {
                                            Text(
                                                text = "Up next · Tap stone",
                                                style = MaterialTheme.typography.labelMedium,
                                                color = palette.linkAccent
                                            )
                                        }
                                    }
                                    if (isCurrent) {
                                        Quo(expression = QuoExpression.PROUD, size = 56.dp)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        if (dueReviews.isNotEmpty() || state.mistakes.isNotEmpty()) {
            item {
                KqCard(
                    containerColor = palette.surfaceTint,
                    onClick = onOpenPractice
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Quo(expression = QuoExpression.HINT, size = 56.dp)
                        Spacer(Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text("Recommended Revision", style = MaterialTheme.typography.titleMedium, color = palette.text)
                            Text(
                                text = "Why: ${dueReviews.size} concepts reached their spaced-review day and ${state.mistakes.size} items are in your Mistakes Notebook.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = palette.mutedText
                            )
                        }
                    }
                }
            }
        }

        if (!isTinyOrLittle) {
            item {
                val dailyMissions = AuthorityService.buildDailyMissions(
                    state = state.streak,
                    todayEpochDay = today,
                    areasPracticedToday = state.attempts.filter { it.epochDay == today }.map { it.areaId }.distinct().size,
                    mistakesReviewedToday = state.reviewEntries.count { it.lastReviewEpochDay == today }
                )
                val weeklyQuests = AuthorityService.buildWeeklyQuests(
                    sessionsThisWeek = weeklyDays,
                    distinctAreasCount = state.areaProgress.values.count { it.totalAttempts > 0 },
                    mistakesReviewedWeek = state.reviewEntries.size,
                    visualChallengesWeek = state.attempts.count { it.areaId == "visual_spatial" || it.areaId == "fluid" }
                )
                KqCard {
                    Text("Daily Missions", style = MaterialTheme.typography.titleMedium, color = palette.text)
                    Spacer(Modifier.height(10.dp))
                    dailyMissions.forEach { m ->
                        Column(modifier = Modifier.padding(vertical = 4.dp)) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text(m.title, style = MaterialTheme.typography.bodyMedium, color = palette.text)
                                Text("${m.current}/${m.target}", style = MaterialTheme.typography.labelMedium, color = palette.linkAccent)
                            }
                            Spacer(Modifier.height(4.dp))
                            KqProgressBar(
                                progress = m.current.toFloat() / m.target.toFloat(),
                                fillColor = if (m.completed) KqLime else KqViolet,
                                height = 10.dp
                            )
                        }
                    }
                    Spacer(Modifier.height(14.dp))
                    Text("Weekly Quests", style = MaterialTheme.typography.titleMedium, color = palette.text)
                    Spacer(Modifier.height(8.dp))
                    weeklyQuests.forEach { q ->
                        Column(modifier = Modifier.padding(vertical = 4.dp)) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text(q.title, style = MaterialTheme.typography.bodyMedium, color = palette.text)
                                Text("${q.current}/${q.target}", style = MaterialTheme.typography.labelMedium, color = palette.linkAccent)
                            }
                            Spacer(Modifier.height(4.dp))
                            KqProgressBar(
                                progress = q.current.toFloat() / q.target.toFloat(),
                                fillColor = if (q.completed) KqLime else KqViolet,
                                height = 10.dp
                            )
                        }
                    }
                }
            }
        }
    }
}
