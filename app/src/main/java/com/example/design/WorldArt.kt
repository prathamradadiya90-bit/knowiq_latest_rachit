package com.example.design

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountBalance
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Biotech
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.Book
import androidx.compose.material.icons.filled.Brightness2
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.Calculate
import androidx.compose.material.icons.filled.Code
import androidx.compose.material.icons.filled.DirectionsBoat
import androidx.compose.material.icons.filled.Eco
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Explore
import androidx.compose.material.icons.filled.Flag
import androidx.compose.material.icons.filled.FlightTakeoff
import androidx.compose.material.icons.filled.Forest
import androidx.compose.material.icons.filled.HistoryEdu
import androidx.compose.material.icons.filled.Hub
import androidx.compose.material.icons.filled.Lightbulb
import androidx.compose.material.icons.filled.LocalFlorist
import androidx.compose.material.icons.filled.Memory
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material.icons.filled.Palette
import androidx.compose.material.icons.filled.Pets
import androidx.compose.material.icons.filled.Public
import androidx.compose.material.icons.filled.RocketLaunch
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.Science
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.ShoppingBag
import androidx.compose.material.icons.filled.Spa
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.Storefront
import androidx.compose.material.icons.filled.WaterDrop
import androidx.compose.material.icons.filled.WbSunny
import androidx.compose.material.icons.filled.Workspaces
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import com.example.model.WorldSpec

/**
 * Distinct 3-layer Canvas parallax world scenery customized for each of the 10 Worlds (C01..C10).
 * Respects Comfort Reduce Motion tokens by freezing any scroll offset when requested.
 */
@Composable
fun WorldSceneryBackdrop(
    spec: WorldSpec,
    parallaxOffset: Float = 0f,
    modifier: Modifier = Modifier
) {
    val tokens = LocalKnowIqTokens.current
    val shift = if (tokens.reduceMotion) 0f else parallaxOffset
    val accent = spec.accentColor

    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height

        // Layer 1: Atmosphere / sky wash per world
        drawRect(
            brush = Brush.verticalGradient(
                listOf(KqNight, Color(0xFF28116B), accent.copy(alpha = 0.34f))
            )
        )

        // Layer 2: World-specific midground silhouettes
        when (spec.id) {
            "C01" -> { // Rolling garden hills & greenhouse arch
                val hill = Path().apply {
                    moveTo(0f, h * 0.72f)
                    quadraticTo(w * 0.25f, h * 0.45f, w * 0.55f, h * 0.66f)
                    quadraticTo(w * 0.80f, h * 0.82f, w, h * 0.55f)
                    lineTo(w, h); lineTo(0f, h); close()
                }
                drawPath(hill, color = accent.copy(alpha = 0.24f))
                drawCircle(KqLime.copy(alpha = 0.32f), radius = h * 0.14f, center = Offset(w * 0.86f, h * 0.25f))
            }
            "C02" -> { // Jungle canopy layered leaves
                val canopy = Path().apply {
                    moveTo(0f, h * 0.78f)
                    lineTo(w * 0.18f, h * 0.42f)
                    lineTo(w * 0.42f, h * 0.64f)
                    lineTo(w * 0.68f, h * 0.38f)
                    lineTo(w, h * 0.60f)
                    lineTo(w, h); lineTo(0f, h); close()
                }
                drawPath(canopy, color = accent.copy(alpha = 0.26f))
            }
            "C03" -> { // River arches & waves
                drawArc(accent.copy(alpha = 0.34f), 180f, 180f, false, Offset(w * 0.15f, h * 0.50f), Size(w * 0.32f, h * 0.45f), style = Stroke(8f))
                drawArc(accent.copy(alpha = 0.34f), 180f, 180f, false, Offset(w * 0.53f, h * 0.50f), Size(w * 0.32f, h * 0.45f), style = Stroke(8f))
            }
            "C04" -> { // School banners & stacked books
                drawRoundRect(accent.copy(alpha = 0.22f), Offset(w * 0.68f, h * 0.45f), Size(w * 0.24f, h * 0.4f), CornerRadius(12f, 12f))
                drawRoundRect(KqLime.copy(alpha = 0.24f), Offset(w * 0.62f, h * 0.62f), Size(w * 0.28f, h * 0.24f), CornerRadius(10f, 10f))
            }
            "C05" -> { // Bazaar domes & hanging lanterns
                drawArc(accent.copy(alpha = 0.26f), 180f, 180f, true, Offset(w * 0.55f, h * 0.44f), Size(w * 0.36f, h * 0.65f))
                drawCircle(KqLime.copy(alpha = 0.35f), radius = 14f, center = Offset(w * 0.22f, h * 0.24f))
                drawCircle(accent.copy(alpha = 0.45f), radius = 10f, center = Offset(w * 0.35f, h * 0.18f))
            }
            "C06" -> { // Global meridian arcs
                val r = h * 0.42f
                drawCircle(accent.copy(alpha = 0.24f), radius = r, center = Offset(w * 0.78f, h * 0.55f), style = Stroke(4f))
                drawOval(accent.copy(alpha = 0.24f), Offset(w * 0.78f - r * 0.5f, h * 0.55f - r), Size(r, r * 2f), style = Stroke(3f))
            }
            "C07" -> { // Museum pillars & clockwork gear
                for (i in 0..3) {
                    drawRect(accent.copy(alpha = 0.22f), Offset(w * (0.55f + i * 0.1f), h * 0.35f), Size(w * 0.045f, h * 0.65f))
                }
                drawCircle(KqLime.copy(alpha = 0.28f), radius = h * 0.22f, center = Offset(w * 0.25f, h * 0.62f), style = Stroke(6f))
            }
            "C08" -> { // Circuit PCB nodes
                drawLine(accent.copy(alpha = 0.35f), Offset(w * 0.1f, h * 0.75f), Offset(w * 0.45f, h * 0.45f), strokeWidth = 4f)
                drawLine(accent.copy(alpha = 0.35f), Offset(w * 0.45f, h * 0.45f), Offset(w * 0.85f, h * 0.45f), strokeWidth = 4f)
                drawCircle(KqLime.copy(alpha = 0.45f), radius = 8f, center = Offset(w * 0.45f, h * 0.45f))
                drawCircle(accent.copy(alpha = 0.45f), radius = 8f, center = Offset(w * 0.85f, h * 0.45f))
            }
            "C09" -> { // Campus spire & clocktower
                drawRect(accent.copy(alpha = 0.24f), Offset(w * 0.72f, h * 0.36f), Size(w * 0.16f, h * 0.64f))
                drawCircle(KqLime.copy(alpha = 0.36f), radius = h * 0.12f, center = Offset(w * 0.80f, h * 0.52f))
            }
            else -> { // C10 Cosmic ringed planet & stars
                drawCircle(accent.copy(alpha = 0.30f), radius = h * 0.24f, center = Offset(w * 0.78f, h * 0.50f))
                drawOval(KqLime.copy(alpha = 0.38f), Offset(w * 0.60f, h * 0.44f), Size(w * 0.36f, h * 0.16f), style = Stroke(4f))
            }
        }

        // Layer 3: Foreground sparkles shifted subtly by parallaxOffset
        repeat(6) { idx ->
            val ox = ((w * ((idx * 17 + spec.number * 11) % 88 + 6) / 100f) + shift * (idx % 3 + 1)) % w
            val oy = h * ((idx * 23 + spec.number * 7) % 68 + 12) / 100f
            drawCircle(
                color = if (idx % 2 == 0) KqLime.copy(alpha = 0.38f) else accent.copy(alpha = 0.48f),
                radius = 5f + (idx % 3) * 4f,
                center = Offset(ox.coerceIn(0f, w), oy)
            )
        }
    }
}

fun unitIconFor(chapterId: String, unitIndex: Int): ImageVector {
    val bank: List<ImageVector> = when (chapterId) {
        "C01" -> listOf(Icons.Default.Spa, Icons.Default.Eco, Icons.Default.LocalFlorist, Icons.Default.WbSunny, Icons.Default.WaterDrop, Icons.Default.AutoAwesome)
        "C02" -> listOf(Icons.Default.Forest, Icons.Default.Pets, Icons.Default.Explore, Icons.Default.WaterDrop, Icons.Default.Brightness2, Icons.Default.Star)
        "C03" -> listOf(Icons.Default.WaterDrop, Icons.Default.DirectionsBoat, Icons.Default.Build, Icons.Default.Explore, Icons.Default.Schedule, Icons.Default.Shield)
        "C04" -> listOf(Icons.Default.MenuBook, Icons.Default.Palette, Icons.Default.Science, Icons.Default.School, Icons.Default.EmojiEvents, Icons.Default.Book)
        "C05" -> listOf(Icons.Default.Storefront, Icons.Default.Calculate, Icons.Default.ShoppingBag, Icons.Default.Schedule, Icons.Default.AutoAwesome, Icons.Default.Star)
        "C06" -> listOf(Icons.Default.Public, Icons.Default.Flag, Icons.Default.Explore, Icons.Default.FlightTakeoff, Icons.Default.WbSunny, Icons.Default.Schedule)
        "C07" -> listOf(Icons.Default.HistoryEdu, Icons.Default.AccountBalance, Icons.Default.Lightbulb, Icons.Default.Build, Icons.Default.Explore, Icons.Default.Star)
        "C08" -> listOf(Icons.Default.Memory, Icons.Default.Code, Icons.Default.Bolt, Icons.Default.Hub, Icons.Default.Workspaces, Icons.Default.AutoAwesome)
        "C09" -> listOf(Icons.Default.School, Icons.Default.Biotech, Icons.Default.Book, Icons.Default.Lightbulb, Icons.Default.EmojiEvents, Icons.Default.Schedule)
        else -> listOf(Icons.Default.RocketLaunch, Icons.Default.Brightness2, Icons.Default.Public, Icons.Default.Star, Icons.Default.Explore, Icons.Default.AutoAwesome)
    }
    return bank[unitIndex % bank.size]
}

fun worldBadgeShape(worldNumber: Int): RoundedCornerShape = when (worldNumber % 3) {
    0 -> RoundedCornerShape(14.dp)
    1 -> RoundedCornerShape(topStart = 20.dp, bottomEnd = 20.dp, topEnd = 8.dp, bottomStart = 8.dp)
    else -> RoundedCornerShape(50)
}

/**
 * Brief immersive portal burst when entering a World, Unit, or Secret Island.
 */
@Composable
fun WorldPortalTransitionOverlay(
    spec: WorldSpec,
    subtitle: String = "Entering World...",
    onFinished: () -> Unit
) {
    val tokens = LocalKnowIqTokens.current
    val scale = androidx.compose.runtime.remember { androidx.compose.animation.core.Animatable(0.68f) }
    val alpha = androidx.compose.runtime.remember { androidx.compose.animation.core.Animatable(1f) }

    androidx.compose.runtime.LaunchedEffect(spec.id) {
        if (tokens.reduceMotion) {
            onFinished()
            return@LaunchedEffect
        }
        scale.animateTo(
            targetValue = 1.05f,
            animationSpec = androidx.compose.animation.core.tween(durationMillis = 360)
        )
        alpha.animateTo(
            targetValue = 0f,
            animationSpec = androidx.compose.animation.core.tween(durationMillis = 200)
        )
        onFinished()
    }

    androidx.compose.foundation.layout.Box(
        modifier = androidx.compose.ui.Modifier
            .fillMaxSize()
            .graphicsLayer { this.alpha = alpha.value }
            .background(KqNight.copy(alpha = 0.94f)),
        contentAlignment = androidx.compose.ui.Alignment.Center
    ) {
        WorldSceneryBackdrop(spec = spec, modifier = androidx.compose.ui.Modifier.fillMaxSize())
        androidx.compose.foundation.layout.Column(
            horizontalAlignment = androidx.compose.ui.Alignment.CenterHorizontally,
            modifier = androidx.compose.ui.Modifier.graphicsLayer {
                scaleX = scale.value
                scaleY = scale.value
            }
        ) {
            androidx.compose.material3.Surface(
                shape = androidx.compose.foundation.shape.CircleShape,
                color = KqNight,
                border = androidx.compose.foundation.BorderStroke(3.dp, spec.accentColor),
                modifier = androidx.compose.ui.Modifier.size(116.dp)
            ) {
                androidx.compose.foundation.layout.Box(contentAlignment = androidx.compose.ui.Alignment.Center) {
                    com.example.mascot.WorldGuideMascot(
                        chapterId = spec.id,
                        expression = com.example.mascot.GuideExpression.CHEER,
                        size = 92.dp
                    )
                }
            }
            androidx.compose.foundation.layout.Spacer(androidx.compose.ui.Modifier.height(14.dp))
            androidx.compose.material3.Text(
                text = spec.title,
                style = androidx.compose.material3.MaterialTheme.typography.headlineMedium,
                color = Color.White
            )
            androidx.compose.material3.Text(
                text = subtitle,
                style = androidx.compose.material3.MaterialTheme.typography.labelLarge,
                color = KqLime
            )
        }
    }
}

