package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Backspace
import androidx.compose.material.icons.filled.Check
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.design.KqAmber
import com.example.design.KqCard
import com.example.design.KqLime
import com.example.design.KqNight
import com.example.design.KqOrchid
import com.example.design.KqViolet
import com.example.design.KqVioletDeep
import com.example.design.LocalKnowIqPalette
import com.example.design.LocalKnowIqTokens
import com.example.model.MatrixCell
import com.example.model.VisualPayload
import kotlinx.coroutines.delay

@Composable
fun MatrixCellTile(
    cell: MatrixCell?,
    modifier: Modifier = Modifier
) {
    val palette = LocalKnowIqPalette.current
    Surface(
        modifier = modifier.aspectRatio(1f),
        shape = RoundedCornerShape(12.dp),
        color = palette.surface,
        border = BorderStroke(1.5.dp, palette.border)
    ) {
        if (cell == null) {
            Box(contentAlignment = Alignment.Center, modifier = Modifier.background(palette.surfaceTint)) {
                Text("?", style = MaterialTheme.typography.titleLarge, color = palette.linkAccent)
            }
        } else {
            Canvas(modifier = Modifier.fillMaxSize().padding(6.dp)) {
                val color = when (cell.colorIndex % 3) {
                    0 -> KqViolet
                    1 -> Color(0xFF0E9F96)
                    else -> KqOrchid
                }
                val isOutline = cell.fill == "outline"
                val isStriped = cell.fill == "striped"
                val w = size.width
                val h = size.height
                val count = cell.count.coerceIn(1, 3)

                for (i in 0 until count) {
                    val cx = w * (i + 1f) / (count + 1f)
                    val cy = h * 0.5f
                    val r = (minOf(w, h) / (count + 1.6f)).coerceAtMost(w * 0.28f)

                    when (cell.shape) {
                        "circle" -> {
                            if (isOutline) {
                                drawCircle(color, radius = r, center = Offset(cx, cy), style = Stroke(4f))
                            } else {
                                drawCircle(color, radius = r, center = Offset(cx, cy))
                                if (isStriped) {
                                    drawLine(Color.White, Offset(cx - r * 0.7f, cy), Offset(cx + r * 0.7f, cy), strokeWidth = 3f)
                                }
                            }
                        }
                        "square" -> {
                            val tl = Offset(cx - r, cy - r)
                            val sz = Size(r * 2f, r * 2f)
                            if (isOutline) {
                                drawRect(color, topLeft = tl, size = sz, style = Stroke(4f))
                            } else {
                                drawRect(color, topLeft = tl, size = sz)
                                if (isStriped) {
                                    drawLine(Color.White, Offset(cx - r, cy), Offset(cx + r, cy), strokeWidth = 3f)
                                }
                            }
                        }
                        "diamond" -> {
                            val path = Path().apply {
                                moveTo(cx, cy - r)
                                lineTo(cx + r, cy)
                                lineTo(cx, cy + r)
                                lineTo(cx - r, cy)
                                close()
                            }
                            if (isOutline) drawPath(path, color, style = Stroke(4f))
                            else {
                                drawPath(path, color)
                                if (isStriped) drawLine(Color.White, Offset(cx - r * 0.6f, cy), Offset(cx + r * 0.6f, cy), strokeWidth = 3f)
                            }
                        }
                        else -> {
                            val path = Path().apply {
                                moveTo(cx, cy - r)
                                lineTo(cx + r, cy + r)
                                lineTo(cx - r, cy + r)
                                close()
                            }
                            if (isOutline) drawPath(path, color, style = Stroke(4f))
                            else {
                                drawPath(path, color)
                                if (isStriped) drawLine(Color.White, Offset(cx - r * 0.5f, cy + r * 0.3f), Offset(cx + r * 0.5f, cy + r * 0.3f), strokeWidth = 3f)
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun PolyominoCanvas(
    blocks: List<Pair<Int, Int>>,
    color: Color = KqViolet,
    modifier: Modifier = Modifier
) {
    Canvas(modifier = modifier) {
        val gridDim = 4f
        val cell = minOf(size.width, size.height) / gridDim
        val pad = cell * 0.1f
        blocks.forEach { (gx, gy) ->
            drawRoundRect(
                color = color,
                topLeft = Offset(gx * cell + pad, gy * cell + pad),
                size = Size(cell - pad * 2, cell - pad * 2),
                cornerRadius = CornerRadius(6f, 6f)
            )
        }
    }
}

@Composable
fun MemoryGridQuestionView(
    payload: VisualPayload.MemoryGridPayload,
    flashVisible: Boolean,
    selectedIndices: Set<Int>,
    locked: Boolean,
    onFinishFlash: () -> Unit,
    onToggleCell: (Int) -> Unit
) {
    val palette = LocalKnowIqPalette.current
    LaunchedEffect(payload, flashVisible) {
        if (flashVisible) {
            delay(payload.flashMillis)
            onFinishFlash()
        }
    }

    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
        Text(
            text = if (flashVisible) "Memorize the highlighted squares…" else "Now tap the ${payload.highlightedCells.size} squares you saw!",
            style = MaterialTheme.typography.labelLarge,
            color = if (flashVisible) KqViolet else palette.text
        )
        Spacer(Modifier.height(12.dp))
        val dim = payload.gridSize
        Column(
            verticalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier.width((dim * 64).dp)
        ) {
            for (r in 0 until dim) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    for (c in 0 until dim) {
                        val idx = r * dim + c
                        val isTargetLit = flashVisible && idx in payload.highlightedCells
                        val isPicked = !flashVisible && idx in selectedIndices
                        val bg = when {
                            isTargetLit -> KqLime
                            isPicked -> KqViolet
                            else -> palette.surfaceTint
                        }
                        Surface(
                            modifier = Modifier
                                .size(58.dp)
                                .clip(RoundedCornerShape(14.dp))
                                .clickable(enabled = !flashVisible && !locked) { onToggleCell(idx) }
                                .testTag("mem_cell_$idx"),
                            shape = RoundedCornerShape(14.dp),
                            color = bg,
                            border = BorderStroke(if (isPicked || isTargetLit) 2.5.dp else 1.5.dp, if (isTargetLit) KqNight else palette.border)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                if (isTargetLit || isPicked) {
                                    Icon(
                                        imageVector = Icons.Default.Check,
                                        contentDescription = "Selected square",
                                        tint = if (isTargetLit) KqNight else Color.White
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun SymbolSearchGridView(
    payload: VisualPayload.SymbolSearchPayload,
    selectedIndices: Set<Int>,
    locked: Boolean,
    onToggleCell: (Int) -> Unit
) {
    val palette = LocalKnowIqPalette.current
    val tokens = LocalKnowIqTokens.current

    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Target:", style = MaterialTheme.typography.titleMedium, color = palette.text)
            Spacer(Modifier.width(8.dp))
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = KqNight,
                modifier = Modifier.size(44.dp)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Text(payload.targetSymbol, fontSize = 24.sp, color = KqLime)
                }
            }
        }
        Spacer(Modifier.height(12.dp))
        val cols = 4
        val rows = (payload.gridSymbols.size + cols - 1) / cols
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            for (r in 0 until rows) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    for (c in 0 until cols) {
                        val idx = r * cols + c
                        val sym = payload.gridSymbols.getOrNull(idx) ?: ""
                        val picked = idx in selectedIndices
                        Surface(
                            modifier = Modifier
                                .size(tokens.minTouchTarget.coerceAtLeast(58.dp))
                                .clip(RoundedCornerShape(14.dp))
                                .clickable(enabled = !locked) { onToggleCell(idx) },
                            shape = RoundedCornerShape(14.dp),
                            color = if (picked) KqViolet else palette.surface,
                            border = BorderStroke(2.dp, if (picked) KqNight else palette.border)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Text(
                                    text = sym,
                                    fontSize = 24.sp,
                                    color = if (picked) Color.White else palette.text
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun OrderSequenceView(
    payload: VisualPayload.SequencePayload,
    selectedOrder: List<String>,
    locked: Boolean,
    onToggleToken: (String) -> Unit
) {
    val palette = LocalKnowIqPalette.current
    val tokens = LocalKnowIqTokens.current

    Column(modifier = Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Surface(
            shape = RoundedCornerShape(16.dp),
            color = palette.surfaceTint,
            border = BorderStroke(1.dp, palette.border),
            modifier = Modifier.fillMaxWidth()
        ) {
            Text(
                text = if (selectedOrder.isEmpty()) "Your order: (tap items below)" else "Your order: ${selectedOrder.joinToString(" → ")}",
                style = MaterialTheme.typography.titleMedium,
                color = palette.text,
                modifier = Modifier.padding(14.dp)
            )
        }

        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            payload.itemsToOrder.forEach { item ->
                val orderPos = selectedOrder.indexOf(item)
                val isSelected = orderPos >= 0
                Surface(
                    modifier = Modifier
                        .defaultMinSize(minWidth = tokens.minTouchTarget.coerceAtLeast(64.dp), minHeight = tokens.minTouchTarget.coerceAtLeast(54.dp))
                        .clip(RoundedCornerShape(14.dp))
                        .clickable(enabled = !locked) { onToggleToken(item) },
                    shape = RoundedCornerShape(14.dp),
                    color = if (isSelected) KqViolet else palette.surface,
                    border = BorderStroke(2.dp, if (isSelected) KqNight else palette.border)
                ) {
                    Box(contentAlignment = Alignment.Center, modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp)) {
                        Text(
                            text = if (isSelected) "${orderPos + 1}. $item" else item,
                            style = MaterialTheme.typography.titleMedium,
                            color = if (isSelected) Color.White else palette.text
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun PairsMatchView(
    payload: VisualPayload.PairsPayload,
    selectedPairs: Map<Int, Int>,
    locked: Boolean,
    onSelectPair: (Int, Int) -> Unit
) {
    val palette = LocalKnowIqPalette.current
    var activeLeft by remember { mutableStateOf<Int?>(null) }

    Column(verticalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
        Text(
            text = "Tap a left item, then tap its matching right partner:",
            style = MaterialTheme.typography.labelMedium,
            color = palette.mutedText
        )
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                payload.leftItems.forEachIndexed { idx, word ->
                    val pairedRight = selectedPairs[idx]
                    val isSelected = activeLeft == idx
                    Surface(
                        modifier = Modifier
                            .fillMaxWidth()
                            .defaultMinSize(minHeight = 52.dp)
                            .clip(RoundedCornerShape(14.dp))
                            .clickable(enabled = !locked) { activeLeft = idx },
                        shape = RoundedCornerShape(14.dp),
                        color = when {
                            isSelected -> KqViolet
                            pairedRight != null -> palette.surfaceTint
                            else -> palette.surface
                        },
                        border = BorderStroke(2.dp, if (isSelected) KqNight else palette.border)
                    ) {
                        Column(modifier = Modifier.padding(12.dp)) {
                            Text(word, style = MaterialTheme.typography.titleMedium, color = if (isSelected) Color.White else palette.text)
                            if (pairedRight != null) {
                                Text("→ ${payload.rightItems[pairedRight]}", style = MaterialTheme.typography.labelMedium, color = if (isSelected) KqLime else palette.linkAccent)
                            }
                        }
                    }
                }
            }
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                payload.rightItems.forEachIndexed { rIdx, word ->
                    val isMatched = selectedPairs.values.contains(rIdx)
                    Surface(
                        modifier = Modifier
                            .fillMaxWidth()
                            .defaultMinSize(minHeight = 52.dp)
                            .clip(RoundedCornerShape(14.dp))
                            .clickable(enabled = !locked && activeLeft != null) {
                                activeLeft?.let { lIdx ->
                                    onSelectPair(lIdx, rIdx)
                                    activeLeft = null
                                }
                            },
                        shape = RoundedCornerShape(14.dp),
                        color = if (isMatched) palette.surfaceTint else palette.surface,
                        border = BorderStroke(1.5.dp, palette.border)
                    ) {
                        Box(contentAlignment = Alignment.CenterStart, modifier = Modifier.padding(12.dp)) {
                            Text(word, style = MaterialTheme.typography.titleMedium, color = palette.text)
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun NumberPadInput(
    typedValue: String,
    locked: Boolean,
    onValueChange: (String) -> Unit
) {
    val palette = LocalKnowIqPalette.current
    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
        Surface(
            shape = RoundedCornerShape(16.dp),
            color = palette.surface,
            border = BorderStroke(2.dp, KqViolet),
            modifier = Modifier.fillMaxWidth()
        ) {
            Text(
                text = typedValue.ifEmpty { "Tap digits below" },
                style = MaterialTheme.typography.headlineMedium,
                color = if (typedValue.isEmpty()) palette.mutedText else palette.text,
                textAlign = TextAlign.Center,
                modifier = Modifier.padding(16.dp)
            )
        }
        Spacer(Modifier.height(10.dp))
        val rows = listOf(listOf("1", "2", "3"), listOf("4", "5", "6"), listOf("7", "8", "9"), listOf("C", "0", "⌫"))
        rows.forEach { r ->
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth().padding(vertical = 3.dp)) {
                r.forEach { key ->
                    Surface(
                        modifier = Modifier
                            .weight(1f)
                            .height(54.dp)
                            .clip(RoundedCornerShape(14.dp))
                            .clickable(enabled = !locked) {
                                when (key) {
                                    "C" -> onValueChange("")
                                    "⌫" -> if (typedValue.isNotEmpty()) onValueChange(typedValue.dropLast(1))
                                    else -> if (typedValue.length < 6) onValueChange(typedValue + key)
                                }
                            }
                            .testTag("numpad_$key"),
                        shape = RoundedCornerShape(14.dp),
                        color = palette.surfaceTint,
                        border = BorderStroke(2.dp, palette.border)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            if (key == "⌫") {
                                Icon(Icons.AutoMirrored.Filled.Backspace, contentDescription = "Backspace", tint = palette.text)
                            } else {
                                Text(key, style = MaterialTheme.typography.titleLarge, color = palette.text, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            }
        }
    }
}

/**
 * Contextual themed mini-prop visual strip tied to each task's Skin name and progress
 * (bridges, sprouts, spice scales, clocks, circuits, rockets, etc.) so puzzles feel deeply rooted in each world.
 */
@Composable
fun SkinInteractionHeader(
    skin: String,
    accent: Color,
    correctSoFar: Int,
    totalCount: Int,
    currentBeat: String,
    modifier: Modifier = Modifier
) {
    val palette = LocalKnowIqPalette.current
    val filledSegments = correctSoFar.coerceAtLeast(1).coerceAtMost(5)
    val motifSymbol = when {
        skin.contains("Plant", true) || skin.contains("Sprout", true) || skin.contains("Seed", true) -> "🌱"
        skin.contains("Bee", true) -> "🐝"
        skin.contains("Bridge", true) || skin.contains("Flow", true) || skin.contains("Boat", true) -> "🌉"
        skin.contains("Word", true) || skin.contains("Story", true) || skin.contains("Library", true) -> "📖"
        skin.contains("Scale", true) || skin.contains("Coin", true) || skin.contains("Change", true) -> "⚖️"
        skin.contains("Clock", true) || skin.contains("Time", true) -> "🕰️"
        skin.contains("Flag", true) || skin.contains("Map", true) || skin.contains("Passport", true) -> "🧭"
        skin.contains("Robot", true) || skin.contains("Circuit", true) || skin.contains("Code", true) -> "🤖"
        skin.contains("Rocket", true) || skin.contains("Orbit", true) || skin.contains("Star", true) -> "🚀"
        skin.contains("Camo", true) || skin.contains("Safari", true) || skin.contains("Footprint", true) -> "🦜"
        else -> "✨"
    }

    Surface(
        shape = RoundedCornerShape(16.dp),
        color = KqNight,
        border = BorderStroke(1.5.dp, accent),
        modifier = modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                Text(motifSymbol, fontSize = 20.sp)
                Spacer(Modifier.width(8.dp))
                Column {
                    Text(
                        text = "$skin · $currentBeat",
                        style = MaterialTheme.typography.labelLarge,
                        color = KqLime
                    )
                    Text(
                        text = "$correctSoFar/$totalCount milestones lit",
                        style = MaterialTheme.typography.labelSmall,
                        color = Color.White.copy(alpha = 0.8f)
                    )
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                repeat(5) { idx ->
                    Box(
                        modifier = Modifier
                            .size(width = 16.dp, height = 8.dp)
                            .clip(RoundedCornerShape(999.dp))
                            .background(if (idx < filledSegments) KqLime else palette.border.copy(alpha = 0.45f))
                    )
                }
            }
        }
    }
}
