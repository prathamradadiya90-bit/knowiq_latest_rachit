package com.example.design

import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Info
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

enum class KqButtonVariant {
    PRIMARY,
    SECONDARY,
    LIME_ON_DARK
}

/**
 * Duolingo-inspired chunky tactile 3D button with 5.dp extruded bottom lip,
 * glossy top rim highlight, and physical press-down travel.
 */
@Composable
fun KqButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    variant: KqButtonVariant = KqButtonVariant.PRIMARY,
    enabled: Boolean = true,
    loading: Boolean = false,
    leadingIcon: ImageVector? = null,
    testTag: String? = null
) {
    val tokens = LocalKnowIqTokens.current
    val palette = LocalKnowIqPalette.current
    val interactionSource = remember { MutableInteractionSource() }
    val isPressed by interactionSource.collectIsPressedAsState()

    val corner = RoundedCornerShape(tokens.cornerLarge())
    val lipHeight = 5.dp
    val pressOffset by animateDpAsState(
        targetValue = if (isPressed && enabled && !loading) 4.dp else 0.dp,
        animationSpec = tween(durationMillis = if (tokens.reduceMotion) 0 else 75),
        label = "buttonPress3d"
    )

    val containerColor = when (variant) {
        KqButtonVariant.PRIMARY -> if (enabled) KqViolet else KqViolet.copy(alpha = 0.42f)
        KqButtonVariant.SECONDARY -> palette.surface
        KqButtonVariant.LIME_ON_DARK -> if (enabled) KqLime else KqLime.copy(alpha = 0.45f)
    }

    val contentColor = when (variant) {
        KqButtonVariant.PRIMARY -> Color.White
        KqButtonVariant.SECONDARY -> palette.linkAccent
        KqButtonVariant.LIME_ON_DARK -> KqNight
    }

    val edgeColor = when (variant) {
        KqButtonVariant.PRIMARY -> if (enabled) KqVioletDeep else Color.Transparent
        KqButtonVariant.SECONDARY -> if (enabled) palette.border else Color.Transparent
        KqButtonVariant.LIME_ON_DARK -> if (enabled) Color(0xFF93BA00) else Color.Transparent
    }

    val tagModifier = if (testTag != null) modifier.testTag(testTag) else modifier

    Box(
        modifier = tagModifier
            .defaultMinSize(minHeight = tokens.minTouchTarget.coerceAtLeast(54.dp))
            .semantics { if (!enabled || loading) disabled() }
    ) {
        // 3D extruded bottom lip
        Box(
            modifier = Modifier
                .matchParentSize()
                .padding(top = lipHeight)
                .clip(corner)
                .background(edgeColor)
        )

        Surface(
            modifier = Modifier
                .fillMaxWidth()
                .padding(bottom = lipHeight)
                .offset(y = pressOffset)
                .defaultMinSize(minHeight = tokens.minTouchTarget.coerceAtLeast(50.dp))
                .clip(corner)
                .clickable(
                    interactionSource = interactionSource,
                    indication = null,
                    enabled = enabled && !loading,
                    role = Role.Button,
                    onClick = onClick
                ),
            shape = corner,
            color = containerColor,
            border = if (variant == KqButtonVariant.SECONDARY) {
                BorderStroke(2.dp, if (enabled) KqViolet else palette.border)
            } else {
                BorderStroke(1.dp, Color.White.copy(alpha = 0.24f))
            }
        ) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(
                        Brush.verticalGradient(
                            listOf(
                                Color.White.copy(alpha = if (variant == KqButtonVariant.SECONDARY) 0f else 0.14f),
                                Color.Transparent
                            )
                        )
                    )
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 20.dp, vertical = 13.dp),
                    horizontalArrangement = Arrangement.Center,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    if (loading) {
                        CircularProgressIndicator(
                            modifier = Modifier.size(20.dp),
                            color = contentColor,
                            strokeWidth = 2.5.dp
                        )
                        Spacer(Modifier.width(10.dp))
                    } else if (leadingIcon != null) {
                        Icon(
                            imageVector = leadingIcon,
                            contentDescription = null,
                            tint = contentColor,
                            modifier = Modifier.size(21.dp)
                        )
                        Spacer(Modifier.width(8.dp))
                    }
                    Text(
                        text = text,
                        style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Black),
                        color = contentColor,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                        textAlign = TextAlign.Center
                    )
                }
            }
        }
    }
}

/**
 * Tactile 3D elevated floating card with bottom lip depth and soft shadow.
 */
@Composable
fun KqCard(
    modifier: Modifier = Modifier,
    containerColor: Color? = null,
    borderColor: Color? = null,
    lipColor: Color? = null,
    onClick: (() -> Unit)? = null,
    contentPadding: PaddingValues? = null,
    content: @Composable ColumnScope.() -> Unit
) {
    val tokens = LocalKnowIqTokens.current
    val palette = LocalKnowIqPalette.current
    val shape = RoundedCornerShape(tokens.cornerLarge())
    val bg = containerColor ?: palette.surface
    val border = borderColor ?: palette.border
    val pad = contentPadding ?: PaddingValues(tokens.cardPadding)
    val effectiveLip = lipColor ?: if (bg == KqNight) Color(0xFF12053B) else border

    val interactionSource = remember { MutableInteractionSource() }
    val isPressed by interactionSource.collectIsPressedAsState()
    val pressOffset by animateDpAsState(
        targetValue = if (onClick != null && isPressed) 3.dp else 0.dp,
        animationSpec = tween(durationMillis = if (tokens.reduceMotion) 0 else 75),
        label = "cardPress3d"
    )

    Box(modifier = modifier) {
        Box(
            modifier = Modifier
                .matchParentSize()
                .padding(top = 4.dp)
                .clip(shape)
                .background(effectiveLip)
        )

        val clickMod = if (onClick != null) {
            Modifier
                .clip(shape)
                .clickable(
                    interactionSource = interactionSource,
                    indication = null,
                    role = Role.Button,
                    onClick = onClick
                )
        } else Modifier

        Surface(
            modifier = Modifier
                .fillMaxWidth()
                .padding(bottom = 4.dp)
                .offset(y = pressOffset)
                .shadow(3.dp, shape, ambientColor = KqNight.copy(alpha = 0.08f))
                .then(clickMod),
            shape = shape,
            color = bg,
            border = BorderStroke(if (tokens.highContrast) 2.dp else 1.5.dp, border)
        ) {
            Column(
                modifier = Modifier.padding(pad),
                content = content
            )
        }
    }
}

/**
 * 3D stepping-stone disc node for the Duolingo-style Brain Path & Star Garden.
 */
@Composable
fun KqPathNode3D(
    icon: ImageVector,
    contentDesc: String,
    faceColor: Color,
    lipColor: Color,
    iconTint: Color,
    isActivePulse: Boolean = false,
    size: Dp = 68.dp,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val tokens = LocalKnowIqTokens.current
    val interactionSource = remember { MutableInteractionSource() }
    val isPressed by interactionSource.collectIsPressedAsState()
    val pressOffset by animateDpAsState(
        targetValue = if (isPressed) 5.dp else 0.dp,
        animationSpec = tween(durationMillis = if (tokens.reduceMotion) 0 else 75),
        label = "nodePress"
    )

    Box(
        modifier = modifier.size(width = size + 12.dp, height = size + 14.dp),
        contentAlignment = Alignment.Center
    ) {
        if (isActivePulse) {
            Surface(
                shape = CircleShape,
                color = KqLime.copy(alpha = 0.25f),
                border = BorderStroke(2.5.dp, KqLime),
                modifier = Modifier.size(size + 12.dp)
            ) {}
        }

        Box(
            modifier = Modifier.size(width = size, height = size + 6.dp),
            contentAlignment = Alignment.TopCenter
        ) {
            // 3D base cylinder lip
            Box(
                modifier = Modifier
                    .padding(top = 6.dp)
                    .size(size)
                    .clip(CircleShape)
                    .background(lipColor)
            )
            // Top disc face with glossy rim
            Surface(
                modifier = Modifier
                    .size(size)
                    .offset(y = pressOffset)
                    .clip(CircleShape)
                    .clickable(
                        interactionSource = interactionSource,
                        indication = null,
                        role = Role.Button,
                        onClick = onClick
                    ),
                shape = CircleShape,
                color = faceColor,
                border = BorderStroke(2.dp, Color.White.copy(alpha = 0.45f))
            ) {
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier.background(
                        Brush.verticalGradient(
                            listOf(Color.White.copy(alpha = 0.24f), Color.Transparent)
                        )
                    )
                ) {
                    Icon(
                        imageVector = icon,
                        contentDescription = contentDesc,
                        tint = iconTint,
                        modifier = Modifier.size(size * 0.46f)
                    )
                }
            }
        }
    }
}

@Composable
fun KqChip(
    label: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    leadingIcon: ImageVector? = null
) {
    val tokens = LocalKnowIqTokens.current
    val palette = LocalKnowIqPalette.current
    val shape = RoundedCornerShape(999.dp)
    val bg = if (selected) KqViolet else palette.surfaceTint
    val fg = if (selected) Color.White else palette.text
    val border = if (selected) KqVioletDeep else palette.border

    Surface(
        modifier = modifier
            .defaultMinSize(minHeight = tokens.minTouchTarget.coerceAtLeast(44.dp))
            .clip(shape)
            .clickable(role = Role.RadioButton, onClick = onClick),
        shape = shape,
        color = bg,
        border = BorderStroke(1.5.dp, border),
        tonalElevation = if (selected) 3.dp else 0.dp
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.Center
        ) {
            if (leadingIcon != null) {
                Icon(
                    imageVector = leadingIcon,
                    contentDescription = null,
                    tint = fg,
                    modifier = Modifier.size(18.dp)
                )
                Spacer(Modifier.width(6.dp))
            }
            Text(
                text = label,
                style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold),
                color = fg,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}

@Composable
fun KqTag(
    text: String,
    modifier: Modifier = Modifier,
    containerColor: Color? = null,
    contentColor: Color? = null
) {
    val palette = LocalKnowIqPalette.current
    val bg = containerColor ?: palette.surfaceTint
    val fg = contentColor ?: palette.text
    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(999.dp),
        color = bg,
        border = BorderStroke(1.dp, fg.copy(alpha = 0.14f))
    ) {
        Text(
            text = text,
            style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.ExtraBold),
            color = fg,
            modifier = Modifier.padding(horizontal = 11.dp, vertical = 4.dp),
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}

/**
 * Chunky Duolingo-style glossy progress bar with inner shine highlight.
 */
@Composable
fun KqProgressBar(
    progress: Float,
    modifier: Modifier = Modifier,
    trackColor: Color? = null,
    fillColor: Color = KqViolet,
    height: Dp = 14.dp
) {
    val tokens = LocalKnowIqTokens.current
    val palette = LocalKnowIqPalette.current
    val animProgress by animateFloatAsState(
        targetValue = progress.coerceIn(0f, 1f),
        animationSpec = tween(durationMillis = if (tokens.reduceMotion) 0 else 280),
        label = "progressFill"
    )

    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(height)
            .clip(RoundedCornerShape(999.dp))
            .background(trackColor ?: palette.surfaceTint)
    ) {
        if (animProgress > 0.01f) {
            Box(
                modifier = Modifier
                    .fillMaxWidth(animProgress)
                    .height(height)
                    .clip(RoundedCornerShape(999.dp))
                    .background(fillColor)
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth(0.92f)
                        .height(height * 0.34f)
                        .align(Alignment.TopCenter)
                        .padding(top = 2.dp, start = 6.dp, end = 6.dp)
                        .clip(RoundedCornerShape(999.dp))
                        .background(Color.White.copy(alpha = 0.34f))
                )
            }
        }
    }
}

@Composable
fun KqRing(
    progress: Float,
    centerText: String,
    modifier: Modifier = Modifier,
    size: Dp = 64.dp,
    strokeWidth: Dp = 8.dp,
    ringColor: Color = KqLime,
    trackColor: Color = KqNight.copy(alpha = 0.2f),
    textColor: Color? = null
) {
    val tokens = LocalKnowIqTokens.current
    val palette = LocalKnowIqPalette.current
    val animatedSweep by animateFloatAsState(
        targetValue = progress.coerceIn(0f, 1f) * 360f,
        animationSpec = tween(durationMillis = if (tokens.reduceMotion) 0 else 450),
        label = "ringSweep"
    )
    Box(
        modifier = modifier.size(size),
        contentAlignment = Alignment.Center
    ) {
        Canvas(modifier = Modifier.size(size)) {
            val strokePx = strokeWidth.toPx()
            val inset = strokePx / 2f
            val arcSize = Size(this.size.width - strokePx, this.size.height - strokePx)
            drawArc(
                color = trackColor,
                startAngle = -90f,
                sweepAngle = 360f,
                useCenter = false,
                topLeft = Offset(inset, inset),
                size = arcSize,
                style = Stroke(width = strokePx, cap = StrokeCap.Round)
            )
            drawArc(
                color = ringColor,
                startAngle = -90f,
                sweepAngle = animatedSweep,
                useCenter = false,
                topLeft = Offset(inset, inset),
                size = arcSize,
                style = Stroke(width = strokePx, cap = StrokeCap.Round)
            )
        }
        Text(
            text = centerText,
            style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Black),
            color = textColor ?: palette.text
        )
    }
}

@Composable
fun KqTopBar(
    title: String,
    onBack: (() -> Unit)? = null,
    modifier: Modifier = Modifier,
    trailing: @Composable () -> Unit = {}
) {
    val palette = LocalKnowIqPalette.current
    Row(
        modifier = modifier
            .fillMaxWidth()
            .padding(horizontal = 12.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        if (onBack != null) {
            IconButton(
                onClick = onBack,
                modifier = Modifier
                    .minimumInteractiveComponentSize()
                    .testTag("top_bar_back")
            ) {
                Icon(
                    imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                    contentDescription = "Back",
                    tint = palette.text
                )
            }
        } else {
            Spacer(Modifier.width(8.dp))
        }
        Text(
            text = title,
            style = MaterialTheme.typography.titleLarge,
            color = palette.text,
            modifier = Modifier.weight(1f),
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
        trailing()
    }
}

@Composable
fun KqToggleRow(
    title: String,
    subtitle: String? = null,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true
) {
    val tokens = LocalKnowIqTokens.current
    val palette = LocalKnowIqPalette.current
    Row(
        modifier = modifier
            .fillMaxWidth()
            .defaultMinSize(minHeight = tokens.minTouchTarget)
            .clip(RoundedCornerShape(tokens.cornerSmall()))
            .clickable(enabled = enabled) { onCheckedChange(!checked) }
            .padding(horizontal = 4.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = title,
                style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.Bold),
                color = if (enabled) palette.text else palette.mutedText
            )
            if (subtitle != null) {
                Text(
                    text = subtitle,
                    style = MaterialTheme.typography.bodyMedium,
                    color = palette.mutedText
                )
            }
        }
        Spacer(Modifier.width(12.dp))
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            enabled = enabled,
            colors = SwitchDefaults.colors(
                checkedThumbColor = Color.White,
                checkedTrackColor = KqViolet,
                uncheckedThumbColor = palette.mutedText,
                uncheckedTrackColor = palette.surfaceTint
            )
        )
    }
}

@Composable
fun KqEmptyState(
    icon: ImageVector,
    title: String,
    subtitle: String,
    actionLabel: String? = null,
    onAction: (() -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    val palette = LocalKnowIqPalette.current
    KqCard(modifier = modifier.fillMaxWidth()) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(12.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Box(
                modifier = Modifier
                    .size(56.dp)
                    .clip(CircleShape)
                    .background(palette.surfaceTint),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = palette.linkAccent,
                    modifier = Modifier.size(28.dp)
                )
            }
            Spacer(Modifier.height(12.dp))
            Text(
                text = title,
                style = MaterialTheme.typography.titleMedium,
                color = palette.text,
                textAlign = TextAlign.Center
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = subtitle,
                style = MaterialTheme.typography.bodyMedium,
                color = palette.mutedText,
                textAlign = TextAlign.Center
            )
            if (actionLabel != null && onAction != null) {
                Spacer(Modifier.height(16.dp))
                KqButton(
                    text = actionLabel,
                    onClick = onAction,
                    variant = KqButtonVariant.SECONDARY
                )
            }
        }
    }
}

@Composable
fun KqSkeletonBox(
    modifier: Modifier = Modifier,
    height: Dp = 20.dp
) {
    val palette = LocalKnowIqPalette.current
    Box(
        modifier = modifier
            .height(height)
            .clip(RoundedCornerShape(12.dp))
            .background(palette.surfaceTint.copy(alpha = 0.7f))
            .alpha(0.75f)
    )
}

@Composable
fun KqDisclaimerBanner(
    modifier: Modifier = Modifier,
    text: String = "Not a clinical or certified IQ test. For learning and personal tracking."
) {
    val palette = LocalKnowIqPalette.current
    Row(
        modifier = modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(palette.surfaceTint)
            .padding(horizontal = 12.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(
            imageVector = Icons.Default.Info,
            contentDescription = null,
            tint = palette.linkAccent,
            modifier = Modifier.size(18.dp)
        )
        Spacer(Modifier.width(8.dp))
        Text(
            text = text,
            style = MaterialTheme.typography.labelMedium,
            color = palette.mutedText
        )
    }
}

data class NavTabSpec(
    val route: String,
    val label: String,
    val icon: ImageVector,
    val selectedIcon: ImageVector
)

@Composable
fun KqBottomBar(
    tabs: List<NavTabSpec>,
    currentRoute: String,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val tokens = LocalKnowIqTokens.current
    val palette = LocalKnowIqPalette.current

    Surface(
        modifier = modifier.fillMaxWidth(),
        color = palette.surface,
        border = BorderStroke(1.5.dp, palette.border),
        tonalElevation = 4.dp
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 8.dp, vertical = 6.dp),
            horizontalArrangement = Arrangement.SpaceEvenly,
            verticalAlignment = Alignment.CenterVertically
        ) {
            tabs.forEach { tab ->
                val selected = currentRoute == tab.route
                val itemColor = if (selected) KqViolet else palette.mutedText
                val pillBg = if (selected) palette.surfaceTint else Color.Transparent

                Column(
                    modifier = Modifier
                        .weight(1f)
                        .defaultMinSize(minHeight = tokens.minTouchTarget.coerceAtLeast(48.dp))
                        .clip(RoundedCornerShape(16.dp))
                        .background(pillBg)
                        .clickable { onSelect(tab.route) }
                        .padding(vertical = 6.dp, horizontal = 4.dp)
                        .semantics { contentDescription = tab.label }
                        .testTag("nav_tab_${tab.route}"),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center
                ) {
                    Icon(
                        imageVector = if (selected) tab.selectedIcon else tab.icon,
                        contentDescription = null,
                        tint = itemColor,
                        modifier = Modifier.size(24.dp)
                    )
                    Spacer(Modifier.height(2.dp))
                    Text(
                        text = tab.label,
                        style = MaterialTheme.typography.labelMedium.copy(
                            fontWeight = if (selected) FontWeight.Black else FontWeight.SemiBold
                        ),
                        color = itemColor,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
        }
    }
}
