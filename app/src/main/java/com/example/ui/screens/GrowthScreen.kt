package com.example.ui.screens

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.dp
import com.example.data.StringsI18n
import com.example.design.KqButton
import com.example.design.KqButtonVariant
import com.example.design.KqCard
import com.example.design.KqDisclaimerBanner
import com.example.design.KqLime
import com.example.design.KqNight
import com.example.design.KqOrchid
import com.example.design.KqTag
import com.example.design.KqViolet
import com.example.design.LocalKnowIqPalette
import com.example.design.LocalKnowIqTokens
import com.example.model.CognitiveArea
import com.example.model.SessionMode
import com.example.ui.state.KnowIqUiState
import com.example.ui.state.KnowIqViewModel
import kotlin.math.cos
import kotlin.math.sin

import android.graphics.Paint
import androidx.compose.foundation.layout.width
import androidx.compose.ui.graphics.nativeCanvas
import com.example.mascot.Quo
import com.example.mascot.QuoExpression

@Composable
fun GrowthScreen(
    state: KnowIqUiState,
    viewModel: KnowIqViewModel
) {
    val palette = LocalKnowIqPalette.current
    val tokens = LocalKnowIqTokens.current
    val copy = StringsI18n.get(state.profile.language)

    val areas = CognitiveArea.entries
    val normalizedLevels = areas.map { area ->
        val r = state.areaProgress[area]?.rating ?: 800.0
        ((r - 700.0) / 600.0).toFloat().coerceIn(0.15f, 1.0f)
    }

    val bestGainArea = state.areaProgress.values.maxByOrNull {
        (it.historyRatings.lastOrNull() ?: 800.0) - (it.historyRatings.firstOrNull() ?: 800.0)
    }
    val needsPracticeCount = state.reviewEntries.count { it.needsPracticeLabel }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.background),
        contentPadding = PaddingValues(horizontal = tokens.screenMargin, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Text(copy.growthLabel, style = MaterialTheme.typography.headlineMedium, color = palette.text)
            Spacer(Modifier.height(4.dp))
            Text(
                text = "Skill growth on KnowIQ tasks — practice raises task mastery without changing general intelligence.",
                style = MaterialTheme.typography.bodyMedium,
                color = palette.mutedText
            )
            Spacer(Modifier.height(8.dp))
            KqDisclaimerBanner(text = copy.disclaimer)
        }

        // 10-Area Radar Skill Map with labeled vertices
        item {
            KqCard {
                Text("10-Area Skill Map", style = MaterialTheme.typography.titleLarge, color = palette.text)
                Spacer(Modifier.height(8.dp))
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(280.dp),
                    contentAlignment = Alignment.Center
                ) {
                    val labelArgb = android.graphics.Color.argb(
                        (palette.text.alpha * 255).toInt(),
                        (palette.text.red * 255).toInt(),
                        (palette.text.green * 255).toInt(),
                        (palette.text.blue * 255).toInt()
                    )
                    Canvas(modifier = Modifier.size(270.dp)) {
                        val cx = size.width / 2f
                        val cy = size.height / 2f
                        val maxR = size.minDimension * 0.34f
                        val labelR = size.minDimension * 0.45f
                        val count = areas.size

                        // Concentric rings
                        for (ring in 1..4) {
                            val rr = maxR * (ring / 4f)
                            val ringPath = Path()
                            for (i in 0 until count) {
                                val angle = Math.toRadians((i * 360.0 / count) - 90.0)
                                val px = cx + (rr * cos(angle)).toFloat()
                                val py = cy + (rr * sin(angle)).toFloat()
                                if (i == 0) ringPath.moveTo(px, py) else ringPath.lineTo(px, py)
                            }
                            ringPath.close()
                            drawPath(ringPath, color = palette.border, style = Stroke(width = 2f))
                        }

                        // Spokes + Vertex Short Labels
                        val textPaint = Paint().apply {
                            color = labelArgb
                            textSize = 26f
                            textAlign = Paint.Align.CENTER
                            isAntiAlias = true
                            isFakeBoldText = true
                        }
                        for (i in 0 until count) {
                            val angle = Math.toRadians((i * 360.0 / count) - 90.0)
                            drawLine(
                                color = palette.border,
                                start = Offset(cx, cy),
                                end = Offset(cx + (maxR * cos(angle)).toFloat(), cy + (maxR * sin(angle)).toFloat()),
                                strokeWidth = 1.5f
                            )
                            val lx = cx + (labelR * cos(angle)).toFloat()
                            val ly = cy + (labelR * sin(angle)).toFloat() + 8f
                            drawContext.canvas.nativeCanvas.drawText(areas[i].shortTitle, lx, ly, textPaint)
                        }

                        // Data polygon
                        val dataPath = Path()
                        normalizedLevels.forEachIndexed { i, v ->
                            val angle = Math.toRadians((i * 360.0 / count) - 90.0)
                            val rr = maxR * v
                            val px = cx + (rr * cos(angle)).toFloat()
                            val py = cy + (rr * sin(angle)).toFloat()
                            if (i == 0) dataPath.moveTo(px, py) else dataPath.lineTo(px, py)
                        }
                        dataPath.close()
                        drawPath(dataPath, color = KqViolet.copy(alpha = 0.28f))
                        drawPath(dataPath, color = KqViolet, style = Stroke(width = 5f, cap = StrokeCap.Round))
                    }
                }
                Spacer(Modifier.height(6.dp))
                // Legend chips for 10 areas
                areas.chunked(2).forEach { pair ->
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        pair.forEach { a ->
                            val prog = state.areaProgress[a]
                            Text(
                                text = "• ${a.shortTitle}: Lvl ${prog?.level ?: 1} (${prog?.statusLabel ?: "Needs practice"})",
                                style = MaterialTheme.typography.labelMedium,
                                color = palette.text,
                                modifier = Modifier.weight(1f).padding(vertical = 2.dp)
                            )
                        }
                    }
                }
            }
        }

        // Per-area trend with uncertainty band
        item {
            val focusArea = bestGainArea ?: state.areaProgress.values.first()
            val hist = focusArea.historyRatings
            KqCard {
                Text("Trend with Uncertainty Band (${focusArea.area.shortTitle})", style = MaterialTheme.typography.titleMedium, color = palette.text)
                Text("Shaded band reflects estimate uncertainty—ratings aren't exact.", style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                Spacer(Modifier.height(10.dp))
                Canvas(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(110.dp)
                ) {
                    val pts = if (hist.size >= 2) hist else listOf(1000.0, 1010.0, 1005.0)
                    val minV = (pts.minOrNull() ?: 900.0) - 80.0
                    val maxV = (pts.maxOrNull() ?: 1100.0) + 80.0
                    val span = (maxV - minV).coerceAtLeast(100.0)

                    val linePath = Path()
                    val bandUpper = mutableListOf<Offset>()
                    val bandLower = mutableListOf<Offset>()

                    pts.forEachIndexed { i, v ->
                        val x = if (pts.size == 1) size.width / 2f else (i.toFloat() / (pts.size - 1)) * size.width
                        val y = size.height - (((v - minV) / span).toFloat() * size.height)
                        if (i == 0) linePath.moveTo(x, y) else linePath.lineTo(x, y)
                        bandUpper.add(Offset(x, (y - 16f).coerceAtLeast(0f)))
                        bandLower.add(Offset(x, (y + 16f).coerceAtMost(size.height)))
                    }

                    val bandPath = Path().apply {
                        bandUpper.forEachIndexed { idx, o -> if (idx == 0) moveTo(o.x, o.y) else lineTo(o.x, o.y) }
                        bandLower.reversed().forEach { o -> lineTo(o.x, o.y) }
                        close()
                    }
                    drawPath(bandPath, color = KqOrchid.copy(alpha = 0.22f))
                    drawPath(linePath, color = KqViolet, style = Stroke(width = 5f, cap = StrokeCap.Round))
                }
            }
        }

        // Weekly summary + Monthly Check + Mistakes insight
        item {
            KqCard {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Quo(expression = QuoExpression.PROUD, size = 64.dp)
                    Spacer(Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Weekly Summary", style = MaterialTheme.typography.titleMedium, color = palette.text)
                        Spacer(Modifier.height(4.dp))
                        Text(
                            text = "One thing you improved: ${bestGainArea?.area?.title ?: "Fluid Reasoning"} consistency across recent items.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = palette.text
                        )
                    }
                }
                Spacer(Modifier.height(8.dp))
                Text(
                    text = "Mistakes insight: $needsPracticeCount concepts currently marked 'Needs practice' (≥2 misses within 14 days).",
                    style = MaterialTheme.typography.bodyMedium,
                    color = palette.mutedText
                )
                Spacer(Modifier.height(12.dp))
                KqButton(
                    text = "Run Monthly Unseen-Item Check",
                    variant = KqButtonVariant.SECONDARY,
                    onClick = { viewModel.startSession(SessionMode.MONTHLY_CHECK) }
                )
            }
        }

        // Premium Deep Cognitive Stats
        item {
            val memoryAvg = listOf(CognitiveArea.WORKING_MEMORY, CognitiveArea.SHORT_TERM, CognitiveArea.LONG_TERM)
                .map { state.areaProgress[it]?.level ?: 2 }.average()
            val logicAvg = listOf(CognitiveArea.FLUID, CognitiveArea.LOGIC, CognitiveArea.QUANTITATIVE)
                .map { state.areaProgress[it]?.level ?: 2 }.average()

            KqCard(containerColor = if (state.profile.isPremium) palette.surface else palette.surfaceTint) {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text("Deep Cognitive Stats", style = MaterialTheme.typography.titleMedium, color = palette.text)
                    KqTag(
                        text = if (state.profile.isPremium) "Plus Active" else "Plus",
                        containerColor = if (state.profile.isPremium) KqLime else KqNight,
                        contentColor = if (state.profile.isPremium) KqNight else Color.White
                    )
                }
                Spacer(Modifier.height(6.dp))
                if (state.profile.isPremium) {
                    Text("Memory vs Logic breakdown (same honest task data, deeper detail):", style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                    Spacer(Modifier.height(6.dp))
                    Text("• Memory cluster avg: Level ${String.format("%.1f", memoryAvg)} / 5", style = MaterialTheme.typography.bodyLarge, color = palette.text)
                    Text("• Logic cluster avg: Level ${String.format("%.1f", logicAvg)} / 5", style = MaterialTheme.typography.bodyLarge, color = palette.text)
                } else {
                    Text("See Memory vs Logic cluster breakdowns and multi-month comparisons.", style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                    Spacer(Modifier.height(10.dp))
                    KqButton(
                        text = "Explore KnowIQ Plus",
                        variant = KqButtonVariant.SECONDARY,
                        leadingIcon = Icons.Default.Lock,
                        onClick = { viewModel.setShowPaywall(true) }
                    )
                }
            }
        }
    }
}
