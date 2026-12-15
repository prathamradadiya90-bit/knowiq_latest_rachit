package com.example.avatar

import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.rememberAsyncImagePainter
import com.example.design.KqCream
import com.example.design.KqLime
import com.example.design.KqNight
import com.example.design.KqOrchid
import com.example.design.KqViolet
import com.example.model.AvatarRecipe
import com.example.model.IdentityKind

object AvatarPalette {
    val skinTones: List<Pair<String, Color>> = listOf(
        "tone_01" to Color(0xFFFFEFE6),
        "tone_02" to Color(0xFFFCE2D0),
        "tone_03" to Color(0xFFF5CFAF),
        "tone_04" to Color(0xFFEAC096),
        "tone_05" to Color(0xFFDFAD7F),
        "tone_06" to Color(0xFFD19968),
        "tone_07" to Color(0xFFBF8352),
        "tone_08" to Color(0xFFA96D41),
        "tone_09" to Color(0xFF8E5834),
        "tone_10" to Color(0xFF744427),
        "tone_11" to Color(0xFF5B331D),
        "tone_12" to Color(0xFF422313)
    )

    val hairColors: List<Pair<String, Color>> = listOf(
        "black" to Color(0xFF1C1726),
        "dark_brown" to Color(0xFF3E261B),
        "chestnut" to Color(0xFF6B3E26),
        "auburn" to Color(0xFF8C3B24),
        "ginger" to Color(0xFFC96028),
        "honey" to Color(0xFFD69F4C),
        "blonde" to Color(0xFFEDD07E),
        "platinum" to Color(0xFFF6F2DC),
        "silver" to Color(0xFFC4C6D4),
        "slate" to Color(0xFF6D7187),
        "violet" to KqViolet,
        "orchid" to KqOrchid,
        "teal" to Color(0xFF129490),
        "navy" to Color(0xFF1E3278),
        "rose" to Color(0xFFD85386),
        "lime" to Color(0xFF7DC21A)
    )

    val outfitColors: List<Pair<String, Color>> = listOf(
        "violet" to KqViolet,
        "orchid" to KqOrchid,
        "lime" to Color(0xFF9DD000),
        "teal" to Color(0xFF0E9F96),
        "coral" to Color(0xFFEB6B56),
        "amber" to Color(0xFFF4A21A),
        "navy" to Color(0xFF28357A),
        "charcoal" to Color(0xFF322F42)
    )

    val eyeColors: List<Pair<String, Color>> = listOf(
        "brown" to Color(0xFF4A2B18),
        "hazel" to Color(0xFF7E5A27),
        "amber" to Color(0xFFA66E1B),
        "green" to Color(0xFF2B7A4B),
        "blue" to Color(0xFF2B6CB0),
        "violet" to KqViolet
    )

    val faceShapes = listOf("oval", "round", "heart", "square", "soft")
    val eyeShapes = listOf("round", "almond", "bright", "gentle")
    val hairStyles = listOf(
        "short_crop", "wavy_bob", "side_ponytail", "curly_puff",
        "braids", "hijab", "turban", "long_straight", "spiky", "bald"
    )
    val outfitTops = listOf("tee", "hoodie", "kurta", "collar", "vest")
    val accessories = listOf("none", "glasses_round", "cap", "headphones", "grad_cap")
    val petTypes = listOf("none", "dog", "cat", "bird", "rabbit")
    val backgrounds = listOf("gradient_violet", "lavender_soft", "night_lime", "sunrise", "sparkle")
    val frames = listOf("none", "lime_ring", "violet_badge", "gold_star")

    // 12 starter presets across male, female, neutral and child/teen/adult
    val starterPresets: List<Pair<String, AvatarRecipe>> = listOf(
        "Sunny (Neutral)" to AvatarRecipe(baseId = "N-C-01", skinToneId = "tone_05", hairStyle = "curly_puff", hairColorId = "dark_brown", outfitTop = "hoodie", outfitColorId = "violet", accessory = "headphones", petType = "dog", backgroundId = "gradient_violet"),
        "Aarav (Boy)" to AvatarRecipe(baseId = "M-C-01", skinToneId = "tone_07", hairStyle = "short_crop", hairColorId = "black", outfitTop = "kurta", outfitColorId = "amber", accessory = "none", petType = "bird", backgroundId = "sunrise"),
        "Maya (Girl)" to AvatarRecipe(baseId = "F-C-01", skinToneId = "tone_06", hairStyle = "braids", hairColorId = "black", outfitTop = "tee", outfitColorId = "teal", accessory = "glasses_round", petType = "cat", backgroundId = "lavender_soft"),
        "Zara (Teen)" to AvatarRecipe(baseId = "F-T-01", skinToneId = "tone_08", hairStyle = "hijab", hairColorId = "orchid", outfitTop = "collar", outfitColorId = "navy", accessory = "glasses_round", petType = "none", backgroundId = "sparkle"),
        "Kabir (Teen)" to AvatarRecipe(baseId = "M-T-01", skinToneId = "tone_07", hairStyle = "turban", hairColorId = "violet", outfitTop = "hoodie", outfitColorId = "charcoal", accessory = "headphones", petType = "none", backgroundId = "night_lime"),
        "Rowan (Neutral)" to AvatarRecipe(baseId = "N-T-01", skinToneId = "tone_03", hairStyle = "wavy_bob", hairColorId = "ginger", outfitTop = "vest", outfitColorId = "teal", accessory = "cap", petType = "rabbit", backgroundId = "lavender_soft"),
        "Elena (Adult)" to AvatarRecipe(baseId = "F-A-01", skinToneId = "tone_04", hairStyle = "side_ponytail", hairColorId = "chestnut", outfitTop = "collar", outfitColorId = "violet", accessory = "glasses_round", petType = "cat", backgroundId = "gradient_violet"),
        "Dev (Adult)" to AvatarRecipe(baseId = "M-A-01", skinToneId = "tone_09", hairStyle = "short_crop", hairColorId = "black", outfitTop = "kurta", outfitColorId = "coral", accessory = "none", petType = "dog", backgroundId = "sunrise"),
        "Sam (Neutral)" to AvatarRecipe(baseId = "N-A-01", skinToneId = "tone_10", hairStyle = "curly_puff", hairColorId = "black", outfitTop = "tee", outfitColorId = "lime", accessory = "glasses_round", petType = "none", backgroundId = "night_lime"),
        "Meera (Classic)" to AvatarRecipe(baseId = "F-S-01", skinToneId = "tone_07", hairStyle = "long_straight", hairColorId = "silver", outfitTop = "kurta", outfitColorId = "orchid", accessory = "glasses_round", petType = "bird", backgroundId = "lavender_soft"),
        "Arthur (60+)" to AvatarRecipe(baseId = "M-S-01", skinToneId = "tone_02", hairStyle = "short_crop", hairColorId = "silver", outfitTop = "vest", outfitColorId = "navy", accessory = "glasses_round", petType = "dog", backgroundId = "sparkle"),
        "Noor (60+)" to AvatarRecipe(baseId = "N-S-01", skinToneId = "tone_08", hairStyle = "hijab", hairColorId = "teal", outfitTop = "collar", outfitColorId = "amber", accessory = "none", petType = "cat", backgroundId = "gradient_violet")
    )

    fun colorFrom(list: List<Pair<String, Color>>, id: String, fallback: Color): Color =
        list.firstOrNull { it.first == id }?.second ?: fallback
}

@Composable
fun UserIdentityAvatar(
    identityKind: IdentityKind,
    recipe: AvatarRecipe,
    photoUri: String?,
    photoZoom: Float = 1f,
    size: Dp = 64.dp,
    isRoundedSquare: Boolean = false,
    modifier: Modifier = Modifier
) {
    val clipShape = if (isRoundedSquare) RoundedCornerShape(size * 0.28f) else CircleShape
    val frameStroke = when (recipe.frameId) {
        "lime_ring" -> BorderStroke(3.dp, KqLime)
        "violet_badge" -> BorderStroke(3.dp, KqViolet)
        "gold_star" -> BorderStroke(3.dp, Color(0xFFFFB020))
        else -> BorderStroke(1.5.dp, Color.White.copy(alpha = 0.5f))
    }

    Surface(
        modifier = modifier.size(size),
        shape = clipShape,
        border = frameStroke,
        color = KqViolet
    ) {
        if (identityKind == IdentityKind.PHOTO && !photoUri.isNullOrBlank()) {
            Box(modifier = Modifier.fillMaxSize().clip(clipShape)) {
                Image(
                    painter = rememberAsyncImagePainter(model = Uri.parse(photoUri)),
                    contentDescription = "Profile photo",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .fillMaxSize()
                        .graphicsLayer(
                            scaleX = photoZoom.coerceIn(1f, 2.5f),
                            scaleY = photoZoom.coerceIn(1f, 2.5f)
                        )
                )
            }
        } else {
            AvatarCanvas(recipe = recipe, modifier = Modifier.fillMaxSize())
        }
    }
}

/**
 * Layered Canvas avatar renderer following strict A6 render order:
 * background -> pet -> back hair -> body/outfit -> face -> eyes -> front hair -> accessory
 */
@Composable
fun AvatarCanvas(
    recipe: AvatarRecipe,
    modifier: Modifier = Modifier
) {
    val skin = AvatarPalette.colorFrom(AvatarPalette.skinTones, recipe.skinToneId, Color(0xFFD19968))
    val hair = AvatarPalette.colorFrom(AvatarPalette.hairColors, recipe.hairColorId, Color(0xFF3E261B))
    val outfit = AvatarPalette.colorFrom(AvatarPalette.outfitColors, recipe.outfitColorId, KqViolet)
    val eye = AvatarPalette.colorFrom(AvatarPalette.eyeColors, recipe.eyeColorId, Color(0xFF4A2B18))

    Box(modifier = modifier) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height
            val cx = w * 0.5f

            // 1. Background
            val bgBrush = when (recipe.backgroundId) {
                "night_lime" -> Brush.linearGradient(listOf(KqNight, Color(0xFF36198A)))
                "lavender_soft" -> Brush.linearGradient(listOf(Color(0xFFEDE3FF), Color(0xFFD4BEFF)))
                "sunrise" -> Brush.linearGradient(listOf(Color(0xFFFFD18A), Color(0xFFF39AC2)))
                "sparkle" -> Brush.linearGradient(listOf(KqViolet, KqOrchid))
                else -> Brush.linearGradient(listOf(Color(0xFF7B38FF), KqViolet))
            }
            drawRect(brush = bgBrush)

            if (recipe.backgroundId == "sparkle" || recipe.backgroundId == "night_lime") {
                drawCircle(KqLime.copy(alpha = 0.7f), radius = w * 0.03f, center = Offset(w * 0.2f, h * 0.22f))
                drawCircle(KqCream.copy(alpha = 0.7f), radius = w * 0.025f, center = Offset(w * 0.82f, h * 0.28f))
            }

            // 2. Pet companion (corner shoulder badge)
            if (recipe.petType != "none") {
                val petColor = when (recipe.petType) {
                    "dog" -> Color(0xFFC68449)
                    "cat" -> Color(0xFF8B8EA3)
                    "bird" -> KqLime
                    else -> KqCream
                }
                val px = w * 0.80f
                val py = h * 0.78f
                drawCircle(color = petColor, radius = w * 0.11f, center = Offset(px, py))
                // Ears
                drawCircle(color = petColor, radius = w * 0.045f, center = Offset(px - w * 0.06f, py - h * 0.09f))
                drawCircle(color = petColor, radius = w * 0.045f, center = Offset(px + w * 0.06f, py - h * 0.09f))
                drawCircle(color = KqNight, radius = w * 0.016f, center = Offset(px - w * 0.03f, py - h * 0.01f))
                drawCircle(color = KqNight, radius = w * 0.016f, center = Offset(px + w * 0.03f, py - h * 0.01f))
            }

            // 3. Back hair (long / hijab / braids / curly puff)
            when (recipe.hairStyle) {
                "long_straight" -> {
                    drawRoundRect(
                        color = hair,
                        topLeft = Offset(cx - w * 0.27f, h * 0.22f),
                        size = Size(w * 0.54f, h * 0.56f),
                        cornerRadius = CornerRadius(w * 0.22f, w * 0.22f)
                    )
                }
                "curly_puff" -> {
                    drawCircle(color = hair, radius = w * 0.27f, center = Offset(cx, h * 0.34f))
                    drawCircle(color = hair, radius = w * 0.14f, center = Offset(cx - w * 0.21f, h * 0.36f))
                    drawCircle(color = hair, radius = w * 0.14f, center = Offset(cx + w * 0.21f, h * 0.36f))
                }
                "braids" -> {
                    drawRoundRect(color = hair, topLeft = Offset(cx - w * 0.26f, h * 0.36f), size = Size(w * 0.10f, h * 0.42f), cornerRadius = CornerRadius(20f, 20f))
                    drawRoundRect(color = hair, topLeft = Offset(cx + w * 0.16f, h * 0.36f), size = Size(w * 0.10f, h * 0.42f), cornerRadius = CornerRadius(20f, 20f))
                }
                "hijab" -> {
                    drawOval(
                        color = hair,
                        topLeft = Offset(cx - w * 0.28f, h * 0.16f),
                        size = Size(w * 0.56f, h * 0.68f)
                    )
                }
                "wavy_bob" -> {
                    drawOval(
                        color = hair,
                        topLeft = Offset(cx - w * 0.26f, h * 0.22f),
                        size = Size(w * 0.52f, h * 0.44f)
                    )
                }
            }

            // 4. Body & outfit
            drawRoundRect(
                color = outfit,
                topLeft = Offset(cx - w * 0.30f, h * 0.66f),
                size = Size(w * 0.60f, h * 0.40f),
                cornerRadius = CornerRadius(w * 0.24f, w * 0.24f)
            )
            // Neck
            drawRect(
                color = skin.copy(alpha = 0.92f),
                topLeft = Offset(cx - w * 0.08f, h * 0.56f),
                size = Size(w * 0.16f, h * 0.14f)
            )
            // Outfit detail
            when (recipe.outfitTop) {
                "kurta" -> {
                    drawLine(
                        color = KqCream.copy(alpha = 0.8f),
                        start = Offset(cx, h * 0.67f),
                        end = Offset(cx, h * 0.88f),
                        strokeWidth = w * 0.03f,
                        cap = StrokeCap.Round
                    )
                }
                "collar" -> {
                    val collar = Path().apply {
                        moveTo(cx - w * 0.12f, h * 0.66f)
                        lineTo(cx, h * 0.77f)
                        lineTo(cx + w * 0.12f, h * 0.66f)
                        close()
                    }
                    drawPath(collar, color = Color.White.copy(alpha = 0.85f))
                }
                "hoodie" -> {
                    drawArc(
                        color = outfit.copy(alpha = 0.75f),
                        startAngle = 0f,
                        sweepAngle = 180f,
                        useCenter = false,
                        topLeft = Offset(cx - w * 0.15f, h * 0.63f),
                        size = Size(w * 0.30f, h * 0.12f),
                        style = Stroke(width = w * 0.04f)
                    )
                }
                "vest" -> {
                    drawRect(
                        color = Color.White.copy(alpha = 0.8f),
                        topLeft = Offset(cx - w * 0.08f, h * 0.68f),
                        size = Size(w * 0.16f, h * 0.30f)
                    )
                }
            }

            // 5. Face shape
            val faceW = when (recipe.faceShape) {
                "round" -> w * 0.44f
                "square" -> w * 0.42f
                else -> w * 0.40f
            }
            val faceH = when (recipe.faceShape) {
                "round" -> h * 0.42f
                else -> h * 0.44f
            }
            val faceCorner = if (recipe.faceShape == "square") w * 0.14f else faceW * 0.48f
            // Ears
            drawCircle(skin, radius = w * 0.048f, center = Offset(cx - faceW * 0.5f, h * 0.43f))
            drawCircle(skin, radius = w * 0.048f, center = Offset(cx + faceW * 0.5f, h * 0.43f))

            drawRoundRect(
                color = skin,
                topLeft = Offset(cx - faceW * 0.5f, h * 0.21f),
                size = Size(faceW, faceH),
                cornerRadius = CornerRadius(faceCorner, faceCorner)
            )

            // 6. Eyes & smile
            val eyeY = h * 0.41f
            val eyeDx = w * 0.095f
            val eyeR = when (recipe.eyeShape) {
                "bright" -> w * 0.042f
                "gentle" -> w * 0.034f
                else -> w * 0.038f
            }
            listOf(cx - eyeDx, cx + eyeDx).forEach { ex ->
                drawCircle(color = Color.White, radius = eyeR * 1.15f, center = Offset(ex, eyeY))
                drawCircle(color = eye, radius = eyeR * 0.85f, center = Offset(ex, eyeY))
                drawCircle(color = Color.White, radius = eyeR * 0.28f, center = Offset(ex + eyeR * 0.28f, eyeY - eyeR * 0.28f))
            }
            // Smile
            drawArc(
                color = KqNight.copy(alpha = 0.85f),
                startAngle = 15f,
                sweepAngle = 150f,
                useCenter = false,
                topLeft = Offset(cx - w * 0.07f, h * 0.47f),
                size = Size(w * 0.14f, h * 0.07f),
                style = Stroke(width = w * 0.024f, cap = StrokeCap.Round)
            )

            // 7. Front hair / Headwear
            when (recipe.hairStyle) {
                "short_crop" -> {
                    drawArc(
                        color = hair,
                        startAngle = 180f,
                        sweepAngle = 180f,
                        useCenter = true,
                        topLeft = Offset(cx - faceW * 0.52f, h * 0.16f),
                        size = Size(faceW * 1.04f, h * 0.24f)
                    )
                }
                "side_ponytail", "wavy_bob", "long_straight", "braids" -> {
                    drawArc(
                        color = hair,
                        startAngle = 175f,
                        sweepAngle = 190f,
                        useCenter = true,
                        topLeft = Offset(cx - faceW * 0.54f, h * 0.16f),
                        size = Size(faceW * 1.08f, h * 0.24f)
                    )
                    if (recipe.hairStyle == "side_ponytail") {
                        drawCircle(color = hair, radius = w * 0.10f, center = Offset(cx + w * 0.24f, h * 0.27f))
                    }
                }
                "spiky" -> {
                    val spike = Path().apply {
                        moveTo(cx - w * 0.20f, h * 0.26f)
                        lineTo(cx - w * 0.12f, h * 0.12f)
                        lineTo(cx - w * 0.02f, h * 0.22f)
                        lineTo(cx + w * 0.06f, h * 0.10f)
                        lineTo(cx + w * 0.18f, h * 0.26f)
                        close()
                    }
                    drawPath(spike, color = hair)
                }
                "turban" -> {
                    drawRoundRect(
                        color = hair,
                        topLeft = Offset(cx - w * 0.24f, h * 0.11f),
                        size = Size(w * 0.48f, h * 0.20f),
                        cornerRadius = CornerRadius(w * 0.12f, w * 0.12f)
                    )
                    drawCircle(color = hair.copy(alpha = 0.85f), radius = w * 0.08f, center = Offset(cx, h * 0.16f))
                }
                "hijab" -> {
                    drawArc(
                        color = hair,
                        startAngle = 180f,
                        sweepAngle = 180f,
                        useCenter = false,
                        topLeft = Offset(cx - faceW * 0.54f, h * 0.18f),
                        size = Size(faceW * 1.08f, h * 0.26f),
                        style = Stroke(width = w * 0.09f)
                    )
                }
            }

            // 8. Accessory (glasses, cap, headphones, grad cap)
            when (recipe.accessory) {
                "glasses_round" -> {
                    val gr = w * 0.075f
                    drawCircle(KqNight, radius = gr, center = Offset(cx - eyeDx, eyeY), style = Stroke(width = w * 0.022f))
                    drawCircle(KqNight, radius = gr, center = Offset(cx + eyeDx, eyeY), style = Stroke(width = w * 0.022f))
                    drawLine(KqNight, Offset(cx - eyeDx + gr, eyeY), Offset(cx + eyeDx - gr, eyeY), strokeWidth = w * 0.02f)
                }
                "headphones" -> {
                    drawArc(
                        color = KqNight,
                        startAngle = 180f,
                        sweepAngle = 180f,
                        useCenter = false,
                        topLeft = Offset(cx - w * 0.26f, h * 0.15f),
                        size = Size(w * 0.52f, h * 0.45f),
                        style = Stroke(width = w * 0.036f)
                    )
                    drawRoundRect(KqLime, topLeft = Offset(cx - w * 0.29f, h * 0.35f), size = Size(w * 0.07f, h * 0.14f), cornerRadius = CornerRadius(12f, 12f))
                    drawRoundRect(KqLime, topLeft = Offset(cx + w * 0.22f, h * 0.35f), size = Size(w * 0.07f, h * 0.14f), cornerRadius = CornerRadius(12f, 12f))
                }
                "cap" -> {
                    drawArc(
                        color = KqLime,
                        startAngle = 180f,
                        sweepAngle = 180f,
                        useCenter = true,
                        topLeft = Offset(cx - w * 0.22f, h * 0.14f),
                        size = Size(w * 0.44f, h * 0.18f)
                    )
                    drawRect(KqNight, topLeft = Offset(cx - w * 0.22f, h * 0.22f), size = Size(w * 0.52f, h * 0.04f))
                }
                "grad_cap" -> {
                    val diamond = Path().apply {
                        moveTo(cx, h * 0.09f)
                        lineTo(cx + w * 0.25f, h * 0.18f)
                        lineTo(cx, h * 0.24f)
                        lineTo(cx - w * 0.25f, h * 0.18f)
                        close()
                    }
                    drawPath(diamond, color = KqNight)
                    drawLine(KqLime, Offset(cx + w * 0.22f, h * 0.18f), Offset(cx + w * 0.22f, h * 0.30f), strokeWidth = w * 0.022f)
                }
            }
        }
    }
}
