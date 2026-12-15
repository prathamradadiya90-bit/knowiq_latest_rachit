package com.example.mascot

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Lightbulb
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.design.KqLime
import com.example.design.KqNight
import com.example.design.KqOrchid
import com.example.design.KqViolet
import com.example.design.KqVioletDeep
import com.example.design.LocalKnowIqPalette
import com.example.design.LocalKnowIqTokens

enum class QuoExpression(val description: String) {
    WELCOME("Quo waving hello"),
    THINKING("Quo thinking with glasses and book"),
    CORRECT("Quo celebrating a right answer"),
    CELEBRATE("Quo cheering with lime stars"),
    ENCOURAGE("Quo smiling warmly with a glowing idea spark"),
    HINT("Quo holding a helpful lime lightbulb"),
    REST("Quo resting peacefully on a star pillow"),
    PROUD("Quo proudly holding a book")
}

/**
 * 3D-rendered Quo brain mascot matching the uploaded 3D character style,
 * displayed in a glossy 3D squircle medallion with floating expression badge
 * and smooth breathing/tilt motion. Never sad, angry, or disappointed.
 */
@Composable
fun Quo(
    expression: QuoExpression = QuoExpression.WELCOME,
    size: Dp = 96.dp,
    animate: Boolean = true,
    modifier: Modifier = Modifier
) {
    val tokens = LocalKnowIqTokens.current
    val shouldAnimate = animate && !tokens.reduceMotion
    val infiniteTransition = rememberInfiniteTransition(label = "quo3dIdle")

    val floatY by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = if (shouldAnimate) -4f else 0f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 1400),
            repeatMode = RepeatMode.Reverse
        ),
        label = "quoFloat"
    )

    val drawableId = when (expression) {
        QuoExpression.WELCOME -> R.drawable.img_quo_welcome
        QuoExpression.THINKING, QuoExpression.PROUD -> R.drawable.knowiq_logo
        QuoExpression.CORRECT, QuoExpression.CELEBRATE -> R.drawable.img_quo_celebrate
        QuoExpression.ENCOURAGE, QuoExpression.HINT -> R.drawable.img_quo_encourage
        QuoExpression.REST -> R.drawable.img_quo_rest
    }

    val badgeIcon = when (expression) {
        QuoExpression.CORRECT -> Icons.Default.Check
        QuoExpression.CELEBRATE, QuoExpression.PROUD -> Icons.Default.Star
        QuoExpression.HINT, QuoExpression.ENCOURAGE -> Icons.Default.Lightbulb
        QuoExpression.WELCOME -> Icons.Default.AutoAwesome
        else -> null
    }

    val cornerRadius = (size.value * 0.28f).dp
    val shape = RoundedCornerShape(cornerRadius)

    Box(
        modifier = modifier
            .size(size)
            .graphicsLayer { translationY = floatY }
            .semantics { contentDescription = expression.description },
        contentAlignment = Alignment.Center
    ) {
        // 3D base lip shadow
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(top = 4.dp)
                .clip(shape)
                .background(KqVioletDeep)
        )

        // Main 3D medallion container
        Surface(
            modifier = Modifier
                .fillMaxSize()
                .padding(bottom = 4.dp)
                .shadow(6.dp, shape, ambientColor = KqViolet, spotColor = KqNight),
            shape = shape,
            color = KqNight,
            border = BorderStroke(
                width = 2.dp,
                brush = Brush.linearGradient(
                    listOf(Color.White.copy(alpha = 0.55f), KqOrchid.copy(alpha = 0.7f))
                )
            )
        ) {
            Image(
                painter = painterResource(id = drawableId),
                contentDescription = null,
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize()
            )
        }

        // Floating 3D micro-badge in top-right corner for clear expression cues
        if (badgeIcon != null && size >= 56.dp) {
            Surface(
                shape = CircleShape,
                color = KqLime,
                border = BorderStroke(2.dp, KqNight),
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .offset(x = 4.dp, y = (-4).dp)
                    .size((size.value * 0.30f).coerceIn(20f, 32f).dp)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(
                        imageVector = badgeIcon,
                        contentDescription = null,
                        tint = KqNight,
                        modifier = Modifier.size((size.value * 0.17f).coerceIn(12f, 18f).dp)
                    )
                }
            }
        }
    }
}

@Composable
fun QuoSpeechBubble(
    message: String,
    expression: QuoExpression = QuoExpression.WELCOME,
    modifier: Modifier = Modifier,
    quoSize: Dp = 74.dp
) {
    val palette = LocalKnowIqPalette.current
    val tokens = LocalKnowIqTokens.current
    val shape = RoundedCornerShape(tokens.cornerLarge())

    Row(
        modifier = modifier,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Quo(expression = expression, size = quoSize)
        Spacer(Modifier.width(12.dp))
        Box(modifier = Modifier.weight(1f)) {
            Box(
                modifier = Modifier
                    .matchParentSize()
                    .padding(top = 3.dp)
                    .clip(shape)
                    .background(palette.border)
            )
            Surface(
                modifier = Modifier.padding(bottom = 3.dp),
                shape = shape,
                color = palette.surface,
                border = BorderStroke(1.5.dp, palette.border)
            ) {
                Text(
                    text = message,
                    style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.Bold),
                    color = palette.text,
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 14.dp)
                )
            }
        }
    }
}

/**
 * Animated Quo mascot running continuously along an infinite glowing path (∞),
 * used across Splash, Loading, and World transition states. Respects reduceMotion.
 */
@Composable
fun InfinitePathQuoRunner(
    modifier: Modifier = Modifier,
    caption: String? = null,
    height: Dp = 156.dp,
    runnerSize: Dp = 64.dp
) {
    val tokens = LocalKnowIqTokens.current
    val infiniteTransition = rememberInfiniteTransition(label = "infinitePathQuo")
    val phase by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = if (tokens.reduceMotion) 0f else (Math.PI * 2.0).toFloat(),
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 3200, easing = androidx.compose.animation.core.LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "pathPhase"
    )
    val strideBounce by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = if (tokens.reduceMotion) 0f else -6f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 220),
            repeatMode = RepeatMode.Reverse
        ),
        label = "strideBounce"
    )

    androidx.compose.foundation.layout.Column(
        modifier = modifier,
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        androidx.compose.foundation.layout.BoxWithConstraints(
            modifier = Modifier
                .size(width = 280.dp, height = height),
            contentAlignment = Alignment.Center
        ) {
            val wPx = constraints.maxWidth.toFloat().coerceAtLeast(240f)
            val hPx = constraints.maxHeight.toFloat().coerceAtLeast(140f)
            val a = wPx * 0.36f
            val cx = wPx / 2f
            val cy = hPx / 2f

            fun lemniscatePoint(t: Float): androidx.compose.ui.geometry.Offset {
                val sinT = kotlin.math.sin(t.toDouble())
                val cosT = kotlin.math.cos(t.toDouble())
                val denom = 1.0 + sinT * sinT
                val x = cx + (a * cosT / denom).toFloat()
                val y = cy + (a * sinT * cosT / denom * 1.15).toFloat()
                return androidx.compose.ui.geometry.Offset(x, y)
            }

            androidx.compose.foundation.Canvas(modifier = Modifier.fillMaxSize()) {
                val trackPath = androidx.compose.ui.graphics.Path()
                val steps = 96
                for (i in 0..steps) {
                    val t = (i.toFloat() / steps) * (Math.PI * 2.0).toFloat()
                    val pt = lemniscatePoint(t)
                    if (i == 0) trackPath.moveTo(pt.x, pt.y) else trackPath.lineTo(pt.x, pt.y)
                }
                trackPath.close()

                // Outer glow path
                drawPath(
                    path = trackPath,
                    color = KqViolet.copy(alpha = 0.45f),
                    style = androidx.compose.ui.graphics.drawscope.Stroke(width = 16f, cap = androidx.compose.ui.graphics.StrokeCap.Round)
                )
                // Bright inner neon track
                drawPath(
                    path = trackPath,
                    color = KqLime.copy(alpha = 0.88f),
                    style = androidx.compose.ui.graphics.drawscope.Stroke(width = 6f, cap = androidx.compose.ui.graphics.StrokeCap.Round)
                )

                // Trailing glowing sparks behind Quo
                for (trail in 1..4) {
                    val trailPt = lemniscatePoint(phase - trail * 0.28f)
                    drawCircle(
                        color = KqLime.copy(alpha = (0.75f - trail * 0.16f).coerceAtLeast(0.1f)),
                        radius = (9f - trail * 1.6f).coerceAtLeast(2.5f),
                        center = trailPt
                    )
                }
            }

            val runnerPos = lemniscatePoint(phase)
            val prevPos = lemniscatePoint(phase - 0.08f)
            val runnerTilt = ((runnerPos.y - prevPos.y) * 0.45f).coerceIn(-12f, 12f)
            val halfRunnerPx = with(androidx.compose.ui.platform.LocalDensity.current) { (runnerSize / 2).toPx() }

            Surface(
                shape = RoundedCornerShape((runnerSize.value * 0.28f).dp),
                color = KqNight,
                border = BorderStroke(2.5.dp, KqLime),
                modifier = Modifier
                    .align(Alignment.TopStart)
                    .graphicsLayer {
                        translationX = runnerPos.x - halfRunnerPx
                        translationY = runnerPos.y - halfRunnerPx + strideBounce
                        rotationZ = runnerTilt
                    }
                    .size(runnerSize)
                    .shadow(10.dp, RoundedCornerShape((runnerSize.value * 0.28f).dp), ambientColor = KqLime, spotColor = KqViolet)
            ) {
                Image(
                    painter = painterResource(id = R.drawable.knowiq_logo),
                    contentDescription = "KnowIQ Mascot running on infinite path",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
            }
        }
        if (!caption.isNullOrBlank()) {
            Text(
                text = caption,
                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
                color = KqLime
            )
        }
    }
}

