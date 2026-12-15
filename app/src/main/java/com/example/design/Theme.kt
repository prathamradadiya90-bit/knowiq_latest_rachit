package com.example.design

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.graphics.Color
import com.example.model.AgeMode
import com.example.model.AppLanguage
import com.example.model.AppThemeMode
import com.example.model.ComfortSettings

@Composable
fun KnowIqTheme(
    themeMode: AppThemeMode = AppThemeMode.SYSTEM,
    ageMode: AgeMode = AgeMode.ADULT,
    language: AppLanguage = AppLanguage.EN,
    comfort: ComfortSettings = ComfortSettings(),
    content: @Composable () -> Unit
) {
    val isDark = when (themeMode) {
        AppThemeMode.SYSTEM -> isSystemInDarkTheme()
        AppThemeMode.LIGHT -> false
        AppThemeMode.DARK -> true
    }

    val tokens = buildAgeAdaptiveTokens(ageMode, comfort)

    val palette = if (isDark) {
        KnowIqPalette(
            isDark = true,
            background = if (comfort.highContrast) HighContrastDarkBg else DarkBg,
            surface = DarkSurface,
            surfaceTint = DarkSurface2,
            text = DarkText,
            mutedText = DarkMutedText,
            linkAccent = DarkLinkAccent,
            border = if (comfort.highContrast) HighContrastDarkBorder else DarkBorder,
            amberSurface = KqAmberDarkContainer
        )
    } else {
        KnowIqPalette(
            isDark = false,
            background = if (comfort.highContrast) HighContrastLightBg else LightBg,
            surface = LightSurface,
            surfaceTint = LightSurface2,
            text = LightText,
            mutedText = LightMutedText,
            linkAccent = LightLinkAccent,
            border = if (comfort.highContrast) HighContrastLightBorder else LightBorder,
            amberSurface = KqAmberContainer
        )
    }

    val colorScheme = if (isDark) {
        darkColorScheme(
            primary = KqViolet,
            onPrimary = Color.White,
            primaryContainer = DarkSurface2,
            onPrimaryContainer = DarkText,
            secondary = KqOrchid,
            onSecondary = Color.White,
            tertiary = KqLime,
            onTertiary = KqNight,
            background = palette.background,
            onBackground = palette.text,
            surface = palette.surface,
            onSurface = palette.text,
            surfaceVariant = palette.surfaceTint,
            onSurfaceVariant = palette.mutedText,
            outline = palette.border
        )
    } else {
        lightColorScheme(
            primary = KqViolet,
            onPrimary = Color.White,
            primaryContainer = LightSurface2,
            onPrimaryContainer = KqNight,
            secondary = KqOrchid,
            onSecondary = Color.White,
            tertiary = KqLime,
            onTertiary = KqNight,
            background = palette.background,
            onBackground = palette.text,
            surface = palette.surface,
            onSurface = palette.text,
            surfaceVariant = palette.surfaceTint,
            onSurfaceVariant = palette.mutedText,
            outline = palette.border
        )
    }

    val typography = buildKnowIqTypography(
        tokens = tokens,
        isHindiOrIndic = language != AppLanguage.EN,
        dyslexiaFriendly = comfort.dyslexiaFriendlyFont
    )

    val shapes = Shapes(
        small = RoundedCornerShape(tokens.cornerSmall()),
        medium = RoundedCornerShape(tokens.cornerLarge()),
        large = RoundedCornerShape(tokens.cornerSheet())
    )

    CompositionLocalProvider(
        LocalKnowIqTokens provides tokens,
        LocalKnowIqPalette provides palette
    ) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = typography,
            shapes = shapes,
            content = content
        )
    }
}
