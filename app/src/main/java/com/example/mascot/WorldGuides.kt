package com.example.mascot

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Celebration
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Lightbulb
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.example.design.KqAmber
import com.example.design.KqLime
import com.example.design.KqNight
import com.example.design.KqVioletDeep
import com.example.design.LocalKnowIqTokens
import com.example.engine.BlueprintCatalog

enum class GuideExpression(val label: String) {
    GREET("Greeting warmly"),
    CHEER("Cheering you on"),
    THINK("Thinking calmly"),
    CELEBRATE("Celebrating success")
}

/**
 * Custom 3D-shaded Compose vector artwork for all 10 original KnowIQ World Guides,
 * each supporting 4 distinct expressions (GREET, CHEER, THINK, CELEBRATE).
 */
@Composable
fun WorldGuideMascot(
    chapterId: String,
    expression: GuideExpression = GuideExpression.GREET,
    size: Dp = 84.dp,
    animate: Boolean = true,
    modifier: Modifier = Modifier
) {
    val tokens = LocalKnowIqTokens.current
    val spec = BlueprintCatalog.findChapter(chapterId)?.spec ?: BlueprintCatalog.worldSpecs.first()
    val accent = spec.accentColor
    val shouldAnimate = animate && !tokens.reduceMotion
    val infiniteTransition = rememberInfiniteTransition(label = "guide3dFloat")
    val floatY by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = if (shouldAnimate) -3.5f else 0f,
        animationSpec = infiniteRepeatable(animation = tween(1350), repeatMode = RepeatMode.Reverse),
        label = "guideY"
    )

    val corner = (size.value * 0.28f).dp
    val shape = RoundedCornerShape(corner)

    Box(
        modifier = modifier
            .size(size)
            .graphicsLayer { translationY = floatY }
            .semantics { contentDescription = "${spec.guideName} ${spec.guideSpecies} - ${expression.label}" },
        contentAlignment = Alignment.Center
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(top = 4.dp)
                .clip(shape)
                .background(KqVioletDeep)
        )
        Surface(
            modifier = Modifier
                .fillMaxSize()
                .padding(bottom = 4.dp)
                .shadow(5.dp, shape, ambientColor = accent, spotColor = KqNight),
            shape = shape,
            color = KqNight,
            border = BorderStroke(2.dp, accent)
        ) {
            Canvas(modifier = Modifier.fillMaxSize().padding(6.dp)) {
                // Soft 3D radial glow backdrop
                drawCircle(
                    brush = Brush.radialGradient(
                        listOf(accent.copy(alpha = 0.42f), KqNight)
                    ),
                    radius = this.size.minDimension * 0.56f,
                    center = center
                )
                drawGuideCharacter(chapterId, expression, accent)
            }
        }

        // Expression micro-badge
        if (size >= 48.dp) {
            val icon = when (expression) {
                GuideExpression.GREET -> Icons.Default.AutoAwesome
                GuideExpression.CHEER -> Icons.Default.Favorite
                GuideExpression.THINK -> Icons.Default.Lightbulb
                GuideExpression.CELEBRATE -> Icons.Default.Celebration
            }
            Surface(
                shape = CircleShape,
                color = KqLime,
                border = BorderStroke(1.5.dp, KqNight),
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .offset(x = 3.dp, y = (-3).dp)
                    .size((size.value * 0.30f).coerceIn(18f, 28f).dp)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(
                        imageVector = icon,
                        contentDescription = null,
                        tint = KqNight,
                        modifier = Modifier.size((size.value * 0.17f).coerceIn(10f, 16f).dp)
                    )
                }
            }
        }
    }
}

private fun DrawScope.drawGuideCharacter(
    chapterId: String,
    expression: GuideExpression,
    accent: Color
) {
    val w = size.width
    val h = size.height
    val cx = w * 0.5f
    val cy = h * 0.52f
    val r = minOf(w, h) * 0.33f

    when (chapterId) {
        "C01" -> { // Buzzo the Bee
            // Translucent wings
            val wingLift = if (expression == GuideExpression.CELEBRATE) -h * 0.06f else 0f
            drawOval(Color.White.copy(alpha = 0.72f), Offset(cx - r * 1.15f, cy - r * 0.9f + wingLift), Size(r * 0.95f, r * 0.65f))
            drawOval(Color.White.copy(alpha = 0.72f), Offset(cx + r * 0.20f, cy - r * 0.9f + wingLift), Size(r * 0.95f, r * 0.65f))
            // Antennae
            drawLine(Color(0xFFFFD43B), Offset(cx - r * 0.3f, cy - r * 0.8f), Offset(cx - r * 0.55f, cy - r * 1.25f), strokeWidth = w * 0.05f, cap = StrokeCap.Round)
            drawLine(Color(0xFFFFD43B), Offset(cx + r * 0.3f, cy - r * 0.8f), Offset(cx + r * 0.55f, cy - r * 1.25f), strokeWidth = w * 0.05f, cap = StrokeCap.Round)
            // 3D golden body
            drawCircle(
                brush = Brush.radialGradient(listOf(Color(0xFFFFF3BF), Color(0xFFF59F00)), center = Offset(cx - r * 0.25f, cy - r * 0.25f)),
                radius = r,
                center = Offset(cx, cy)
            )
            // Bee stripe
            drawRoundRect(KqNight, Offset(cx - r * 0.85f, cy + r * 0.22f), Size(r * 1.7f, r * 0.26f), CornerRadius(8f, 8f))
            drawFaceFeatures(cx, cy - r * 0.1f, r, expression, eyeColor = KqNight)
        }

        "C02" -> { // Juno the Parrot
            // Plumage crest
            drawCircle(Color(0xFFFF6B6B), radius = r * 0.32f, center = Offset(cx - r * 0.12f, cy - r * 0.98f))
            drawCircle(Color(0xFFFFD43B), radius = r * 0.24f, center = Offset(cx + r * 0.16f, cy - r * 0.95f))
            // 3D emerald head
            drawCircle(
                brush = Brush.radialGradient(listOf(Color(0xFF69DB7C), Color(0xFF099268)), center = Offset(cx - r * 0.2f, cy - r * 0.2f)),
                radius = r,
                center = Offset(cx, cy)
            )
            // Cream cheek patches
            drawCircle(Color.White.copy(alpha = 0.88f), radius = r * 0.34f, center = Offset(cx - r * 0.38f, cy - r * 0.05f))
            drawCircle(Color.White.copy(alpha = 0.88f), radius = r * 0.34f, center = Offset(cx + r * 0.38f, cy - r * 0.05f))
            drawFaceFeatures(cx, cy - r * 0.08f, r * 0.92f, expression, eyeColor = KqNight, skipMouth = true)
            // Curved 3D beak
            val beak = Path().apply {
                moveTo(cx - r * 0.22f, cy + r * 0.12f)
                lineTo(cx + r * 0.22f, cy + r * 0.12f)
                lineTo(cx, cy + r * 0.56f)
                close()
            }
            drawPath(beak, Color(0xFFFF922B))
        }

        "C03" -> { // Ripple the Otter
            // Ears
            drawCircle(Color(0xFF7950F2).copy(alpha = 0.2f), radius = r * 0.36f, center = Offset(cx - r * 0.72f, cy - r * 0.68f))
            drawCircle(Color(0xFF9C6644), radius = r * 0.32f, center = Offset(cx - r * 0.72f, cy - r * 0.68f))
            drawCircle(Color(0xFF9C6644), radius = r * 0.32f, center = Offset(cx + r * 0.72f, cy - r * 0.68f))
            // 3D otter head
            drawCircle(
                brush = Brush.radialGradient(listOf(Color(0xFFB08968), Color(0xFF6F4518)), center = Offset(cx - r * 0.25f, cy - r * 0.25f)),
                radius = r,
                center = Offset(cx, cy)
            )
            // Cream muzzle + whiskers
            drawOval(Color(0xFFFDE6D8), Offset(cx - r * 0.55f, cy + r * 0.02f), Size(r * 1.1f, r * 0.68f))
            drawCircle(Color(0xFF2F9BFF), radius = r * 0.16f, center = Offset(cx, cy + r * 0.14f))
            drawFaceFeatures(cx, cy - r * 0.15f, r, expression, eyeColor = KqNight)
        }

        "C04" -> { // Professor Pencil the Owl-Pen
            // Brass pencil nib hat / collar
            val cap = Path().apply {
                moveTo(cx - r * 0.65f, cy - r * 0.82f)
                lineTo(cx + r * 0.65f, cy - r * 0.82f)
                lineTo(cx, cy - r * 1.32f)
                close()
            }
            drawPath(cap, KqLime)
            // 3D owl head
            drawCircle(
                brush = Brush.radialGradient(listOf(Color(0xFFFFE066), Color(0xFFD97706)), center = Offset(cx - r * 0.2f, cy - r * 0.2f)),
                radius = r,
                center = Offset(cx, cy)
            )
            // Round glasses
            drawCircle(Color.White, radius = r * 0.32f, center = Offset(cx - r * 0.38f, cy - r * 0.08f))
            drawCircle(Color.White, radius = r * 0.32f, center = Offset(cx + r * 0.38f, cy - r * 0.08f))
            drawCircle(KqNight, radius = r * 0.32f, center = Offset(cx - r * 0.38f, cy - r * 0.08f), style = Stroke(w * 0.045f))
            drawCircle(KqNight, radius = r * 0.32f, center = Offset(cx + r * 0.38f, cy - r * 0.08f), style = Stroke(w * 0.045f))
            drawFaceFeatures(cx, cy - r * 0.08f, r * 0.95f, expression, eyeColor = KqNight)
        }

        "C05" -> { // Cleo the Crab
            val clawOffset = if (expression == GuideExpression.CELEBRATE || expression == GuideExpression.CHEER) -h * 0.08f else 0f
            drawCircle(Color(0xFFFF6B35), radius = r * 0.34f, center = Offset(cx - r * 0.92f, cy - r * 0.48f + clawOffset))
            drawCircle(Color(0xFFFF6B35), radius = r * 0.34f, center = Offset(cx + r * 0.92f, cy - r * 0.48f + clawOffset))
            drawOval(
                brush = Brush.radialGradient(listOf(Color(0xFFFFB56B), Color(0xFFE8590C)), center = Offset(cx - r * 0.25f, cy - r * 0.25f)),
                topLeft = Offset(cx - r * 1.05f, cy - r * 0.76f),
                size = Size(r * 2.1f, r * 1.62f)
            )
            drawFaceFeatures(cx, cy - r * 0.1f, r, expression, eyeColor = KqNight)
        }

        "C06" -> { // Globi the Sea Turtle
            // Flippers
            drawOval(Color(0xFF20C997), Offset(cx - r * 1.18f, cy - r * 0.22f), Size(r * 0.55f, r * 0.35f))
            drawOval(Color(0xFF20C997), Offset(cx + r * 0.63f, cy - r * 0.22f), Size(r * 0.55f, r * 0.35f))
            // Compass shell dome
            drawCircle(
                brush = Brush.radialGradient(listOf(Color(0xFF63E6BE), Color(0xFF0CA678)), center = Offset(cx - r * 0.2f, cy - r * 0.2f)),
                radius = r,
                center = Offset(cx, cy)
            )
            drawCircle(Color(0xFFE8643C), radius = r * 0.52f, center = Offset(cx, cy), style = Stroke(w * 0.04f))
            drawFaceFeatures(cx, cy - r * 0.06f, r, expression, eyeColor = KqNight)
        }

        "C07" -> { // Tick-Tock the Clockwork Owl
            drawCircle(
                brush = Brush.radialGradient(listOf(Color(0xFFF3D9B1), Color(0xFFAD6B2B)), center = Offset(cx - r * 0.2f, cy - r * 0.2f)),
                radius = r,
                center = Offset(cx, cy)
            )
            // Clock gear eye monocle
            drawCircle(KqAmber, radius = r * 0.38f, center = Offset(cx + r * 0.38f, cy - r * 0.08f), style = Stroke(w * 0.055f))
            drawCircle(Color.White, radius = r * 0.30f, center = Offset(cx - r * 0.38f, cy - r * 0.08f))
            drawCircle(Color.White, radius = r * 0.30f, center = Offset(cx + r * 0.38f, cy - r * 0.08f))
            drawFaceFeatures(cx, cy - r * 0.08f, r * 0.92f, expression, eyeColor = KqNight)
        }

        "C08" -> { // Bolt the Robot Dog
            // Antenna + cyber ears
            drawLine(Color(0xFF22D3EE), Offset(cx, cy - r * 0.85f), Offset(cx, cy - r * 1.25f), strokeWidth = w * 0.05f, cap = StrokeCap.Round)
            drawCircle(KqLime, radius = r * 0.16f, center = Offset(cx, cy - r * 1.26f))
            drawRoundRect(Color(0xFF0E7490), Offset(cx - r * 1.15f, cy - r * 0.45f), Size(r * 0.32f, r * 0.85f), CornerRadius(12f, 12f))
            drawRoundRect(Color(0xFF0E7490), Offset(cx + r * 0.83f, cy - r * 0.45f), Size(r * 0.32f, r * 0.85f), CornerRadius(12f, 12f))
            // 3D robot chassis head
            drawRoundRect(
                brush = Brush.verticalGradient(listOf(Color(0xFFA5F3FC), Color(0xFF0891B2))),
                topLeft = Offset(cx - r, cy - r * 0.85f),
                size = Size(r * 2f, r * 1.75f),
                cornerRadius = CornerRadius(r * 0.48f, r * 0.48f)
            )
            // Dark visor screen
            drawRoundRect(KqNight, Offset(cx - r * 0.76f, cy - r * 0.46f), Size(r * 1.52f, r * 0.72f), CornerRadius(r * 0.3f, r * 0.3f))
            drawFaceFeatures(cx, cy - r * 0.08f, r * 0.9f, expression, eyeColor = Color(0xFF22D3EE), mouthColor = KqLime)
        }

        "C09" -> { // Pip the Study Pigeon
            // Head + rosy crest
            drawCircle(
                brush = Brush.radialGradient(listOf(Color(0xFFFCC2D7), Color(0xFFC2255C)), center = Offset(cx - r * 0.2f, cy - r * 0.2f)),
                radius = r,
                center = Offset(cx, cy)
            )
            // Study satchel badge
            drawRoundRect(KqLime, Offset(cx - r * 0.55f, cy + r * 0.42f), Size(r * 1.1f, r * 0.46f), CornerRadius(10f, 10f))
            drawFaceFeatures(cx, cy - r * 0.1f, r, expression, eyeColor = KqNight)
        }

        else -> { // Nova the Star-Fox (C10)
            // Fox ears
            val leftEar = Path().apply {
                moveTo(cx - r * 0.85f, cy - r * 0.35f)
                lineTo(cx - r * 0.45f, cy - r * 1.25f)
                lineTo(cx - r * 0.10f, cy - r * 0.65f)
                close()
            }
            val rightEar = Path().apply {
                moveTo(cx + r * 0.85f, cy - r * 0.35f)
                lineTo(cx + r * 0.45f, cy - r * 1.25f)
                lineTo(cx + r * 0.10f, cy - r * 0.65f)
                close()
            }
            drawPath(leftEar, Color(0xFF9775FA))
            drawPath(rightEar, Color(0xFF9775FA))
            // 3D Star-Fox head + nebula rim
            drawCircle(
                brush = Brush.radialGradient(listOf(Color(0xFFD0BFFF), Color(0xFF5F3DC4)), center = Offset(cx - r * 0.2f, cy - r * 0.2f)),
                radius = r,
                center = Offset(cx, cy)
            )
            drawOval(Color.White.copy(alpha = 0.9f), Offset(cx - r * 0.62f, cy + r * 0.05f), Size(r * 1.24f, r * 0.65f))
            drawFaceFeatures(cx, cy - r * 0.12f, r, expression, eyeColor = KqNight)
            // Translucent helmet shine ring
            drawCircle(KqLime.copy(alpha = 0.65f), radius = r * 1.12f, center = Offset(cx, cy), style = Stroke(w * 0.04f))
        }
    }
}

private fun DrawScope.drawFaceFeatures(
    cx: Float,
    cy: Float,
    r: Float,
    expression: GuideExpression,
    eyeColor: Color,
    mouthColor: Color = KqNight,
    skipMouth: Boolean = false
) {
    val eyeX = r * 0.36f
    val eyeY = cy - r * 0.04f
    val eyeRad = r * 0.14f

    when (expression) {
        GuideExpression.CHEER, GuideExpression.CELEBRATE -> {
            // Happy curved arc eyes
            drawArc(eyeColor, 180f, 180f, false, Offset(cx - eyeX - eyeRad, eyeY - eyeRad), Size(eyeRad * 2, eyeRad * 2), style = Stroke(r * 0.10f, cap = StrokeCap.Round))
            drawArc(eyeColor, 180f, 180f, false, Offset(cx + eyeX - eyeRad, eyeY - eyeRad), Size(eyeRad * 2, eyeRad * 2), style = Stroke(r * 0.10f, cap = StrokeCap.Round))
        }
        GuideExpression.THINK -> {
            drawCircle(eyeColor, radius = eyeRad, center = Offset(cx - eyeX, eyeY))
            drawCircle(eyeColor, radius = eyeRad * 0.85f, center = Offset(cx + eyeX, eyeY - r * 0.04f))
            drawCircle(Color.White, radius = eyeRad * 0.35f, center = Offset(cx - eyeX - 2f, eyeY - 2f))
        }
        GuideExpression.GREET -> {
            drawCircle(eyeColor, radius = eyeRad, center = Offset(cx - eyeX, eyeY))
            drawCircle(eyeColor, radius = eyeRad, center = Offset(cx + eyeX, eyeY))
            drawCircle(Color.White, radius = eyeRad * 0.35f, center = Offset(cx - eyeX - 2f, eyeY - 2f))
            drawCircle(Color.White, radius = eyeRad * 0.35f, center = Offset(cx + eyeX - 2f, eyeY - 2f))
        }
    }

    if (!skipMouth) {
        val mY = cy + r * 0.25f
        when (expression) {
            GuideExpression.THINK -> {
                drawLine(mouthColor, Offset(cx - r * 0.16f, mY), Offset(cx + r * 0.16f, mY - r * 0.04f), strokeWidth = r * 0.09f, cap = StrokeCap.Round)
            }
            GuideExpression.CELEBRATE, GuideExpression.CHEER -> {
                drawArc(mouthColor, 10f, 160f, false, Offset(cx - r * 0.24f, mY - r * 0.16f), Size(r * 0.48f, r * 0.36f), style = Stroke(r * 0.10f, cap = StrokeCap.Round))
            }
            GuideExpression.GREET -> {
                drawArc(mouthColor, 20f, 140f, false, Offset(cx - r * 0.20f, mY - r * 0.12f), Size(r * 0.40f, r * 0.26f), style = Stroke(r * 0.09f, cap = StrokeCap.Round))
            }
        }
    }
}
