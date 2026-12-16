package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.example.BuildConfig
import com.example.data.StringsI18n
import com.example.design.KqButton
import com.example.design.KqButtonVariant
import com.example.design.KqCard
import com.example.design.KqLime
import com.example.design.KqNight
import com.example.design.LocalKnowIqPalette
import com.example.engine.BlueprintCatalog
import com.example.mascot.Quo
import com.example.mascot.QuoExpression
import com.example.ui.state.KnowIqUiState
import com.example.ui.state.KnowIqViewModel

@Composable
fun KnowIqPaywallDialog(
    state: KnowIqUiState,
    viewModel: KnowIqViewModel
) {
    val palette = LocalKnowIqPalette.current
    AlertDialog(
        onDismissRequest = { viewModel.setShowPaywall(false) },
        title = { Text(if (BuildConfig.DEBUG) "KnowIQ Plus (Debug Preview)" else "KnowIQ Plus") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = "Always Free: All 10 Worlds (earned one by one), Daily Spark, Daily Puzzle, Explanations, Mistakes Notebook, Fun Facts, Streak & Freezes, Offline play.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = palette.text
                )
                KqCard(containerColor = palette.surfaceTint) {
                    Text("KnowIQ Plus adds:", style = MaterialTheme.typography.labelLarge, color = palette.linkAccent)
                    Text("• Larger 16-Bolt Energy tank & faster refills", style = MaterialTheme.typography.bodyMedium, color = palette.text)
                    Text("• Ad-free experience & deep cognitive stats", style = MaterialTheme.typography.bodyMedium, color = palette.text)
                    Text("• Extra family profiles & full archive exports", style = MaterialTheme.typography.bodyMedium, color = palette.text)
                    Text("• Sparks are never sold — cosmetic items stay earned", style = MaterialTheme.typography.bodyMedium, color = palette.text)
                }
                Text(
                    text = if (BuildConfig.DEBUG) {
                        "Debug build: toggle preview state below."
                    } else {
                        "KnowIQ is currently 100% free. Google Play subscriptions will be available in a future update."
                    },
                    style = MaterialTheme.typography.labelMedium,
                    color = palette.mutedText
                )
            }
        },
        confirmButton = {
            Column(modifier = Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                if (BuildConfig.DEBUG) {
                    KqButton(
                        text = if (state.profile.isPremium) "Switch Back to Free Plan" else "Try Plus Preview (Debug)",
                        onClick = { viewModel.toggleMockPremium(!state.profile.isPremium) }
                    )
                }
                KqButton(
                    text = "Continue free",
                    variant = if (BuildConfig.DEBUG) KqButtonVariant.SECONDARY else KqButtonVariant.PRIMARY,
                    onClick = { viewModel.setShowPaywall(false) }
                )
            }
        }
    )
}

@Composable
fun MockRewardedAdDialog(
    state: KnowIqUiState,
    viewModel: KnowIqViewModel
) {
    val copy = StringsI18n.get(state.profile.language)
    val palette = LocalKnowIqPalette.current

    AlertDialog(
        onDismissRequest = { viewModel.dismissRewardedAdPrompt() },
        title = { Text(if (BuildConfig.DEBUG) "Unlock 1 Extra Session" else "Daily Sessions Complete") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = if (BuildConfig.DEBUG) {
                        "Watch one short ad to unlock one extra session today (Adults 18+ only)."
                    } else {
                        "You've completed today's standard sessions. New sessions unlock tomorrow, and you can still practice in the Mistakes Notebook anytime."
                    },
                    style = MaterialTheme.typography.bodyLarge,
                    color = palette.text
                )
                if (state.rewardedAdError != null) {
                    Text(
                        text = state.rewardedAdError,
                        style = MaterialTheme.typography.bodyMedium,
                        color = palette.linkAccent
                    )
                }
                Spacer(Modifier.height(4.dp))
                Text(
                    text = "Note: Your streak is always kept safe with the free Daily Spark.",
                    style = MaterialTheme.typography.labelMedium,
                    color = palette.mutedText
                )
            }
        },
        confirmButton = {
            Column(modifier = Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                if (BuildConfig.DEBUG) {
                    KqButton(
                        text = "Watch Ad (+1 Session)",
                        onClick = { viewModel.watchMockRewardedAd(simulateFailure = false) }
                    )
                    KqButton(
                        text = "Simulate Ad Load Failure",
                        variant = KqButtonVariant.SECONDARY,
                        onClick = { viewModel.watchMockRewardedAd(simulateFailure = true) }
                    )
                }
                TextButton(
                    onClick = { viewModel.dismissRewardedAdPrompt() },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(if (BuildConfig.DEBUG) copy.declineAdLabel else "OK")
                }
            }
        }
    )
}

@Composable
fun EnergyRefillDialog(
    state: KnowIqUiState,
    viewModel: KnowIqViewModel
) {
    val palette = LocalKnowIqPalette.current
    val firstTaskId = BlueprintCatalog.chapters.first().units.first().coreTasks.first().id

    AlertDialog(
        onDismissRequest = { viewModel.dismissEnergyRefillDialog() },
        title = { Text("Energy Bolts Recharging") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = "1 bolt recharges automatically every 12 minutes, and scoring 2+ stars refunds a bolt!",
                    style = MaterialTheme.typography.bodyMedium,
                    color = palette.text
                )
                Text(
                    text = "Your streak is never blocked: the Daily Spark is always 100% free.",
                    style = MaterialTheme.typography.labelLarge,
                    color = palette.linkAccent
                )
            }
        },
        confirmButton = {
            Column(modifier = Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                KqButton(
                    text = "Play Daily Spark (Free)",
                    onClick = {
                        viewModel.dismissEnergyRefillDialog()
                        viewModel.startWorldTask(firstTaskId, isDailySpark = true)
                    }
                )
                if (BuildConfig.DEBUG && state.effectiveAgeMode.isAdult && state.isOnline) {
                    KqButton(
                        text = "Watch Ad for +3 Bolts (Debug)",
                        variant = KqButtonVariant.SECONDARY,
                        onClick = { viewModel.watchRewardedAdForBolts() }
                    )
                }
                TextButton(
                    onClick = { viewModel.dismissEnergyRefillDialog() },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Not now")
                }
            }
        }
    )
}

@Composable
fun GentleBreakDialog(
    state: KnowIqUiState,
    viewModel: KnowIqViewModel
) {
    val isChild = state.effectiveAgeMode.isUnder13
    AlertDialog(
        onDismissRequest = { viewModel.dismissBreakReminder() },
        title = { Text(if (isChild) "Great Adventure Today!" else "Quo is Taking a Stretch!") },
        text = {
            Surface(
                shape = RoundedCornerShape(18.dp),
                color = KqNight,
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.padding(14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Quo(expression = QuoExpression.REST, size = 76.dp)
                    Column {
                        Text(
                            text = if (isChild) "Great adventure today! See you tomorrow." else "Quo is taking a stretch! Come back anytime.",
                            style = MaterialTheme.typography.titleMedium,
                            color = KqLime
                        )
                        Spacer(Modifier.height(4.dp))
                        Text(
                            text = "Your progress, Sparks, and streak are safely saved.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = Color.White
                        )
                    }
                }
            }
        },
        confirmButton = {
            KqButton(
                text = "Rest for Now",
                onClick = { viewModel.dismissBreakReminder() }
            )
        }
    )
}
