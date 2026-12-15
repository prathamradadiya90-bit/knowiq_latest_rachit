package com.example.ui.screens

import android.content.Intent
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Timer
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.cloud.GoogleSignInCard
import com.example.design.KqButton
import com.example.design.KqButtonVariant
import com.example.design.KqCard
import com.example.design.KqChip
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
import com.example.model.ChallengeMode
import com.example.ui.state.KnowIqUiState
import com.example.ui.state.KnowIqViewModel
import java.util.Locale

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ChallengeArenaScreen(
    state: KnowIqUiState,
    viewModel: KnowIqViewModel,
    onBack: () -> Unit
) {
    val palette = LocalKnowIqPalette.current
    val tokens = LocalKnowIqTokens.current
    val context = LocalContext.current
    @Suppress("DEPRECATION")
    val clipboard = LocalClipboardManager.current

    var selectedMode by remember { mutableStateOf(ChallengeMode.MIXED) }
    var selectedWorldId by remember { mutableStateOf("ALL") }
    var questionCount by remember { mutableIntStateOf(5) }
    var timeLimitSec by remember { mutableIntStateOf(90) }
    var joinCodeText by remember { mutableStateOf("") }
    var copiedNotice by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.background)
    ) {
        KqTopBar(title = "Challenge Arena", onBack = onBack)

        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .testTag("challenge_arena_list"),
            contentPadding = PaddingValues(horizontal = tokens.screenMargin, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            // Hero strip
            item {
                KqCard(containerColor = KqNight, borderColor = KqLime) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(modifier = Modifier.weight(1f)) {
                            KqTag(text = "SHARE-CODE SPEED DUEL", containerColor = KqLime, contentColor = KqNight)
                            Spacer(Modifier.height(6.dp))
                            Text(
                                text = "Same Puzzles. Beat the Clock.",
                                style = MaterialTheme.typography.titleLarge,
                                color = Color.White
                            )
                            Spacer(Modifier.height(4.dp))
                            Text(
                                text = "Top score wins — ties go to who solves 1st!",
                                style = MaterialTheme.typography.bodyMedium,
                                color = Color.White.copy(alpha = 0.85f)
                            )
                        }
                        Spacer(Modifier.width(8.dp))
                        Quo(expression = QuoExpression.CELEBRATE, size = 72.dp)
                    }
                }
            }

            // Optional Google Sign-In card for live cloud multiplayer
            item {
                GoogleSignInCard(
                    signedInEmail = state.signedInEmail,
                    isBusy = state.isAuthBusy,
                    errorMessage = state.authErrorMessage,
                    onSignInClick = { viewModel.signInWithGoogle(context) },
                    onSignOutClick = { viewModel.signOutGoogle(context) },
                    title = if (state.signedInUid == null) "Sign in for Live Friend Rooms" else "Cloud Duels Ready"
                )
            }

            if (!state.challengeError.isNullOrBlank()) {
                item {
                    KqCard(containerColor = palette.amberSurface, borderColor = KqViolet) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                text = state.challengeError,
                                style = MaterialTheme.typography.bodyMedium,
                                color = palette.text,
                                modifier = Modifier.weight(1f)
                            )
                            IconButton(onClick = { viewModel.clearChallengeError() }) {
                                Icon(Icons.Default.Close, contentDescription = "Dismiss error", tint = palette.text)
                            }
                        }
                    }
                }
            }

            // Active Lobby Card if room created / joined
            val activeRoom = state.activeChallengeRoom
            if (activeRoom != null) {
                item {
                    KqCard(
                        containerColor = KqNight,
                        borderColor = KqLime,
                        modifier = Modifier.testTag("active_challenge_lobby_card")
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            KqTag(text = activeRoom.status, containerColor = KqLime, contentColor = KqNight)
                            TextButton(onClick = { viewModel.leaveChallengeRoom() }) {
                                Text("Reset", color = Color.White.copy(alpha = 0.8f))
                            }
                        }
                        Spacer(Modifier.height(6.dp))
                        Text("Share Code", style = MaterialTheme.typography.labelMedium, color = Color.White.copy(alpha = 0.8f))
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                text = activeRoom.roomCode,
                                style = MaterialTheme.typography.headlineLarge.copy(fontWeight = FontWeight.Black),
                                color = KqLime,
                                modifier = Modifier.testTag("active_challenge_code_text")
                            )
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                IconButton(
                                    onClick = {
                                        clipboard.setText(AnnotatedString(activeRoom.roomCode))
                                        copiedNotice = true
                                    },
                                    modifier = Modifier.testTag("copy_challenge_code_btn")
                                ) {
                                    Icon(Icons.Default.ContentCopy, contentDescription = "Copy Share Code", tint = KqLime)
                                }
                                IconButton(
                                    onClick = {
                                        val shareText = "Race me in KnowIQ! Code: ${activeRoom.roomCode} (${activeRoom.questionCount} puzzles, ${activeRoom.timeLimitSeconds}s)."
                                        val intent = Intent(Intent.ACTION_SEND).apply {
                                            type = "text/plain"
                                            putExtra(Intent.EXTRA_TEXT, shareText)
                                        }
                                        context.startActivity(Intent.createChooser(intent, "Share Duel Code"))
                                    },
                                    modifier = Modifier.testTag("share_challenge_code_btn")
                                ) {
                                    Icon(Icons.Default.Share, contentDescription = "Share Code", tint = KqLime)
                                }
                            }
                        }
                        if (copiedNotice) {
                            Text("Copied!", style = MaterialTheme.typography.labelMedium, color = KqLime)
                        }
                        Spacer(Modifier.height(8.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = Color.White.copy(alpha = 0.08f),
                                border = BorderStroke(1.dp, KqViolet),
                                modifier = Modifier.weight(1f)
                            ) {
                                Column(modifier = Modifier.padding(10.dp)) {
                                    Text("Host", style = MaterialTheme.typography.labelSmall, color = Color.White.copy(alpha = 0.7f))
                                    Text(activeRoom.hostName, style = MaterialTheme.typography.labelLarge, color = Color.White)
                                    if (activeRoom.hostFinished) {
                                        Text("${activeRoom.hostCorrect}/${activeRoom.questionCount} · ${String.format(Locale.US, "%.1fs", activeRoom.hostElapsedMs / 1000.0)}", style = MaterialTheme.typography.labelSmall, color = KqLime)
                                    }
                                }
                            }
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = Color.White.copy(alpha = 0.08f),
                                border = BorderStroke(1.dp, if (activeRoom.guestName != null) KqLime else Color.White.copy(alpha = 0.2f)),
                                modifier = Modifier.weight(1f)
                            ) {
                                Column(modifier = Modifier.padding(10.dp)) {
                                    Text("Challenger", style = MaterialTheme.typography.labelSmall, color = Color.White.copy(alpha = 0.7f))
                                    Text(
                                        text = activeRoom.guestName ?: if (activeRoom.hostUid == "offline_local") "Quo Pace Bot" else "Waiting...",
                                        style = MaterialTheme.typography.labelLarge,
                                        color = Color.White
                                    )
                                    if (activeRoom.guestFinished) {
                                        Text("${activeRoom.guestCorrect}/${activeRoom.questionCount} · ${String.format(Locale.US, "%.1fs", activeRoom.guestElapsedMs / 1000.0)}", style = MaterialTheme.typography.labelSmall, color = KqLime)
                                    }
                                }
                            }
                        }
                        Spacer(Modifier.height(12.dp))
                        KqButton(
                            text = "Start Race Now! (${activeRoom.questionCount} Q · ${activeRoom.timeLimitSeconds}s)",
                            variant = KqButtonVariant.LIME_ON_DARK,
                            leadingIcon = Icons.Default.PlayArrow,
                            onClick = { viewModel.startChallengeRace(activeRoom) },
                            testTag = "start_challenge_race_btn"
                        )
                    }
                }
            }

            // Host a New Challenge Card
            item {
                KqCard {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.Bolt, contentDescription = null, tint = KqViolet, modifier = Modifier.size(22.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Create Share Code", style = MaterialTheme.typography.titleMedium, color = palette.text)
                    }
                    Spacer(Modifier.height(10.dp))

                    Text("Mode", style = MaterialTheme.typography.labelLarge, color = palette.mutedText)
                    Spacer(Modifier.height(6.dp))
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        ChallengeMode.entries.forEach { mode ->
                            KqChip(
                                label = mode.label,
                                selected = selectedMode == mode,
                                onClick = { selectedMode = mode }
                            )
                        }
                    }

                    Spacer(Modifier.height(10.dp))
                    Text("World Topic", style = MaterialTheme.typography.labelLarge, color = palette.mutedText)
                    Spacer(Modifier.height(6.dp))
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        KqChip(
                            label = "All Worlds",
                            selected = selectedWorldId == "ALL",
                            onClick = { selectedWorldId = "ALL" }
                        )
                        BlueprintCatalog.chapters.take(5).forEach { ch ->
                            KqChip(
                                label = "W${ch.spec.number}: ${ch.spec.title.split(" ").first()}",
                                selected = selectedWorldId == ch.spec.id,
                                onClick = { selectedWorldId = ch.spec.id }
                            )
                        }
                    }

                    Spacer(Modifier.height(10.dp))
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("Puzzles", style = MaterialTheme.typography.labelLarge, color = palette.mutedText)
                            Spacer(Modifier.height(6.dp))
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                listOf(5, 7, 10).forEach { count ->
                                    KqChip(
                                        label = "$count",
                                        selected = questionCount == count,
                                        onClick = { questionCount = count }
                                    )
                                }
                            }
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text("Timer", style = MaterialTheme.typography.labelLarge, color = palette.mutedText)
                            Spacer(Modifier.height(6.dp))
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                listOf(60, 90, 120).forEach { sec ->
                                    KqChip(
                                        label = "${sec}s",
                                        selected = timeLimitSec == sec,
                                        onClick = { timeLimitSec = sec }
                                    )
                                }
                            }
                        }
                    }
                }
            }

            item {
                KqButton(
                    text = if (state.signedInUid != null) "Create Live Share Code" else "Create Practice Duel",
                    loading = state.challengeBusy,
                    leadingIcon = Icons.Default.Timer,
                    onClick = {
                        copiedNotice = false
                        viewModel.createShareChallenge(
                            mode = selectedMode,
                            worldId = selectedWorldId,
                            questionCount = questionCount,
                            timeLimitSeconds = timeLimitSec
                        )
                    },
                    testTag = "create_challenge_btn"
                )
            }

            // Join via Share Code Card
            item {
                KqCard(containerColor = palette.surfaceTint) {
                    Text("Join Friend's Code", style = MaterialTheme.typography.titleMedium, color = palette.text)
                    Spacer(Modifier.height(8.dp))
                    OutlinedTextField(
                        value = joinCodeText,
                        onValueChange = { joinCodeText = it.uppercase().take(12) },
                        label = { Text("Enter Code (e.g. IQ7K2M)") },
                        singleLine = true,
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("join_code_input")
                    )
                    Spacer(Modifier.height(10.dp))
                    KqButton(
                        text = "Join & Race",
                        variant = KqButtonVariant.SECONDARY,
                        loading = state.challengeBusy,
                        enabled = joinCodeText.trim().length >= 3,
                        onClick = { viewModel.joinShareChallenge(joinCodeText) },
                        testTag = "join_challenge_btn"
                    )
                }
            }

            // Recent Cloud Challenges
            if (state.myChallenges.isNotEmpty()) {
                item {
                    Text("Recent Duels", style = MaterialTheme.typography.titleMedium, color = palette.text)
                }
                items(state.myChallenges.take(8), key = { it.roomCode }) { room ->
                    KqCard {
                        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                            Icon(Icons.Default.EmojiEvents, contentDescription = null, tint = KqViolet)
                            Spacer(Modifier.width(10.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text("${room.roomCode} · ${room.title}", style = MaterialTheme.typography.titleSmall, color = palette.text)
                                val sub = if (room.status == "FINISHED" && !room.winnerName.isNullOrBlank()) {
                                    "Solved 1st / Won: ${room.winnerName}"
                                } else {
                                    "${room.questionCount} Q · ${room.timeLimitSeconds}s · ${room.status}"
                                }
                                Text(sub, style = MaterialTheme.typography.labelMedium, color = palette.mutedText)
                            }
                            if (room.status != "FINISHED") {
                                TextButton(onClick = { viewModel.startChallengeRace(room) }) {
                                    Text("Play", color = KqViolet)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
