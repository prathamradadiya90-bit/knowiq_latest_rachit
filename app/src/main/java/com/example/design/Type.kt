package com.example.design

import androidx.compose.material3.Typography
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.example.R

val NunitoFontFamily = FontFamily(
    Font(R.font.nunito, FontWeight.Normal),
    Font(R.font.nunito, FontWeight.Medium),
    Font(R.font.nunito, FontWeight.SemiBold),
    Font(R.font.nunito, FontWeight.Bold),
    Font(R.font.nunito, FontWeight.ExtraBold),
    Font(R.font.nunito, FontWeight.Black)
)

val Baloo2FontFamily = FontFamily(
    Font(R.font.baloo_2, FontWeight.Normal),
    Font(R.font.baloo_2, FontWeight.Bold),
    Font(R.font.baloo_2, FontWeight.ExtraBold)
)

fun buildKnowIqTypography(
    tokens: AgeAdaptiveTokens,
    isHindiOrIndic: Boolean,
    dyslexiaFriendly: Boolean
): Typography {
    val activeFamily = when {
        dyslexiaFriendly -> FontFamily.SansSerif
        isHindiOrIndic -> Baloo2FontFamily
        else -> NunitoFontFamily
    }
    val letterSpace = if (dyslexiaFriendly) 0.6.sp else 0.sp

    return Typography(
        displayLarge = TextStyle(
            fontFamily = activeFamily,
            fontWeight = FontWeight.Black,
            fontSize = tokens.scaledSp(32f),
            lineHeight = tokens.scaledSp(38f),
            letterSpacing = letterSpace
        ),
        headlineMedium = TextStyle(
            fontFamily = activeFamily,
            fontWeight = FontWeight.ExtraBold,
            fontSize = tokens.scaledSp(26f),
            lineHeight = tokens.scaledSp(32f),
            letterSpacing = letterSpace
        ),
        titleLarge = TextStyle(
            fontFamily = activeFamily,
            fontWeight = FontWeight.Bold,
            fontSize = tokens.scaledSp(22f),
            lineHeight = tokens.scaledSp(28f),
            letterSpacing = letterSpace
        ),
        titleMedium = TextStyle(
            fontFamily = activeFamily,
            fontWeight = FontWeight.Bold,
            fontSize = tokens.scaledSp(18f),
            lineHeight = tokens.scaledSp(24f),
            letterSpacing = letterSpace
        ),
        bodyLarge = TextStyle(
            fontFamily = activeFamily,
            fontWeight = FontWeight.Normal,
            fontSize = tokens.scaledSp(17f),
            lineHeight = tokens.scaledSp(25f),
            letterSpacing = letterSpace
        ),
        bodyMedium = TextStyle(
            fontFamily = activeFamily,
            fontWeight = FontWeight.Normal,
            fontSize = tokens.scaledSp(15f),
            lineHeight = tokens.scaledSp(22f),
            letterSpacing = letterSpace
        ),
        labelLarge = TextStyle(
            fontFamily = activeFamily,
            fontWeight = FontWeight.ExtraBold,
            fontSize = tokens.scaledSp(16f),
            lineHeight = tokens.scaledSp(20f),
            letterSpacing = letterSpace
        ),
        labelMedium = TextStyle(
            fontFamily = activeFamily,
            fontWeight = FontWeight.Bold,
            fontSize = tokens.scaledSp(13f),
            lineHeight = tokens.scaledSp(18f),
            letterSpacing = letterSpace
        )
    )
}
