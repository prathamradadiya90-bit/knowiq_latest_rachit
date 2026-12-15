package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Block
import androidx.compose.material.icons.filled.Flag
import androidx.compose.material.icons.filled.Group
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.example.avatar.UserIdentityAvatar
import com.example.design.KqCard
import com.example.design.KqEmptyState
import com.example.design.KqLime
import com.example.design.KqNight
import com.example.design.KqProgressBar
import com.example.design.KqTag
import com.example.design.KqToggleRow
import com.example.design.LocalKnowIqPalette
import com.example.design.LocalKnowIqTokens
import com.example.model.IdentityKind
import com.example.ui.state.KnowIqUiState
import com.example.ui.state.KnowIqViewModel

import androidx.compose.foundation.layout.padding
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import com.example.mascot.Quo
import com.example.mascot.QuoExpression

@Composable
fun FriendsScreen(
    state: KnowIqUiState,
    viewModel: KnowIqViewModel
) {
    val palette = LocalKnowIqPalette.current
    val tokens = LocalKnowIqTokens.current

    // Hard safety guard: Under-13 profiles can never view Friends under any route
    if (state.effectiveAgeMode.isUnder13) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(palette.background)
                .padding(tokens.screenMargin)
                .testTag("friends_child_blocked"),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            KqCard(containerColor = KqNight) {
                Column(
                    modifier = Modifier.fillMaxWidth().padding(8.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Quo(expression = QuoExpression.REST, size = 96.dp)
                    Text("Child-Safe Mode Active", style = MaterialTheme.typography.titleLarge, color = KqLime)
                    Text(
                        text = "Friends, sharing, leagues, and social rankings are turned off for under-13 profiles.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = Color.White.copy(alpha = 0.88f)
                    )
                }
            }
        }
        return
    }

    val visibleFriends = state.demoFriends.filter { it.id !in state.blockedFriendIds }
    val coopTotal = (visibleFriends.sumOf { it.weeklyGoalProgress } + state.streak.completedEpochDays.size.coerceAtMost(5))

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.background),
        contentPadding = PaddingValues(horizontal = tokens.screenMargin, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("Friends", style = MaterialTheme.typography.headlineMedium, color = palette.text)
                KqTag(text = "Demo Data", containerColor = KqNight, contentColor = KqLime)
            }
            Spacer(Modifier.height(4.dp))
            Text(
                text = "Invite-only practice circle. No open chat and no public IQ ranking.",
                style = MaterialTheme.typography.bodyMedium,
                color = palette.mutedText
            )
        }

        item {
            KqCard(containerColor = palette.surfaceTint) {
                Text("Your Invite Code: ${state.profile.inviteCode}", style = MaterialTheme.typography.titleMedium, color = palette.text)
                Spacer(Modifier.height(4.dp))
                Text("Share with people you trust to build a shared weekly goal.", style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                Spacer(Modifier.height(10.dp))
                Text("Co-op Weekly Goal: $coopTotal / 20 sessions", style = MaterialTheme.typography.labelLarge, color = palette.linkAccent)
                Spacer(Modifier.height(6.dp))
                KqProgressBar(progress = (coopTotal / 20f).coerceIn(0f, 1f), fillColor = KqLime)
            }
        }

        // Social pressure / Optional 18+ Weekly League
        item {
            KqCard {
                KqToggleRow(
                    title = "Reduce social pressure",
                    subtitle = "Hide comparison numbers and keep goals purely personal",
                    checked = state.profile.reduceSocialPressure,
                    onCheckedChange = { v -> viewModel.updateProfile { it.copy(reduceSocialPressure = v) } }
                )
                if (state.effectiveAgeMode.isAdult) {
                    KqToggleRow(
                        title = "Optional Weekly League (18+)",
                        subtitle = "Friendly effort-based weekly table (with off switch)",
                        checked = state.profile.leaguesEnabled,
                        onCheckedChange = { v -> viewModel.updateProfile { it.copy(leaguesEnabled = v) } }
                    )
                }
            }
        }

        items(visibleFriends, key = { it.id }) { friend ->
            KqCard {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    UserIdentityAvatar(
                        identityKind = IdentityKind.AVATAR,
                        recipe = friend.avatar,
                        photoUri = null,
                        size = 48.dp
                    )
                    Spacer(Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text(friend.nickname, style = MaterialTheme.typography.titleMedium, color = palette.text)
                            KqTag(text = "Demo")
                        }
                        if (!state.profile.reduceSocialPressure) {
                            Text(
                                text = "Shared streak: ${friend.streak}d · Weekly: ${friend.weeklyGoalProgress}/5",
                                style = MaterialTheme.typography.bodyMedium,
                                color = palette.mutedText
                            )
                        }
                    }
                    IconButton(onClick = { viewModel.blockFriend(friend.id) }) {
                        Icon(Icons.Default.Block, contentDescription = "Block ${friend.nickname}", tint = palette.mutedText)
                    }
                    IconButton(onClick = { viewModel.blockFriend(friend.id) }) {
                        Icon(Icons.Default.Flag, contentDescription = "Report ${friend.nickname}", tint = palette.mutedText)
                    }
                }
            }
        }

        if (state.effectiveAgeMode.isAdult && state.profile.leaguesEnabled && !state.profile.reduceSocialPressure) {
            item {
                KqCard(containerColor = KqNight) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.Group, contentDescription = null, tint = KqLime)
                        Spacer(Modifier.width(8.dp))
                        Text("Adult Friendly League (Consistency XP)", style = MaterialTheme.typography.titleMedium, color = KqLime)
                    }
                    Spacer(Modifier.height(8.dp))
                    Text("1. Mira (Demo) — 210 XP", style = MaterialTheme.typography.bodyMedium, color = androidx.compose.ui.graphics.Color.White)
                    Text("2. ${state.profile.nickname} (You) — ${state.streak.xp} XP", style = MaterialTheme.typography.bodyMedium, color = KqLime)
                    Text("3. Aanya (Demo) — 145 XP", style = MaterialTheme.typography.bodyMedium, color = androidx.compose.ui.graphics.Color.White)
                }
            }
        }
    }
}
