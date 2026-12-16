package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.DeleteForever
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.PauseCircle
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.Widgets
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.BuildConfig
import com.example.avatar.IdentityConfigurator
import com.example.avatar.UserIdentityAvatar
import com.example.design.KqButton
import com.example.design.KqButtonVariant
import com.example.design.KqCard
import com.example.design.KqChip
import com.example.design.KqLime
import com.example.design.KqNight
import com.example.design.KqRing
import com.example.design.KqTag
import com.example.design.KqToggleRow
import com.example.design.KqViolet
import com.example.design.LocalKnowIqPalette
import com.example.design.LocalKnowIqTokens
import com.example.engine.AuthorityService
import com.example.engine.ShareCardGenerator
import com.example.model.AppLanguage
import com.example.model.AppThemeMode
import com.example.model.ShareTemplate
import com.example.ui.state.KnowIqUiState
import com.example.ui.state.KnowIqViewModel

import androidx.compose.material.icons.filled.CollectionsBookmark
import com.example.cloud.GoogleSignInCard
import com.example.mascot.Quo
import com.example.mascot.QuoExpression
import com.example.model.OccupationRole

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MeScreen(
    state: KnowIqUiState,
    viewModel: KnowIqViewModel,
    onOpenCollections: () -> Unit = {},
    onOpenDevTools: () -> Unit,
    onAccountDeleted: () -> Unit
) {
    val palette = LocalKnowIqPalette.current
    val tokens = LocalKnowIqTokens.current
    val context = LocalContext.current
    val isChild = state.effectiveAgeMode.isUnder13

    var showAvatarEditor by remember { mutableStateOf(false) }
    var showParentGate by remember { mutableStateOf(false) }
    var parentUnlocked by remember { mutableStateOf(false) }
    var parentGateAnswer by remember { mutableStateOf("") }
    var parentHoldChecked by remember { mutableStateOf(false) }
    var showDeleteConfirm by remember { mutableStateOf(false) }
    var showWidgetPreviews by remember { mutableStateOf(false) }
    var showAccountDialog by remember { mutableStateOf(false) }
    var showPrivacyDialog by remember { mutableStateOf(false) }
    var versionTaps by remember { mutableIntStateOf(0) }
    var selectedShareTemplate by remember { mutableStateOf(ShareTemplate.STREAK_FLAME) }
    var feedbackText by remember { mutableStateOf("") }
    var exportMessage by remember { mutableStateOf<String?>(null) }

    if (showPrivacyDialog) {
        AlertDialog(
            onDismissRequest = { showPrivacyDialog = false },
            title = { Text("Privacy & Child Safety Policy") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = "Local-First by Default: Your profile, streaks, and puzzle history are stored locally on your device. You can delete everything anytime via Me → Delete Account & All Local Data.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = palette.text
                    )
                    Text(
                        text = "Optional Cloud Sync: If you sign in with Google, progress syncs to your private account document. Custom avatar photos stay strictly on your device.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = palette.text
                    )
                    Text(
                        text = "Under-13 Safe Explorer: Learners under 13 (or unknown age) have Friends, public sharing, leagues, and ads disabled, with adult settings protected by a Parent Gate.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = palette.text
                    )
                    Text(
                        text = "Educational Purpose: KnowIQ provides daily cognitive puzzles for personal practice and entertainment, not clinical or medical advice.",
                        style = MaterialTheme.typography.bodySmall,
                        color = palette.mutedText
                    )
                }
            },
            confirmButton = {
                KqButton(
                    text = "Close",
                    onClick = { showPrivacyDialog = false }
                )
            }
        )
    }

    if (showAvatarEditor) {
        AlertDialog(
            onDismissRequest = { showAvatarEditor = false },
            title = { Text("Customize Identity") },
            text = {
                Column(modifier = Modifier.fillMaxWidth()) {
                    IdentityConfigurator(
                        ageMode = state.profile.ageMode,
                        parentApprovedPhoto = state.profile.parentApprovedPhoto,
                        identityKind = state.profile.identityKind,
                        recipe = state.profile.avatarRecipe,
                        photoUri = state.profile.photoUri,
                        photoZoom = state.profile.photoZoom,
                        photoVisibility = state.profile.photoVisibility,
                        onUpdateIdentityKind = { kind -> viewModel.updateProfile { it.copy(identityKind = kind) } },
                        onUpdateRecipe = { r -> viewModel.updateProfile { it.copy(avatarRecipe = r) } },
                        onUpdatePhoto = { uri, zoom, vis ->
                            viewModel.updateProfile { it.copy(photoUri = uri, photoZoom = zoom, photoVisibility = vis) }
                        }
                    )
                }
            },
            confirmButton = {
                TextButton(onClick = { showAvatarEditor = false }) { Text("Done") }
            }
        )
    }

    if (showParentGate) {
        AlertDialog(
            onDismissRequest = { showParentGate = false },
            title = { Text("Parent Gate") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Adult check: What is 17 + 8?", style = MaterialTheme.typography.bodyLarge)
                    OutlinedTextField(
                        value = parentGateAnswer,
                        onValueChange = { parentGateAnswer = it },
                        label = { Text("Enter answer") },
                        singleLine = true,
                        modifier = Modifier.testTag("parent_math_input")
                    )
                    KqToggleRow(
                        title = "Confirm parent/guardian access",
                        checked = parentHoldChecked,
                        onCheckedChange = { parentHoldChecked = it },
                        modifier = Modifier.testTag("parent_confirm_toggle")
                    )
                }
            },
            confirmButton = {
                TextButton(
                    enabled = parentGateAnswer.trim() == "25" && parentHoldChecked,
                    onClick = {
                        showParentGate = false
                        parentUnlocked = true
                    },
                    modifier = Modifier.testTag("parent_unlock_confirm_btn")
                ) { Text("Unlock Parent Area") }
            },
            dismissButton = {
                TextButton(onClick = { showParentGate = false }) { Text("Cancel") }
            }
        )
    }

    if (showDeleteConfirm) {
        AlertDialog(
            onDismissRequest = { showDeleteConfirm = false },
            title = { Text("Delete all local data?") },
            text = {
                Text("This permanently removes your profile, avatar recipe, attempt history, mistakes notebook, and preferences from this device.")
            },
            confirmButton = {
                TextButton(onClick = {
                    showDeleteConfirm = false
                    viewModel.deleteAllUserData(onAccountDeleted)
                }) { Text("Delete Everything") }
            },
            dismissButton = {
                TextButton(onClick = { showDeleteConfirm = false }) { Text("Cancel") }
            }
        )
    }

    if (showAccountDialog) {
        AlertDialog(
            onDismissRequest = { showAccountDialog = false },
            title = { Text("Cloud Sync & Duels") },
            text = {
                GoogleSignInCard(
                    signedInEmail = state.signedInEmail,
                    isBusy = state.isAuthBusy,
                    errorMessage = state.authErrorMessage,
                    onSignInClick = { viewModel.signInWithGoogle(context) },
                    onSignOutClick = { viewModel.signOutGoogle(context) }
                )
            },
            confirmButton = {
                TextButton(onClick = { showAccountDialog = false }) { Text("Done") }
            }
        )
    }

    if (showWidgetPreviews) {
        AlertDialog(
            onDismissRequest = { showWidgetPreviews = false },
            title = { Text("Home-Screen Widget Previews") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Surface(shape = RoundedCornerShape(20.dp), color = KqNight, modifier = Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(14.dp)) {
                            Text("Small Widget (Not Done / Streak)", style = MaterialTheme.typography.labelMedium, color = KqLime)
                            Text("${state.streak.currentStreak}d Streak · 2 min ready", style = MaterialTheme.typography.titleMedium, color = Color.White)
                        }
                    }
                    Surface(shape = RoundedCornerShape(20.dp), color = palette.surfaceTint, modifier = Modifier.fillMaxWidth()) {
                        Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                            KqRing(
                                progress = AuthorityService.weeklyDaysCompleted(state.streak, state.effectiveEpochDay) / 5f,
                                centerText = "${AuthorityService.weeklyDaysCompleted(state.streak, state.effectiveEpochDay)}/5",
                                size = 50.dp,
                                strokeWidth = 5.dp,
                                ringColor = KqViolet
                            )
                            Spacer(Modifier.width(10.dp))
                            Column {
                                Text("Medium Widget (Week Ring + Task)", style = MaterialTheme.typography.labelMedium, color = palette.linkAccent)
                                Text("Today: ${state.todaysAreas.first.shortTitle}", style = MaterialTheme.typography.bodyMedium, color = palette.text)
                            }
                        }
                    }
                    Text(
                        text = "Android: Long-press Home Screen → Widgets → KnowIQ? → Add widget.\nApple iOS: Hold Home Screen → Tap '+' → Search KnowIQ? → Add Widget.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = palette.mutedText
                    )
                }
            },
            confirmButton = {
                TextButton(onClick = { showWidgetPreviews = false }) { Text("Close") }
            }
        )
    }

    val achievements = AuthorityService.buildAchievements(
        state = state.streak,
        totalCorrect = state.attempts.count { it.correct },
        repairedCount = state.streak.repairedEpochDays.size
    )

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.background)
            .testTag("me_screen_list"),
        contentPadding = PaddingValues(horizontal = tokens.screenMargin, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Profile Header
        item {
            KqCard {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    UserIdentityAvatar(
                        identityKind = state.profile.identityKind,
                        recipe = state.profile.avatarRecipe,
                        photoUri = state.profile.photoUri,
                        photoZoom = state.profile.photoZoom,
                        size = 72.dp,
                        isRoundedSquare = true
                    )
                    Spacer(Modifier.width(14.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(state.profile.nickname, style = MaterialTheme.typography.titleLarge, color = palette.text)
                        val roleLabel = if (state.profile.occupationRole == OccupationRole.OTHER && state.profile.occupationCustom.isNotBlank()) {
                            state.profile.occupationCustom
                        } else state.profile.occupationRole.shortLabel
                        Text(
                            text = "${state.profile.country} · $roleLabel · ${state.signedInEmail ?: if (state.profile.isGuest) "Guest" else "Saved"}",
                            style = MaterialTheme.typography.bodyMedium,
                            color = palette.mutedText
                        )
                        Text("XP ${state.streak.xp} · ${state.profile.dailyGoalMinutes}m goal · ${state.profile.challengeWins} Duel wins", style = MaterialTheme.typography.labelMedium, color = palette.linkAccent)
                    }
                }
                Spacer(Modifier.height(12.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    KqButton(
                        text = "Edit Avatar",
                        variant = KqButtonVariant.SECONDARY,
                        leadingIcon = Icons.Default.Edit,
                        onClick = { showAvatarEditor = true },
                        modifier = Modifier.weight(1f)
                    )
                    KqButton(
                        text = if (state.signedInEmail != null) "Synced" else "Google Sync",
                        variant = KqButtonVariant.SECONDARY,
                        onClick = { showAccountDialog = true },
                        modifier = Modifier.weight(1f)
                    )
                }
                Spacer(Modifier.height(8.dp))
                KqButton(
                    text = "Collections & Wardrobe (${state.gameProgress.sparks} Sparks)",
                    variant = KqButtonVariant.SECONDARY,
                    leadingIcon = Icons.Default.CollectionsBookmark,
                    onClick = onOpenCollections,
                    testTag = "me_collections_btn"
                )
            }
        }

        // Streak Calendar & Holiday Pause
        item {
            KqCard {
                Text("Streak Calendar & Pause", style = MaterialTheme.typography.titleMedium, color = palette.text)
                Spacer(Modifier.height(6.dp))
                val today = state.effectiveEpochDay
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    for (offset in -6L..0L) {
                        val d = today + offset
                        val done = d in state.streak.completedEpochDays
                        val frozen = d in state.streak.frozenEpochDays
                        val repaired = d in state.streak.repairedEpochDays
                        Surface(
                            shape = CircleShape,
                            color = when {
                                done -> KqLime
                                frozen || repaired -> palette.surfaceTint
                                else -> palette.background
                            },
                            border = BorderStroke(1.5.dp, if (done) KqNight else palette.border),
                            modifier = Modifier.size(36.dp)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Text(
                                    text = when {
                                        done -> "✓"
                                        frozen -> "❄"
                                        repaired -> "↺"
                                        else -> "·"
                                    },
                                    style = MaterialTheme.typography.labelLarge,
                                    color = if (done) KqNight else palette.mutedText
                                )
                            }
                        }
                    }
                }
                Spacer(Modifier.height(10.dp))
                KqButton(
                    text = if (state.streak.pauseUntilEpochDay != null && state.streak.pauseUntilEpochDay >= today) "Streak Paused (Holiday Mode)" else "Pause Streak for 7 Days",
                    variant = KqButtonVariant.SECONDARY,
                    leadingIcon = Icons.Default.PauseCircle,
                    onClick = { viewModel.pauseStreak(7L) }
                )
            }
        }

        // Achievements (4 groups)
        item {
            KqCard {
                Text("Achievements", style = MaterialTheme.typography.titleMedium, color = palette.text)
                Spacer(Modifier.height(8.dp))
                achievements.forEach { ach ->
                    Row(
                        modifier = Modifier.padding(vertical = 5.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = if (ach.unlocked) Icons.Default.CheckCircle else Icons.Default.Star,
                            contentDescription = null,
                            tint = if (ach.unlocked) KqViolet else palette.mutedText,
                            modifier = Modifier.size(20.dp)
                        )
                        Spacer(Modifier.width(10.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text("${ach.title} (${ach.group})", style = MaterialTheme.typography.labelLarge, color = palette.text)
                            Text(ach.description, style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                        }
                        if (ach.unlocked) KqTag(text = "Earned", containerColor = KqLime, contentColor = KqNight)
                    }
                }
            }
        }

        // 10 Share Card Templates (13+ ONLY)
        if (!isChild) {
            item {
                KqCard {
                    Text("Share Achievement Cards (10 Templates)", style = MaterialTheme.typography.titleMedium, color = palette.text)
                    Text("Privacy-safe PNG cards: no full name, age, answers, or IQ numbers.", style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                    Spacer(Modifier.height(8.dp))
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        ShareTemplate.entries.forEach { tmpl ->
                            KqChip(
                                label = tmpl.title,
                                selected = selectedShareTemplate == tmpl,
                                onClick = { selectedShareTemplate = tmpl }
                            )
                        }
                    }
                    Spacer(Modifier.height(10.dp))
                    KqButton(
                        text = "Generate & Share ${selectedShareTemplate.title}",
                        variant = KqButtonVariant.SECONDARY,
                        leadingIcon = Icons.Default.Share,
                        onClick = {
                            ShareCardGenerator.shareCard(
                                context = context,
                                template = selectedShareTemplate,
                                headlineStat = "${state.streak.currentStreak} Days",
                                detailLine = selectedShareTemplate.subtitle,
                                nickname = state.profile.nickname
                            )
                        }
                    )
                }
            }
        }

        // Parent Area (behind Parental Gate)
        item {
            KqCard(borderColor = KqViolet) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Default.Shield, contentDescription = null, tint = KqViolet)
                    Spacer(Modifier.width(8.dp))
                    Text("Parent Area", style = MaterialTheme.typography.titleMedium, color = palette.text)
                }
                Spacer(Modifier.height(6.dp))
                if (!parentUnlocked) {
                    Text("Protected by a parental gate for child profiles, play-time limits, consent, and data controls.", style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                    Spacer(Modifier.height(10.dp))
                    KqButton(
                        text = "Open Parent Area",
                        variant = KqButtonVariant.SECONDARY,
                        onClick = { showParentGate = true },
                        testTag = "open_parent_gate_btn"
                    )
                } else {
                    Text(
                        text = "Parent Dashboard · Consent: ${if (state.profile.parentConsentVerified) "Verified" else "Child-safe defaults active"}",
                        style = MaterialTheme.typography.bodyMedium,
                        color = palette.text,
                        modifier = Modifier.testTag("parent_area_unlocked")
                    )
                    val worldsExplored = state.gameProgress.taskRecords.keys.map { it.substringBefore("-") }.distinct().size
                    Text(
                        text = "Played today: ${state.gameProgress.kidsMinutesPlayedToday} min · Worlds explored: $worldsExplored / 10 · Tasks cleared: ${state.gameProgress.taskRecords.size}",
                        style = MaterialTheme.typography.labelLarge,
                        color = palette.linkAccent
                    )
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = "Daily play-time limit (Under-13): ${state.gameProgress.kidsDailyLimitMinutes} minutes",
                        style = MaterialTheme.typography.labelMedium,
                        color = palette.text
                    )
                    Slider(
                        value = state.gameProgress.kidsDailyLimitMinutes.toFloat(),
                        onValueChange = { v -> viewModel.updateKidsDailyLimit(v.toInt()) },
                        valueRange = 10f..45f
                    )
                    KqToggleRow(
                        title = "Allow under-13 profile photo upload",
                        subtitle = "Off by default; photo stays on this device only",
                        checked = state.profile.parentApprovedPhoto,
                        onCheckedChange = { v -> viewModel.updateProfile { it.copy(parentApprovedPhoto = v) } }
                    )
                    KqToggleRow(
                        title = "Parent-only daily reminders",
                        checked = state.profile.reminderEnabled,
                        onCheckedChange = { v -> viewModel.updateProfile { it.copy(reminderEnabled = v) } }
                    )
                    Spacer(Modifier.height(6.dp))
                    KqButton(
                        text = "Export Local Data Summary",
                        variant = KqButtonVariant.SECONDARY,
                        leadingIcon = Icons.Default.Download,
                        onClick = {
                            exportMessage = "Profile: ${state.profile.nickname} (${state.profile.country}), Attempts: ${state.attempts.size}, Reviews: ${state.reviewEntries.size}"
                        }
                    )
                    if (exportMessage != null) {
                        Spacer(Modifier.height(6.dp))
                        Text(exportMessage!!, style = MaterialTheme.typography.labelMedium, color = palette.linkAccent)
                    }
                }
            }
        }

        // Appearance, Language, Comfort, Notifications, Widgets, Subscription
        item {
            KqCard {
                Text("Theme & Language", style = MaterialTheme.typography.titleMedium, color = palette.text)
                Spacer(Modifier.height(8.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    AppThemeMode.entries.forEach { tm ->
                        KqChip(label = tm.label, selected = state.themeMode == tm, onClick = { viewModel.setThemeMode(tm) })
                    }
                }
                Spacer(Modifier.height(10.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    AppLanguage.entries.forEach { lang ->
                        KqChip(label = lang.nativeName, selected = state.profile.language == lang, onClick = { viewModel.updateProfile { it.copy(language = lang) } })
                    }
                }

                Spacer(Modifier.height(14.dp))
                Text("Accessibility & Comfort (Up to 200%)", style = MaterialTheme.typography.titleMedium, color = palette.text)
                Text("Text scale: ${(state.comfort.textScale * 100).toInt()}%", style = MaterialTheme.typography.labelMedium, color = palette.mutedText)
                Slider(
                    value = state.comfort.textScale,
                    onValueChange = { s -> viewModel.updateComfort { it.copy(textScale = s) } },
                    valueRange = 1.0f..2.0f
                )
                KqToggleRow(title = "Reduce Motion", checked = state.comfort.reduceMotion, onCheckedChange = { v -> viewModel.updateComfort { it.copy(reduceMotion = v) } })
                KqToggleRow(title = "Extra Time", checked = state.comfort.extraTime, onCheckedChange = { v -> viewModel.updateComfort { it.copy(extraTime = v) } })
                KqToggleRow(title = "High Contrast", checked = state.comfort.highContrast, onCheckedChange = { v -> viewModel.updateComfort { it.copy(highContrast = v) } })
                KqToggleRow(title = "Dyslexia-Friendly Font", checked = state.comfort.dyslexiaFriendlyFont, onCheckedChange = { v -> viewModel.updateComfort { it.copy(dyslexiaFriendlyFont = v) } })
                KqToggleRow(title = "Left-Hand Reach", checked = state.comfort.leftHandReach, onCheckedChange = { v -> viewModel.updateComfort { it.copy(leftHandReach = v) } })
                KqToggleRow(title = "Read Questions Aloud (TTS)", checked = state.comfort.ttsReadAloud, onCheckedChange = { v -> viewModel.updateComfort { it.copy(ttsReadAloud = v) } })
            }
        }

        item {
            KqCard {
                Text("Subscription, Widgets & Help", style = MaterialTheme.typography.titleMedium, color = palette.text)
                Spacer(Modifier.height(8.dp))
                KqButton(
                    text = if (state.profile.isPremium) "Manage KnowIQ Plus (Active)" else "View KnowIQ Plus",
                    variant = KqButtonVariant.SECONDARY,
                    onClick = { viewModel.setShowPaywall(true) }
                )
                Spacer(Modifier.height(8.dp))
                KqButton(
                    text = "Home-Screen Widget Previews",
                    variant = KqButtonVariant.SECONDARY,
                    leadingIcon = Icons.Default.Widgets,
                    onClick = { showWidgetPreviews = true }
                )
                Spacer(Modifier.height(8.dp))
                KqButton(
                    text = "Privacy & Child Safety Policy",
                    variant = KqButtonVariant.SECONDARY,
                    leadingIcon = Icons.Default.Shield,
                    onClick = { showPrivacyDialog = true }
                )
                Spacer(Modifier.height(10.dp))
                OutlinedTextField(
                    value = feedbackText,
                    onValueChange = { feedbackText = it },
                    label = { Text("Send product feedback (optional)") },
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(Modifier.height(8.dp))
                if (feedbackText.isNotBlank()) {
                    KqButton(
                        text = "Submit Feedback",
                        variant = KqButtonVariant.SECONDARY,
                        onClick = {
                            feedbackText = ""
                            viewModel.updateProfile { it } // keeps state clean
                        }
                    )
                    Spacer(Modifier.height(8.dp))
                }
                KqButton(
                    text = "Delete Account & All Local Data",
                    variant = KqButtonVariant.SECONDARY,
                    leadingIcon = Icons.Default.DeleteForever,
                    onClick = { showDeleteConfirm = true },
                    testTag = "delete_account_btn"
                )
            }
        }

        // Hidden Dev Menu Unlock (5 taps on version)
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 8.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(
                    text = if (BuildConfig.DEBUG) {
                        "KnowIQ v${BuildConfig.VERSION_NAME} · Tap 5× for Developer Lab"
                    } else {
                        "KnowIQ v${BuildConfig.VERSION_NAME}"
                    },
                    style = MaterialTheme.typography.labelMedium,
                    color = palette.mutedText,
                    modifier = Modifier
                        .then(
                            if (BuildConfig.DEBUG) {
                                Modifier.clickable {
                                    versionTaps++
                                    if (versionTaps >= 5) {
                                        viewModel.unlockDevTools()
                                    }
                                }
                            } else {
                                Modifier
                            }
                        )
                        .padding(8.dp)
                        .testTag("dev_unlock_version")
                )
                if (BuildConfig.DEBUG && state.devUnlocked) {
                    Spacer(Modifier.height(6.dp))
                    KqButton(
                        text = "Open Developer Lab & Tools",
                        variant = KqButtonVariant.SECONDARY,
                        leadingIcon = Icons.Default.Build,
                        onClick = onOpenDevTools,
                        testTag = "open_dev_tools_btn"
                    )
                }
            }
        }
    }
}
