package com.example.design

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.model.AgeMode
import com.example.model.ComfortSettings

@Immutable
data class AgeAdaptiveTokens(
    val mode: AgeMode,
    val baseFontSp: Float,
    val minTouchTarget: Dp,
    val radiusScale: Float,
    val motionDurationMs: Int,
    val reduceMotion: Boolean,
    val simpleLayout: Boolean,
    val showFriendsTab: Boolean,
    val navItemLimit: Int,
    val cardPadding: Dp,
    val screenMargin: Dp,
    val textScale: Float,
    val highContrast: Boolean,
    val extraTime: Boolean,
    val leftHandReach: Boolean
) {
    fun scaledSp(base: Float): TextUnit = (base * (baseFontSp / 17f) * textScale).sp
    fun cornerSmall(): Dp = (14f * radiusScale).dp
    fun cornerLarge(): Dp = (20f * radiusScale).dp
    fun cornerSheet(): Dp = (28f * radiusScale).dp
}

@Immutable
data class KnowIqPalette(
    val isDark: Boolean,
    val background: Color,
    val surface: Color,
    val surfaceTint: Color,
    val text: Color,
    val mutedText: Color,
    val linkAccent: Color,
    val border: Color,
    val primary: Color = KqViolet,
    val primaryEdge: Color = KqVioletDeep,
    val lime: Color = KqLime,
    val limePale: Color = KqLimePale,
    val night: Color = KqNight,
    val orchid: Color = KqOrchid,
    val amber: Color = KqAmber,
    val amberSurface: Color,
    val cream: Color = KqCream
)

fun buildAgeAdaptiveTokens(ageMode: AgeMode, comfort: ComfortSettings): AgeAdaptiveTokens {
    val effective = ageMode.effectiveMode
    val (baseFont, touchDp, radius, motionMs, showFriends, navLimit) = when (effective) {
        AgeMode.TINY -> Tuple6(24f, 80.dp, 1.5f, 360, false, 3)
        AgeMode.LITTLE -> Tuple6(22f, 72.dp, 1.4f, 300, false, 4)
        AgeMode.EXPLORER -> Tuple6(18f, 56.dp, 1.2f, 240, false, 4)
        AgeMode.TEEN -> Tuple6(17f, 48.dp, 1.0f, 220, true, 5)
        AgeMode.ADULT -> Tuple6(17f, 48.dp, 1.0f, 220, true, 5)
        AgeMode.CLASSIC -> Tuple6(18f, 52.dp, 1.0f, 180, true, 5)
        AgeMode.COMFORT -> Tuple6(20f, 60.dp, 1.0f, 120, true, 5)
        AgeMode.UNKNOWN -> Tuple6(18f, 56.dp, 1.2f, 240, false, 4)
    }

    val finalReduceMotion = comfort.reduceMotion || effective == AgeMode.COMFORT
    val finalMotionMs = if (finalReduceMotion) 0 else motionMs
    val finalSimple = comfort.simpleLayout || effective == AgeMode.TINY || effective == AgeMode.LITTLE

    return AgeAdaptiveTokens(
        mode = effective,
        baseFontSp = baseFont,
        minTouchTarget = touchDp,
        radiusScale = radius,
        motionDurationMs = finalMotionMs,
        reduceMotion = finalReduceMotion,
        simpleLayout = finalSimple,
        showFriendsTab = showFriends,
        navItemLimit = navLimit,
        cardPadding = if (effective == AgeMode.TINY || effective == AgeMode.LITTLE) 20.dp else 16.dp,
        screenMargin = 20.dp,
        textScale = comfort.textScale.coerceIn(0.9f, 2.0f),
        highContrast = comfort.highContrast,
        extraTime = comfort.extraTime || effective == AgeMode.COMFORT,
        leftHandReach = comfort.leftHandReach
    )
}

private data class Tuple6<A, B, C, D, E, F>(
    val a: A,
    val b: B,
    val c: C,
    val d: D,
    val e: E,
    val f: F
)

val LocalKnowIqTokens = staticCompositionLocalOf {
    buildAgeAdaptiveTokens(AgeMode.ADULT, ComfortSettings())
}

val LocalKnowIqPalette = staticCompositionLocalOf {
    KnowIqPalette(
        isDark = false,
        background = LightBg,
        surface = LightSurface,
        surfaceTint = LightSurface2,
        text = LightText,
        mutedText = LightMutedText,
        linkAccent = LightLinkAccent,
        border = LightBorder,
        amberSurface = KqAmberContainer
    )
}
