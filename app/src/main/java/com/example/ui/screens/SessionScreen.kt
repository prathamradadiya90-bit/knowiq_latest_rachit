package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.slideInVertically
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.VolumeUp
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Flag
import androidx.compose.material.icons.filled.HelpOutline
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Lightbulb
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Timer
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import java.util.Locale
import kotlinx.coroutines.delay
import com.example.data.StringsI18n
import com.example.design.KqAmber
import com.example.design.KqButton
import com.example.design.KqButtonVariant
import com.example.design.KqCard
import com.example.design.KqDisclaimerBanner
import com.example.design.KqLime
import com.example.design.KqNight
import com.example.design.KqProgressBar
import com.example.design.KqTag
import com.example.design.KqViolet
import com.example.design.LocalKnowIqPalette
import com.example.design.LocalKnowIqTokens
import com.example.engine.ShareCardGenerator
import com.example.mascot.GuideExpression
import com.example.mascot.Quo
import com.example.mascot.QuoExpression
import com.example.mascot.WorldGuideMascot
import com.example.model.QuestionType
import com.example.model.SessionMode
import com.example.model.ShareTemplate
import com.example.model.VisualPayload
import com.example.ui.state.ActiveSessionState
import com.example.ui.state.KnowIqUiState
import com.example.ui.state.KnowIqViewModel
import com.example.ui.state.SessionSummaryState

@Composable
fun SessionScreen(
    state: KnowIqUiState,
    session: ActiveSessionState,
    viewModel: KnowIqViewModel
) {
    val palette = LocalKnowIqPalette.current
    val tokens = LocalKnowIqTokens.current
    val copy = StringsI18n.get(state.profile.language)

    var showExitConfirm by remember { mutableStateOf(false) }
    var showWhyDialog by remember { mutableStateOf(false) }
    var showReportDialog by remember { mutableStateOf(false) }

    BackHandler {
        if (session.summary != null) {
            viewModel.closeSession()
        } else {
            showExitConfirm = true
        }
    }

    if (showExitConfirm) {
        AlertDialog(
            onDismissRequest = { showExitConfirm = false },
            title = { Text("Pause session?") },
            text = { Text("Your completed answers and progress so far are saved safely.") },
            confirmButton = {
                TextButton(onClick = {
                    showExitConfirm = false
                    viewModel.closeSession()
                }) { Text("Leave for now") }
            },
            dismissButton = {
                TextButton(onClick = { showExitConfirm = false }) { Text("Keep going") }
            }
        )
    }

    if (showReportDialog) {
        AlertDialog(
            onDismissRequest = { showReportDialog = false },
            title = { Text("Report this question") },
            text = { Text("Thank you! We attach the question ID and seed (${session.currentQuestion?.generator?.seed ?: 0}) so our team can inspect it.") },
            confirmButton = {
                TextButton(onClick = {
                    showReportDialog = false
                    viewModel.reportCurrentQuestion("Unclear or possible issue")
                }) { Text("Send Report") }
            },
            dismissButton = {
                TextButton(onClick = { showReportDialog = false }) { Text("Cancel") }
            }
        )
    }

    val summary = session.summary
    if (summary != null) {
        SessionSummaryScreen(
            state = state,
            summary = summary,
            onDone = { viewModel.closeSession() }
        )
        return
    }

    val limitSec = session.challengeTimeLimitSec ?: 90
    var remainingChallengeSec by remember(session.sessionId) { mutableIntStateOf(limitSec) }
    LaunchedEffect(session.sessionId, session.isChallengeSession) {
        if (!session.isChallengeSession) return@LaunchedEffect
        while (true) {
            val elapsedSec = ((System.currentTimeMillis() - session.sessionStartTimeMs) / 1000L).toInt()
            val rem = (limitSec - elapsedSec).coerceAtLeast(0)
            remainingChallengeSec = rem
            if (rem == 0) {
                viewModel.finishTimedChallengeEarly()
                break
            }
            delay(250L)
        }
    }

    val q = session.currentQuestion ?: return
    if (showWhyDialog) {
        AlertDialog(
            onDismissRequest = { showWhyDialog = false },
            title = { Text("Why this question?") },
            text = {
                Text("${q.choiceReason}\n\nArea: ${q.area.title} (${q.area.focusHint})\nNo hidden rating numbers are shown.")
            },
            confirmButton = {
                TextButton(onClick = { showWhyDialog = false }) { Text("Got it") }
            }
        )
    }

    val canSubmit = when (q.type) {
        QuestionType.NUMBER_INPUT -> session.typedNumber.isNotBlank()
        QuestionType.MEMORY_GRID -> !session.memoryFlashVisible && session.selectedGridIndices.isNotEmpty()
        QuestionType.SYMBOL_SEARCH -> session.selectedGridIndices.isNotEmpty()
        QuestionType.ORDER_SEQUENCE -> {
            val payload = q.visualPayload as? VisualPayload.SequencePayload
            session.selectedOrderList.size == (payload?.expectedOrder?.size ?: 1)
        }
        QuestionType.PAIRS_MATCH -> {
            val payload = q.visualPayload as? VisualPayload.PairsPayload
            session.selectedPairs.size == (payload?.leftItems?.size ?: 1)
        }
        else -> session.selectedMcqIndex != null
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.background)
            .safeDrawingPadding(),
        contentAlignment = Alignment.TopCenter
    ) {
        Column(
            modifier = Modifier
                .widthIn(max = 560.dp)
                .fillMaxSize()
        ) {
            // Clean Duolingo-style Top Bar: Close, Glossy Progress Bar, Boss Meter / Bolts
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 12.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(
                    onClick = { showExitConfirm = true },
                    modifier = Modifier.minimumInteractiveComponentSize().testTag("session_close_btn")
                ) {
                    Icon(Icons.Default.Close, contentDescription = "Close session", tint = palette.text)
                }
                KqProgressBar(
                    progress = session.progressFraction,
                    fillColor = if (session.isBossSession) KqAmber else KqLime,
                    trackColor = palette.surfaceTint,
                    height = 16.dp,
                    modifier = Modifier.weight(1f)
                )
                Spacer(Modifier.width(10.dp))
                if (session.isChallengeSession) {
                    val urgent = remainingChallengeSec <= 15
                    Surface(
                        shape = RoundedCornerShape(999.dp),
                        color = if (urgent) Color(0xFFB71C1C) else KqNight,
                        border = BorderStroke(1.5.dp, if (urgent) KqAmber else KqLime),
                        modifier = Modifier.testTag("challenge_timer_pill")
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Default.Timer, contentDescription = "Challenge timer", tint = KqLime, modifier = Modifier.size(15.dp))
                            Spacer(Modifier.width(4.dp))
                            Text(
                                text = String.format(Locale.US, "%02d:%02d", remainingChallengeSec / 60, remainingChallengeSec % 60),
                                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Black),
                                color = KqLime
                            )
                        }
                    }
                } else if (session.isBossSession) {
                    Surface(
                        shape = RoundedCornerShape(999.dp),
                        color = KqNight,
                        border = BorderStroke(1.5.dp, KqLime)
                    ) {
                        Text(
                            text = "Boss ${session.bossMeterCorrect}/${session.questions.size}",
                            style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Black),
                            color = KqLime,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                        )
                    }
                } else if (!state.effectiveAgeMode.isUnder13) {
                    Surface(
                        shape = RoundedCornerShape(999.dp),
                        color = palette.surfaceTint,
                        border = BorderStroke(1.dp, palette.border)
                    ) {
                        Row(modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp), verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Default.Favorite, contentDescription = "Bolts", tint = KqViolet, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("${state.gameProgress.energyBolts}", style = MaterialTheme.typography.labelLarge, color = palette.text)
                        }
                    }
                }
            }

            // World Skin + Scene Intro Banner + Contextual Prop Strip
            if (session.taskSkin != null) {
                val accent = session.worldAccentHex?.let { Color(it) } ?: KqViolet
                if (session.showIntroBanner && session.currentIndex == 0) {
                    KqCard(
                        containerColor = KqNight,
                        borderColor = accent,
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp)
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            WorldGuideMascot(
                                chapterId = session.worldId ?: "C01",
                                expression = GuideExpression.CHEER,
                                size = 56.dp
                            )
                            Spacer(Modifier.width(10.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text("${session.taskSkin} · ${session.twist?.label ?: ""}", style = MaterialTheme.typography.titleMedium, color = KqLime)
                                Text(
                                    text = "${session.worldGuideName ?: "Guide"}: ${session.twist?.description ?: "Answer calmly step by step."}",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = Color.White.copy(alpha = 0.88f)
                                )
                            }
                            TextButton(onClick = { viewModel.dismissTaskIntroBanner() }) {
                                Text("Skip", color = KqLime)
                            }
                        }
                    }
                } else {
                    SkinInteractionHeader(
                        skin = session.taskSkin,
                        accent = accent,
                        correctSoFar = session.correctCount,
                        totalCount = session.questions.size,
                        currentBeat = session.currentBeat,
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp)
                    )
                }
            }

            // Question Area
            Column(
                modifier = Modifier
                    .weight(1f)
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 20.dp, vertical = 8.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                        KqTag(text = if (tokens.simpleLayout) q.area.littleTitle else q.area.shortTitle)
                        if (q.scenarioCategory != null) {
                            KqTag(text = q.scenarioCategory.label, containerColor = KqNight, contentColor = KqLime)
                        }
                    }
                    Row {
                        IconButton(onClick = { viewModel.speakCurrentQuestion() }) {
                            Icon(Icons.AutoMirrored.Filled.VolumeUp, contentDescription = "Read question aloud", tint = palette.linkAccent)
                        }
                        IconButton(onClick = { showWhyDialog = true }) {
                            Icon(Icons.Default.HelpOutline, contentDescription = "Why this question?", tint = palette.mutedText)
                        }
                        IconButton(onClick = { showReportDialog = true }) {
                            Icon(Icons.Default.Flag, contentDescription = "Report this question", tint = palette.mutedText)
                        }
                    }
                }

                if (session.currentCombo >= 2) {
                    Surface(
                        shape = RoundedCornerShape(999.dp),
                        color = KqNight,
                        border = BorderStroke(1.5.dp, KqLime),
                        modifier = Modifier.testTag("session_combo_pill")
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 5.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Default.LocalFireDepartment, contentDescription = null, tint = KqLime, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text(
                                text = "${session.currentCombo}x STREAK",
                                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Black),
                                color = KqLime
                            )
                        }
                    }
                }

                Text(
                    text = q.stem,
                    style = MaterialTheme.typography.titleLarge,
                    color = palette.text
                )

                if (session.hintRevealedCount > 0) {
                    KqCard(containerColor = palette.surfaceTint, borderColor = KqViolet) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Default.Lightbulb, contentDescription = null, tint = KqViolet, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Hint", style = MaterialTheme.typography.labelLarge, color = palette.linkAccent)
                        }
                        Spacer(Modifier.height(4.dp))
                        q.hints.take(session.hintRevealedCount).forEach { h ->
                            Text("• $h", style = MaterialTheme.typography.bodyMedium, color = palette.text)
                        }
                    }
                }

                when (q.type) {
                    QuestionType.PATTERN_MATRIX -> {
                        val grid = q.visualPayload as? VisualPayload.MatrixGrid
                        val optVisuals = q.optionVisuals
                        if (grid != null) {
                            Column(
                                verticalArrangement = Arrangement.spacedBy(6.dp),
                                modifier = Modifier.width(234.dp).align(Alignment.CenterHorizontally)
                            ) {
                                for (r in 0..2) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                        for (c in 0..2) {
                                            MatrixCellTile(grid.cells[r * 3 + c], modifier = Modifier.weight(1f))
                                        }
                                    }
                                }
                            }
                        }
                        if (optVisuals != null) {
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                optVisuals.optionCells.forEachIndexed { idx, cell ->
                                    val chosen = session.selectedMcqIndex == idx
                                    Surface(
                                        modifier = Modifier
                                            .weight(1f)
                                            .clip(RoundedCornerShape(14.dp))
                                            .clickable(enabled = session.feedback == null) { viewModel.selectMcqOption(idx) },
                                        shape = RoundedCornerShape(14.dp),
                                        color = if (chosen) palette.surfaceTint else palette.surface,
                                        border = BorderStroke(if (chosen) 3.dp else 1.5.dp, if (chosen) KqViolet else palette.border)
                                    ) {
                                        Box(modifier = Modifier.padding(6.dp)) {
                                            MatrixCellTile(cell, modifier = Modifier.fillMaxWidth())
                                        }
                                    }
                                }
                            }
                        }
                    }

                    QuestionType.ROTATION_CHOICE -> {
                        val rot = q.visualPayload as? VisualPayload.PolyominoRotation
                        if (rot != null) {
                            KqCard(modifier = Modifier.align(Alignment.CenterHorizontally)) {
                                Text("Target shape:", style = MaterialTheme.typography.labelMedium, color = palette.mutedText)
                                Spacer(Modifier.height(6.dp))
                                PolyominoCanvas(blocks = rot.targetShape, modifier = Modifier.size(104.dp))
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                                rot.optionShapes.forEachIndexed { idx, shape ->
                                    val chosen = session.selectedMcqIndex == idx
                                    Surface(
                                        modifier = Modifier
                                            .weight(1f)
                                            .clip(RoundedCornerShape(14.dp))
                                            .clickable(enabled = session.feedback == null) { viewModel.selectMcqOption(idx) },
                                        shape = RoundedCornerShape(14.dp),
                                        color = if (chosen) palette.surfaceTint else palette.surface,
                                        border = BorderStroke(if (chosen) 3.dp else 1.5.dp, if (chosen) KqViolet else palette.border)
                                    ) {
                                        Column(
                                            horizontalAlignment = Alignment.CenterHorizontally,
                                            modifier = Modifier.padding(8.dp)
                                        ) {
                                            PolyominoCanvas(blocks = shape, modifier = Modifier.size(64.dp))
                                            Text(listOf("A", "B", "C", "D")[idx], style = MaterialTheme.typography.labelMedium, color = palette.text)
                                        }
                                    }
                                }
                            }
                        }
                    }

                    QuestionType.MEMORY_GRID -> {
                        val mem = q.visualPayload as? VisualPayload.MemoryGridPayload
                        if (mem != null) {
                            MemoryGridQuestionView(
                                payload = mem,
                                flashVisible = session.memoryFlashVisible,
                                selectedIndices = session.selectedGridIndices,
                                locked = session.feedback != null,
                                onFinishFlash = { viewModel.finishMemoryFlash() },
                                onToggleCell = { viewModel.toggleGridCell(it) }
                            )
                        }
                    }

                    QuestionType.SYMBOL_SEARCH -> {
                        val sym = q.visualPayload as? VisualPayload.SymbolSearchPayload
                        if (sym != null) {
                            SymbolSearchGridView(
                                payload = sym,
                                selectedIndices = session.selectedGridIndices,
                                locked = session.feedback != null,
                                onToggleCell = { viewModel.toggleGridCell(it) }
                            )
                        }
                    }

                    QuestionType.ORDER_SEQUENCE -> {
                        val seq = q.visualPayload as? VisualPayload.SequencePayload
                        if (seq != null) {
                            OrderSequenceView(
                                payload = seq,
                                selectedOrder = session.selectedOrderList,
                                locked = session.feedback != null,
                                onToggleToken = { viewModel.toggleOrderToken(it) }
                            )
                        }
                    }

                    QuestionType.PAIRS_MATCH -> {
                        val pairs = q.visualPayload as? VisualPayload.PairsPayload
                        if (pairs != null) {
                            PairsMatchView(
                                payload = pairs,
                                selectedPairs = session.selectedPairs,
                                locked = session.feedback != null,
                                onSelectPair = { l, r -> viewModel.selectPairMatch(l, r) }
                            )
                        }
                    }

                    QuestionType.NUMBER_INPUT -> {
                        NumberPadInput(
                            typedValue = session.typedNumber,
                            locked = session.feedback != null,
                            onValueChange = { viewModel.updateTypedNumber(it) }
                        )
                    }

                    else -> {
                        // Tactile 3D keycap answer tiles with A/B/C/D badges
                        val keyBadges = listOf("A", "B", "C", "D")
                        q.options.forEachIndexed { idx, opt ->
                            val chosen = session.selectedMcqIndex == idx
                            val isAnswerRevealed = session.feedback != null && idx == q.correctIndex
                            val bg = when {
                                isAnswerRevealed -> Color(0xFFEFFCA8)
                                chosen -> palette.surfaceTint
                                else -> palette.surface
                            }
                            val border = when {
                                isAnswerRevealed -> KqNight
                                chosen -> KqViolet
                                else -> palette.border
                            }
                            KqCard(
                                containerColor = bg,
                                borderColor = border,
                                lipColor = border,
                                onClick = if (session.feedback == null) {
                                    { viewModel.selectMcqOption(idx) }
                                } else null,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .defaultMinSize(minHeight = tokens.minTouchTarget.coerceAtLeast(58.dp))
                                    .testTag("answer_option_$idx")
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Surface(
                                        shape = RoundedCornerShape(10.dp),
                                        color = if (chosen) KqViolet else palette.surfaceTint,
                                        border = BorderStroke(1.dp, if (chosen) KqViolet else palette.border),
                                        modifier = Modifier.size(32.dp)
                                    ) {
                                        Box(contentAlignment = Alignment.Center) {
                                            Text(
                                                text = keyBadges.getOrElse(idx) { "${idx + 1}" },
                                                style = MaterialTheme.typography.labelLarge,
                                                color = if (chosen) Color.White else palette.text
                                            )
                                        }
                                    }
                                    Spacer(Modifier.width(12.dp))
                                    Text(
                                        text = opt,
                                        style = MaterialTheme.typography.titleMedium,
                                        color = if (isAnswerRevealed) KqNight else palette.text,
                                        modifier = Modifier.weight(1f)
                                    )
                                    if (chosen || isAnswerRevealed) {
                                        Icon(
                                            Icons.Default.CheckCircle,
                                            contentDescription = "Selected",
                                            tint = if (isAnswerRevealed) KqNight else KqViolet
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // Bottom Action / 3D Feedback Drawer
            val fb = session.feedback
            if (fb == null) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .navigationBarsPadding()
                        .padding(horizontal = 20.dp, vertical = 12.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    val hasMoreHints = session.hintRevealedCount < q.hints.size
                    if (tokens.leftHandReach) {
                        KqButton(
                            text = copy.checkAnswer,
                            onClick = { viewModel.submitAnswer() },
                            enabled = canSubmit,
                            modifier = Modifier.weight(1f),
                            testTag = "session_check_btn"
                        )
                        if (hasMoreHints) {
                            KqButton(
                                text = "Hint",
                                onClick = { viewModel.revealNextHint() },
                                variant = KqButtonVariant.SECONDARY
                            )
                        }
                    } else {
                        if (hasMoreHints) {
                            KqButton(
                                text = "Hint (${session.hintRevealedCount}/${q.hints.size})",
                                onClick = { viewModel.revealNextHint() },
                                variant = KqButtonVariant.SECONDARY
                            )
                        }
                        KqButton(
                            text = copy.checkAnswer,
                            onClick = { viewModel.submitAnswer() },
                            enabled = canSubmit,
                            modifier = Modifier.weight(1f),
                            testTag = "session_check_btn"
                        )
                    }
                }
            } else {
                AnimatedVisibility(
                    visible = true,
                    enter = slideInVertically { it / 2 }
                ) {
                    val sheetBg = if (fb.isCorrect) KqLime else palette.amberSurface
                    val sheetFg = if (fb.isCorrect) KqNight else palette.text
                    Surface(
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp),
                        color = sheetBg,
                        border = BorderStroke(2.dp, if (fb.isCorrect) KqNight else KqAmber)
                    ) {
                        Column(
                            modifier = Modifier
                                .navigationBarsPadding()
                                .padding(20.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Quo(
                                    expression = if (fb.isCorrect) QuoExpression.CORRECT else QuoExpression.ENCOURAGE,
                                    size = 64.dp
                                )
                                Spacer(Modifier.width(12.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Icon(
                                            imageVector = if (fb.isCorrect) Icons.Default.CheckCircle else Icons.Default.Info,
                                            contentDescription = null,
                                            tint = sheetFg,
                                            modifier = Modifier.size(20.dp)
                                        )
                                        Spacer(Modifier.width(6.dp))
                                        Text(
                                            text = fb.title,
                                            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Black),
                                            color = sheetFg
                                        )
                                    }
                                    if (!fb.isCorrect) {
                                        Text(
                                            text = "Answer: ${fb.correctAnswerText}",
                                            style = MaterialTheme.typography.labelLarge,
                                            color = sheetFg
                                        )
                                    }
                                }
                            }
                            fb.steps.forEach { stepLine ->
                                Text("• $stepLine", style = MaterialTheme.typography.bodyMedium, color = sheetFg)
                            }
                            if (!fb.isCorrect) {
                                Text(
                                    text = copy.wrongAnswerReassure,
                                    style = MaterialTheme.typography.labelMedium,
                                    color = sheetFg.copy(alpha = 0.85f)
                                )
                            }
                            KqButton(
                                text = copy.continueText,
                                onClick = { viewModel.nextQuestionOrFinish() },
                                testTag = "session_continue_btn"
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun SessionSummaryScreen(
    state: KnowIqUiState,
    summary: SessionSummaryState,
    onDone: () -> Unit
) {
    val palette = LocalKnowIqPalette.current
    val context = LocalContext.current
    val copy = StringsI18n.get(state.profile.language)
    val isChild = state.effectiveAgeMode.isUnder13
    val accuracyPct = if (summary.totalQuestions > 0) (summary.correctCount * 100) / summary.totalQuestions else 0

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.background)
            .safeDrawingPadding(),
        contentAlignment = Alignment.TopCenter
    ) {
        Column(
            modifier = Modifier
                .widthIn(max = 560.dp)
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Quo(
                expression = if (summary.milestoneTitle != null) QuoExpression.PROUD else QuoExpression.CELEBRATE,
                size = 132.dp
            )
            Text(
                text = if (summary.isStarterCheck) copy.starterProfileTitle else "Session Complete!",
                style = MaterialTheme.typography.headlineMedium,
                color = palette.text,
                textAlign = TextAlign.Center
            )

            if (summary.isStarterCheck) {
                Text(
                    text = "This is your starting line. Let's see how far you move.",
                    style = MaterialTheme.typography.bodyLarge,
                    color = palette.mutedText,
                    textAlign = TextAlign.Center
                )
                KqDisclaimerBanner(text = copy.disclaimer)
                summary.starterResults.values.forEach { areaProg ->
                    KqCard(modifier = Modifier.fillMaxWidth()) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(areaProg.area.title, style = MaterialTheme.typography.titleMedium, color = palette.text)
                                Text("Level ${areaProg.starterLevel.coerceAtLeast(1)} / 5", style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                            }
                            KqTag(
                                text = areaProg.statusLabel,
                                containerColor = if (areaProg.statusLabel == "Strong") KqLime else palette.surfaceTint,
                                contentColor = if (areaProg.statusLabel == "Strong") KqNight else palette.text
                            )
                        }
                    }
                }
            } else {
                if (summary.goldenPageRestoredWorld != null) {
                    KqCard(containerColor = KqLime, borderColor = KqNight, modifier = Modifier.fillMaxWidth()) {
                        Text(
                            text = "Golden Page Restored: ${summary.goldenPageRestoredWorld}!",
                            style = MaterialTheme.typography.titleLarge,
                            color = KqNight
                        )
                        Text("Added to your Trophy Room & Fun Fact Book!", style = MaterialTheme.typography.bodyMedium, color = KqNight)
                    }
                }

                val room = summary.challengeRoom
                if (room != null) {
                    KqCard(
                        containerColor = KqNight,
                        borderColor = KqLime,
                        modifier = Modifier.fillMaxWidth().testTag("duel_result_podium")
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Default.EmojiEvents, contentDescription = null, tint = KqLime, modifier = Modifier.size(26.dp))
                            Spacer(Modifier.width(8.dp))
                            Text(
                                text = if (!room.winnerName.isNullOrBlank()) "Winner (Solved 1st): ${room.winnerName}" else "Code ${room.roomCode} · Waiting for friend...",
                                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Black),
                                color = KqLime
                            )
                        }
                        Spacer(Modifier.height(10.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = Color.White.copy(alpha = 0.08f),
                                modifier = Modifier.weight(1f)
                            ) {
                                Column(modifier = Modifier.padding(10.dp)) {
                                    Text(room.hostName, style = MaterialTheme.typography.labelLarge, color = Color.White)
                                    Text("${room.hostCorrect}/${room.questionCount} · ${room.hostScore} pts", style = MaterialTheme.typography.bodyMedium, color = KqLime)
                                    Text("${String.format(Locale.US, "%.1f", room.hostElapsedMs / 1000.0)}s", style = MaterialTheme.typography.labelSmall, color = Color.White.copy(alpha = 0.75f))
                                }
                            }
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = Color.White.copy(alpha = 0.08f),
                                modifier = Modifier.weight(1f)
                            ) {
                                Column(modifier = Modifier.padding(10.dp)) {
                                    Text(room.guestName ?: "Challenger", style = MaterialTheme.typography.labelLarge, color = Color.White)
                                    if (room.guestFinished) {
                                        Text("${room.guestCorrect}/${room.questionCount} · ${room.guestScore} pts", style = MaterialTheme.typography.bodyMedium, color = KqLime)
                                        Text("${String.format(Locale.US, "%.1f", room.guestElapsedMs / 1000.0)}s", style = MaterialTheme.typography.labelSmall, color = Color.White.copy(alpha = 0.75f))
                                    } else {
                                        Text("Racing...", style = MaterialTheme.typography.bodyMedium, color = Color.White.copy(alpha = 0.7f))
                                    }
                                }
                            }
                        }
                    }
                }

                if (summary.starsEarned > 0) {
                    KqCard(containerColor = palette.surfaceTint, borderColor = KqViolet, modifier = Modifier.fillMaxWidth()) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Column {
                                Text(
                                    text = "${"★".repeat(summary.starsEarned)}${"☆".repeat(3 - summary.starsEarned)}  ${summary.taskSkin ?: if (summary.mode == SessionMode.SHARE_CHALLENGE) "Speed Duel" else "Quest Cleared"}",
                                    style = MaterialTheme.typography.titleLarge,
                                    color = palette.text
                                )
                                Text(
                                    text = "+${summary.sparksEarned} Sparks" + if (summary.boltRefunded) " · +1 Bolt refunded!" else "",
                                    style = MaterialTheme.typography.labelLarge,
                                    color = palette.linkAccent
                                )
                            }
                            if (summary.worldTitle != null) {
                                KqTag(text = summary.worldTitle, containerColor = KqNight, contentColor = KqLime)
                            }
                        }
                    }
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    KqCard(modifier = Modifier.weight(1f), containerColor = KqNight) {
                        Text("Accuracy", style = MaterialTheme.typography.labelSmall, color = Color.White.copy(alpha = 0.8f))
                        Text("$accuracyPct%", style = MaterialTheme.typography.titleLarge, color = KqLime)
                    }
                    KqCard(modifier = Modifier.weight(1f), containerColor = KqNight) {
                        Text("Time", style = MaterialTheme.typography.labelSmall, color = Color.White.copy(alpha = 0.8f))
                        Text("${(summary.elapsedMillis / 1000L).coerceAtLeast(1)}s", style = MaterialTheme.typography.titleLarge, color = KqLime)
                    }
                    KqCard(modifier = Modifier.weight(1f), containerColor = KqNight) {
                        Text("Combo", style = MaterialTheme.typography.labelSmall, color = Color.White.copy(alpha = 0.8f))
                        Text("${summary.bestCombo}x", style = MaterialTheme.typography.titleLarge, color = KqLime)
                    }
                    KqCard(modifier = Modifier.weight(1f), containerColor = KqNight) {
                        Text(if (isChild) "Hints" else "XP", style = MaterialTheme.typography.labelSmall, color = Color.White.copy(alpha = 0.8f))
                        Text(if (isChild) "${summary.totalHintsUsed}" else "+${summary.xpGained}", style = MaterialTheme.typography.titleLarge, color = KqLime)
                    }
                }

                if (summary.funFact != null) {
                    KqCard(modifier = Modifier.fillMaxWidth(), borderColor = KqViolet) {
                        KqTag(text = "FUN FACT COLLECTED", containerColor = KqLime, contentColor = KqNight)
                        Spacer(Modifier.height(6.dp))
                        Text(summary.funFact.fact, style = MaterialTheme.typography.bodyLarge, color = palette.text)
                        Spacer(Modifier.height(4.dp))
                        Text("Source: ${summary.funFact.sourceNote}", style = MaterialTheme.typography.labelMedium, color = palette.mutedText)
                    }
                }

                if (summary.milestoneTitle != null) {
                    KqCard(containerColor = KqLime, borderColor = KqNight, modifier = Modifier.fillMaxWidth()) {
                        Text("Milestone Unlocked: ${summary.milestoneTitle}!", style = MaterialTheme.typography.titleMedium, color = KqNight)
                    }
                }

                KqCard(modifier = Modifier.fillMaxWidth()) {
                    Text("Areas Practised", style = MaterialTheme.typography.titleMedium, color = palette.text)
                    Spacer(Modifier.height(6.dp))
                    Text(summary.areasPractised.joinToString(" · ") { it.shortTitle }, style = MaterialTheme.typography.bodyMedium, color = palette.mutedText)
                    Spacer(Modifier.height(6.dp))
                    Text("Smart revision queued: ${summary.nextReviewCount} concepts scheduled for upcoming days.", style = MaterialTheme.typography.labelMedium, color = palette.linkAccent)
                }

                if (!isChild) {
                    KqButton(
                        text = if (summary.mode == SessionMode.DAILY_PUZZLE) "Share Spoiler-Free Puzzle Card" else "Share Achievement Card",
                        variant = KqButtonVariant.SECONDARY,
                        leadingIcon = Icons.Default.Share,
                        onClick = {
                            val tmpl = if (summary.mode == SessionMode.DAILY_PUZZLE) ShareTemplate.DAILY_PUZZLE else ShareTemplate.STREAK_FLAME
                            ShareCardGenerator.shareCard(
                                context = context,
                                template = tmpl,
                                headlineStat = if (summary.mode == SessionMode.DAILY_PUZZLE) "$accuracyPct%" else "${summary.streakAfter} Days",
                                detailLine = if (summary.mode == SessionMode.DAILY_PUZZLE) "Daily KnowIQ Puzzle" else "Daily cognitive rhythm",
                                nickname = state.profile.nickname
                            )
                        }
                    )
                }
            }

            KqButton(
                text = "Back to Home",
                onClick = onDone,
                testTag = "summary_done_btn"
            )
        }
    }
}
