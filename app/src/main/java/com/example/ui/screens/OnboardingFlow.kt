package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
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
import androidx.compose.material.icons.filled.AccountCircle
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.BusinessCenter
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Explore
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Language
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Public
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.Work
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.StringsI18n
import com.example.design.KqButton
import com.example.design.KqButtonVariant
import com.example.design.KqCard
import com.example.design.KqChip
import com.example.design.KqDisclaimerBanner
import com.example.design.KqLime
import com.example.design.KqNight
import com.example.design.KqProgressBar
import com.example.design.KqTag
import com.example.design.KqToggleRow
import com.example.design.KqTopBar
import com.example.design.KqViolet
import com.example.design.LocalKnowIqPalette
import com.example.mascot.InfinitePathQuoRunner
import com.example.mascot.Quo
import com.example.mascot.QuoExpression
import com.example.mascot.QuoSpeechBubble
import com.example.model.AgeInference
import com.example.model.AppLanguage
import com.example.model.OccupationRole
import com.example.model.SessionMode
import com.example.ui.state.KnowIqUiState
import com.example.ui.state.KnowIqViewModel
import kotlinx.coroutines.delay

enum class OnboardingStep {
    SPLASH,
    WELCOME,
    NAME_COUNTRY_EMAIL,
    LANGUAGE,
    OCCUPATION,
    DAILY_TIME,
    BASIC_TEST,
    IMPROVEMENT_SECTOR
}

private data class SimpleStarterQuestion(
    val sector: String,
    val prompt: String,
    val options: List<String>,
    val correctIndex: Int,
    val hintText: String
)

private val starterMiniQuestions = listOf(
    SimpleStarterQuestion(
        sector = "Number Pattern",
        prompt = "2,  4,  6,  ?",
        options = listOf("8", "7", "10", "5"),
        correctIndex = 0,
        hintText = "Add 2 each step: 6 + 2 = 8."
    ),
    SimpleStarterQuestion(
        sector = "Visual Spot",
        prompt = "Pick the odd one out:\n🍎   🍌   🥕   🍇",
        options = listOf("🥕 Carrot", "🍎 Apple", "🍌 Banana", "🍇 Grapes"),
        correctIndex = 0,
        hintText = "Carrot is a vegetable; the others are fruits."
    ),
    SimpleStarterQuestion(
        sector = "Word Match",
        prompt = "Day : Sun  ::  Night : ?",
        options = listOf("🌙 Moon", "☀️ Sun", "🌧️ Rain", "🌳 Tree"),
        correctIndex = 0,
        hintText = "The Moon shines in the night sky."
    )
)

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun OnboardingFlow(
    state: KnowIqUiState,
    viewModel: KnowIqViewModel,
    onFinishToHome: () -> Unit,
    skipSplashForTest: Boolean = false
) {
    val palette = LocalKnowIqPalette.current
    val context = LocalContext.current
    val copy = StringsI18n.get(state.profile.language)

    var step by remember { mutableStateOf(if (skipSplashForTest) OnboardingStep.WELCOME else OnboardingStep.SPLASH) }
    var nameInput by remember { mutableStateOf(if (state.profile.nickname == "Explorer") "" else state.profile.nickname) }
    var countryInput by remember { mutableStateOf(state.profile.country.ifBlank { "India" }) }
    var emailInput by remember { mutableStateOf(state.profile.accountEmail.orEmpty()) }
    var roleSelected by remember { mutableStateOf<OccupationRole?>(null) }
    var customRoleInput by remember { mutableStateOf(state.profile.occupationCustom) }

    var basicIndex by remember { mutableIntStateOf(0) }
    var basicSelected by remember { mutableStateOf<Int?>(null) }
    var basicChecked by remember { mutableStateOf(false) }
    val basicCorrectFlags = remember { mutableStateListOf<Boolean>() }

    LaunchedEffect(state.profile.accountEmail, state.profile.nickname) {
        if (emailInput.isBlank() && !state.profile.accountEmail.isNullOrBlank()) {
            emailInput = state.profile.accountEmail.orEmpty()
        }
        if (nameInput.isBlank() && state.profile.nickname != "Explorer") {
            nameInput = state.profile.nickname
        }
    }

    LaunchedEffect(step) {
        if (step == OnboardingStep.SPLASH) {
            delay(if (state.flags.splashLogoAnimation) 1500L else 350L)
            step = OnboardingStep.WELCOME
        }
    }

    val goBack = {
        step = when (step) {
            OnboardingStep.SPLASH, OnboardingStep.WELCOME -> OnboardingStep.WELCOME
            OnboardingStep.NAME_COUNTRY_EMAIL -> OnboardingStep.WELCOME
            OnboardingStep.LANGUAGE -> OnboardingStep.NAME_COUNTRY_EMAIL
            OnboardingStep.OCCUPATION -> OnboardingStep.LANGUAGE
            OnboardingStep.DAILY_TIME -> OnboardingStep.OCCUPATION
            OnboardingStep.BASIC_TEST -> OnboardingStep.DAILY_TIME
            OnboardingStep.IMPROVEMENT_SECTOR -> OnboardingStep.BASIC_TEST
        }
    }

    if (step != OnboardingStep.SPLASH && step != OnboardingStep.WELCOME) {
        BackHandler(onBack = goBack)
    }

    if (step == OnboardingStep.SPLASH) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Brush.verticalGradient(listOf(KqNight, Color(0xFF33118E), KqNight)))
                .safeDrawingPadding(),
            contentAlignment = Alignment.Center
        ) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                InfinitePathQuoRunner(
                    caption = "Loading Worlds...",
                    height = 164.dp,
                    runnerSize = 68.dp
                )
                Spacer(Modifier.height(18.dp))
                Text(
                    text = "KnowIQ?",
                    style = MaterialTheme.typography.displayLarge,
                    color = KqLime
                )
                Spacer(Modifier.height(4.dp))
                Text(
                    text = copy.appTagline,
                    style = MaterialTheme.typography.titleMedium,
                    color = Color.White.copy(alpha = 0.9f)
                )
            }
        }
        return
    }

    val totalSteps = 6
    val currentStepNum = when (step) {
        OnboardingStep.NAME_COUNTRY_EMAIL -> 1
        OnboardingStep.LANGUAGE -> 2
        OnboardingStep.OCCUPATION -> 3
        OnboardingStep.DAILY_TIME -> 4
        OnboardingStep.BASIC_TEST -> 5
        OnboardingStep.IMPROVEMENT_SECTOR -> 6
        else -> 0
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
            if (step != OnboardingStep.WELCOME) {
                KqTopBar(title = "Quick Setup", onBack = goBack)
                KqProgressBar(
                    progress = (currentStepNum / totalSteps.toFloat()).coerceIn(0f, 1f),
                    modifier = Modifier.padding(horizontal = 20.dp)
                )
                Spacer(Modifier.height(6.dp))
            }

            Column(
                modifier = Modifier
                    .weight(1f)
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 20.dp, vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                when (step) {
                    OnboardingStep.SPLASH -> Unit

                    OnboardingStep.WELCOME -> {
                        // Preserved signature 3D Hero Showcase Stage with crisp visual badges
                        Surface(
                            shape = RoundedCornerShape(28.dp),
                            color = KqNight,
                            border = BorderStroke(2.dp, KqViolet),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Box(modifier = Modifier.fillMaxWidth()) {
                                Image(
                                    painter = painterResource(id = R.drawable.img_hero_brain_path),
                                    contentDescription = null,
                                    contentScale = ContentScale.Crop,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(252.dp)
                                )
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(252.dp)
                                        .background(
                                            Brush.verticalGradient(
                                                listOf(
                                                    KqNight.copy(alpha = 0.28f),
                                                    KqNight.copy(alpha = 0.90f)
                                                )
                                            )
                                        )
                                )
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(20.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally
                                ) {
                                    Quo(expression = QuoExpression.WELCOME, size = 120.dp)
                                    Spacer(Modifier.height(10.dp))
                                    KqTag(text = "PLAY · GROW · DUEL", containerColor = KqLime, contentColor = KqNight)
                                    Spacer(Modifier.height(8.dp))
                                    Text(
                                        text = "KnowIQ?",
                                        style = MaterialTheme.typography.displayLarge,
                                        color = Color.White
                                    )
                                    Text(
                                        text = copy.appTagline,
                                        style = MaterialTheme.typography.titleMedium,
                                        color = KqLime
                                    )
                                }
                            }
                        }

                        Row(
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            VisualHeroPill(Icons.Default.Explore, "10 Worlds", Modifier.weight(1f))
                            VisualHeroPill(Icons.Default.Bolt, "Speed Duels", Modifier.weight(1f))
                            VisualHeroPill(Icons.Default.Star, "Daily Streak", Modifier.weight(1f))
                        }

                        KqDisclaimerBanner(text = copy.disclaimer)
                        Spacer(Modifier.height(2.dp))
                        KqButton(
                            text = "Get Started",
                            onClick = { step = OnboardingStep.NAME_COUNTRY_EMAIL },
                            testTag = "onboarding_get_started"
                        )
                        KqButton(
                            text = "Try as Guest",
                            onClick = {
                                viewModel.updateProfile {
                                    it.copy(onboardingComplete = true, dailyGoalMinutes = 10)
                                }
                                onFinishToHome()
                            },
                            variant = KqButtonVariant.SECONDARY,
                            testTag = "onboarding_guest_skip"
                        )
                    }

                    OnboardingStep.NAME_COUNTRY_EMAIL -> {
                        QuoSpeechBubble(
                            message = "Who's playing?",
                            expression = QuoExpression.WELCOME,
                            quoSize = 62.dp
                        )

                        KqCard {
                            OutlinedTextField(
                                value = nameInput,
                                onValueChange = { nameInput = it.take(28) },
                                label = { Text("Your Name") },
                                singleLine = true,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("onboarding_name_input")
                            )
                            Spacer(Modifier.height(10.dp))
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Default.Public, contentDescription = null, tint = KqViolet, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.width(6.dp))
                                Text("Country", style = MaterialTheme.typography.labelLarge, color = palette.text)
                            }
                            Spacer(Modifier.height(8.dp))
                            val countries = listOf("India", "USA", "UK", "Canada", "Australia", "UAE", "Other")
                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                countries.forEach { c ->
                                    KqChip(
                                        label = c,
                                        selected = countryInput.equals(c, ignoreCase = true),
                                        onClick = { countryInput = c }
                                    )
                                }
                            }
                            Spacer(Modifier.height(10.dp))
                            OutlinedTextField(
                                value = emailInput,
                                onValueChange = { emailInput = it.take(120) },
                                label = { Text("Email (optional · for duels)") },
                                singleLine = true,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("onboarding_email_input")
                            )
                            if (state.signedInEmail == null) {
                                Spacer(Modifier.height(8.dp))
                                KqButton(
                                    text = "Auto-fill with Google",
                                    variant = KqButtonVariant.SECONDARY,
                                    loading = state.isAuthBusy,
                                    leadingIcon = Icons.Default.AccountCircle,
                                    onClick = { viewModel.signInWithGoogle(context) },
                                    testTag = "onboarding_google_btn"
                                )
                            } else {
                                Spacer(Modifier.height(6.dp))
                                KqTag(text = "Synced: ${state.signedInEmail}", containerColor = KqLime, contentColor = KqNight)
                            }
                        }

                        KqButton(
                            text = "Next",
                            onClick = {
                                viewModel.updateProfile {
                                    it.copy(
                                        nickname = nameInput.trim().ifBlank { "Explorer" },
                                        country = countryInput.trim().ifBlank { "India" },
                                        accountEmail = emailInput.trim().ifBlank { null },
                                        isGuest = emailInput.isBlank() && state.signedInEmail == null
                                    )
                                }
                                step = OnboardingStep.LANGUAGE
                            },
                            testTag = "name_country_continue_btn"
                        )
                    }

                    OnboardingStep.LANGUAGE -> {
                        QuoSpeechBubble(
                            message = "Pick your language",
                            expression = QuoExpression.THINKING,
                            quoSize = 62.dp
                        )

                        AppLanguage.entries.forEach { lang ->
                            val selected = state.profile.language == lang
                            KqCard(
                                containerColor = if (selected) palette.surfaceTint else palette.surface,
                                borderColor = if (selected) KqViolet else palette.border,
                                lipColor = if (selected) KqViolet else palette.border,
                                onClick = { viewModel.updateProfile { it.copy(language = lang) } },
                                modifier = Modifier.testTag("lang_option_${lang.code}")
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Surface(
                                        shape = CircleShape,
                                        color = if (selected) KqViolet else palette.surfaceTint,
                                        modifier = Modifier.size(40.dp)
                                    ) {
                                        Box(contentAlignment = Alignment.Center) {
                                            Icon(
                                                Icons.Default.Language,
                                                contentDescription = null,
                                                tint = if (selected) Color.White else KqViolet
                                            )
                                        }
                                    }
                                    Spacer(Modifier.width(12.dp))
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(lang.nativeName, style = MaterialTheme.typography.titleMedium, color = palette.text)
                                        Text(lang.displayName, style = MaterialTheme.typography.labelMedium, color = palette.mutedText)
                                    }
                                    if (selected) {
                                        Icon(Icons.Default.CheckCircle, contentDescription = "Selected", tint = KqViolet)
                                    }
                                }
                            }
                        }

                        KqCard {
                            KqToggleRow(
                                title = "Read questions aloud",
                                checked = state.comfort.ttsReadAloud,
                                onCheckedChange = { v -> viewModel.updateComfort { it.copy(ttsReadAloud = v) } }
                            )
                            KqToggleRow(
                                title = "Extra time · Calm motion",
                                checked = state.comfort.extraTime || state.comfort.reduceMotion,
                                onCheckedChange = { v ->
                                    viewModel.updateComfort { it.copy(extraTime = v, reduceMotion = v) }
                                }
                            )
                        }

                        KqButton(
                            text = "Next",
                            onClick = { step = OnboardingStep.OCCUPATION },
                            testTag = "language_continue_btn"
                        )
                    }

                    OnboardingStep.OCCUPATION -> {
                        QuoSpeechBubble(
                            message = "What are you doing?",
                            expression = QuoExpression.THINKING,
                            quoSize = 62.dp
                        )

                        val roleChoices = listOf(
                            OccupationRole.SCHOOL to Icons.Default.MenuBook,
                            OccupationRole.COLLEGE to Icons.Default.School,
                            OccupationRole.POST_GRAD to Icons.Default.AutoAwesome,
                            OccupationRole.BUSINESS to Icons.Default.BusinessCenter,
                            OccupationRole.JOB to Icons.Default.Work,
                            OccupationRole.HOMEMAKER to Icons.Default.Home,
                            OccupationRole.OTHER to Icons.Default.Person
                        )

                        roleChoices.forEach { (role, icon) ->
                            val selected = roleSelected == role
                            KqCard(
                                containerColor = if (selected) palette.surfaceTint else palette.surface,
                                borderColor = if (selected) KqViolet else palette.border,
                                lipColor = if (selected) KqViolet else palette.border,
                                onClick = { roleSelected = role },
                                modifier = Modifier.testTag("occupation_${role.id}")
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Surface(
                                        shape = CircleShape,
                                        color = if (selected) KqViolet else palette.surfaceTint,
                                        modifier = Modifier.size(40.dp)
                                    ) {
                                        Box(contentAlignment = Alignment.Center) {
                                            Icon(icon, contentDescription = null, tint = if (selected) Color.White else KqViolet)
                                        }
                                    }
                                    Spacer(Modifier.width(12.dp))
                                    Text(role.label, style = MaterialTheme.typography.titleMedium, color = palette.text, modifier = Modifier.weight(1f))
                                    if (selected) {
                                        Icon(Icons.Default.CheckCircle, contentDescription = "Selected", tint = KqViolet)
                                    }
                                }
                            }
                        }

                        AnimatedVisibility(visible = roleSelected == OccupationRole.OTHER) {
                            OutlinedTextField(
                                value = customRoleInput,
                                onValueChange = { customRoleInput = it.take(40) },
                                label = { Text("Tell us (optional)") },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth()
                            )
                        }

                        KqButton(
                            text = "Next",
                            enabled = roleSelected != null,
                            onClick = {
                                val chosenRole = roleSelected ?: OccupationRole.OTHER
                                val effectiveEmail = state.signedInEmail ?: emailInput.ifBlank { null }
                                val inferred = AgeInference.inferFromEmailAndRole(effectiveEmail, chosenRole)
                                viewModel.updateProfile {
                                    it.copy(
                                        occupationRole = chosenRole,
                                        occupationCustom = if (chosenRole == OccupationRole.OTHER) customRoleInput.trim() else "",
                                        ageMode = inferred.ageMode,
                                        inferredBirthYearHint = inferred.birthYearHint
                                    )
                                }
                                step = OnboardingStep.DAILY_TIME
                            },
                            testTag = "occupation_continue_btn"
                        )
                    }

                    OnboardingStep.DAILY_TIME -> {
                        QuoSpeechBubble(
                            message = "How much time per day?",
                            expression = QuoExpression.ENCOURAGE,
                            quoSize = 62.dp
                        )

                        val goalOptions = listOf(
                            Triple(5, "5 min / day", "Quick warm-up"),
                            Triple(10, "10 min / day", "Balanced daily streak"),
                            Triple(15, "15 min / day", "Steady climb"),
                            Triple(25, "25 min / day", "Deep brain sprint")
                        )

                        goalOptions.forEach { (mins, title, tag) ->
                            val selected = state.profile.dailyGoalMinutes == mins
                            KqCard(
                                containerColor = if (selected) palette.surfaceTint else palette.surface,
                                borderColor = if (selected) KqViolet else palette.border,
                                lipColor = if (selected) KqViolet else palette.border,
                                onClick = { viewModel.updateProfile { it.copy(dailyGoalMinutes = mins) } },
                                modifier = Modifier.testTag("goal_option_${mins}m")
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Surface(
                                        shape = CircleShape,
                                        color = if (selected) KqLime else palette.surfaceTint,
                                        modifier = Modifier.size(44.dp)
                                    ) {
                                        Box(contentAlignment = Alignment.Center) {
                                            Icon(Icons.Default.Schedule, contentDescription = null, tint = KqNight)
                                        }
                                    }
                                    Spacer(Modifier.width(12.dp))
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(title, style = MaterialTheme.typography.titleMedium, color = palette.text)
                                        Text(tag, style = MaterialTheme.typography.labelMedium, color = palette.mutedText)
                                    }
                                    if (selected) {
                                        Icon(Icons.Default.CheckCircle, contentDescription = "Selected", tint = KqViolet)
                                    }
                                }
                            }
                        }

                        KqCard {
                            KqToggleRow(
                                title = "Daily gentle nudge (19:00)",
                                checked = state.profile.reminderEnabled,
                                onCheckedChange = { v -> viewModel.updateProfile { it.copy(reminderEnabled = v) } }
                            )
                        }

                        KqButton(
                            text = "Quick Warm-Up Check",
                            onClick = {
                                basicIndex = 0
                                basicSelected = null
                                basicChecked = false
                                basicCorrectFlags.clear()
                                step = OnboardingStep.BASIC_TEST
                            },
                            testTag = "goal_continue_btn"
                        )
                    }

                    OnboardingStep.BASIC_TEST -> {
                        val q = starterMiniQuestions[basicIndex]
                        QuoSpeechBubble(
                            message = "Quick check ${basicIndex + 1}/3 · Super easy!",
                            expression = QuoExpression.HINT,
                            quoSize = 58.dp
                        )

                        KqCard {
                            KqTag(text = q.sector.uppercase(), containerColor = KqNight, contentColor = KqLime)
                            Spacer(Modifier.height(10.dp))
                            Text(
                                text = q.prompt,
                                style = MaterialTheme.typography.headlineMedium,
                                color = palette.text
                            )
                            Spacer(Modifier.height(12.dp))
                            q.options.forEachIndexed { idx, opt ->
                                val chosen = basicSelected == idx
                                val isReveal = basicChecked && idx == q.correctIndex
                                KqCard(
                                    containerColor = when {
                                        isReveal -> Color(0xFFEFFCA8)
                                        chosen -> palette.surfaceTint
                                        else -> palette.surface
                                    },
                                    borderColor = when {
                                        isReveal -> KqNight
                                        chosen -> KqViolet
                                        else -> palette.border
                                    },
                                    lipColor = if (chosen || isReveal) KqViolet else palette.border,
                                    onClick = { if (!basicChecked) basicSelected = idx },
                                    modifier = Modifier
                                        .padding(vertical = 4.dp)
                                        .testTag("basic_opt_$idx")
                                ) {
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Text(
                                            text = opt,
                                            style = MaterialTheme.typography.titleMedium,
                                            color = if (isReveal) KqNight else palette.text,
                                            modifier = Modifier.weight(1f)
                                        )
                                        if (chosen || isReveal) {
                                            Icon(Icons.Default.CheckCircle, contentDescription = "Selected", tint = KqViolet)
                                        }
                                    }
                                }
                            }
                        }

                        AnimatedVisibility(visible = basicChecked) {
                            val ok = basicSelected == q.correctIndex
                            KqCard(
                                containerColor = if (ok) KqLime else palette.amberSurface,
                                borderColor = if (ok) KqNight else palette.amber
                            ) {
                                Text(
                                    text = if (ok) "Awesome! ${q.hintText}" else "Good try! ${q.hintText}",
                                    style = MaterialTheme.typography.titleMedium,
                                    color = if (ok) KqNight else palette.text
                                )
                            }
                        }

                        if (!basicChecked) {
                            KqButton(
                                text = "Check",
                                enabled = basicSelected != null,
                                onClick = {
                                    basicChecked = true
                                    basicCorrectFlags.add(basicSelected == q.correctIndex)
                                },
                                testTag = "basic_check_btn"
                            )
                        } else {
                            KqButton(
                                text = if (basicIndex < starterMiniQuestions.lastIndex) "Next Question" else "See My Growth Sectors",
                                onClick = {
                                    if (basicIndex < starterMiniQuestions.lastIndex) {
                                        basicIndex++
                                        basicSelected = null
                                        basicChecked = false
                                    } else {
                                        step = OnboardingStep.IMPROVEMENT_SECTOR
                                    }
                                },
                                testTag = "basic_next_btn"
                            )
                        }
                    }

                    OnboardingStep.IMPROVEMENT_SECTOR -> {
                        val s0 = basicCorrectFlags.getOrElse(0) { true }
                        val s1 = basicCorrectFlags.getOrElse(1) { true }
                        val s2 = basicCorrectFlags.getOrElse(2) { false }
                        val sectorScores = listOf(
                            Triple("Number Logic", if (s0) 0.92f else 0.45f, s0),
                            Triple("Visual Spot", if (s1) 0.90f else 0.45f, s1),
                            Triple("Word & Memory", if (s2) 0.88f else 0.45f, s2)
                        )
                        val strength = sectorScores.firstOrNull { it.third }?.first ?: "Speed & Curiosity"
                        val focusSectors = sectorScores.filter { !it.third }.map { it.first }
                            .ifEmpty { listOf("Visual Spatial", "Working Memory") }

                        QuoSpeechBubble(
                            message = "Ready, ${state.profile.nickname}! Start gently at Level 1.",
                            expression = QuoExpression.PROUD,
                            quoSize = 68.dp
                        )

                        KqCard(containerColor = KqNight, borderColor = KqLime) {
                            KqTag(text = "TOP STRENGTH", containerColor = KqLime, contentColor = KqNight)
                            Spacer(Modifier.height(6.dp))
                            Text(strength, style = MaterialTheme.typography.titleLarge, color = Color.White)
                            Spacer(Modifier.height(10.dp))
                            KqTag(text = "GROWTH FOCUS", containerColor = KqViolet, contentColor = Color.White)
                            Spacer(Modifier.height(6.dp))
                            Text(focusSectors.joinToString(" · "), style = MaterialTheme.typography.titleMedium, color = KqLime)
                        }

                        KqCard {
                            sectorScores.forEach { (title, frac, ok) ->
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    Text(title, style = MaterialTheme.typography.labelLarge, color = palette.text)
                                    Text(if (ok) "Ready" else "Boost", style = MaterialTheme.typography.labelLarge, color = palette.linkAccent)
                                }
                                Spacer(Modifier.height(4.dp))
                                KqProgressBar(
                                    progress = frac,
                                    fillColor = if (ok) KqLime else KqViolet,
                                    height = 10.dp
                                )
                                Spacer(Modifier.height(8.dp))
                            }
                        }

                        KqButton(
                            text = "Start World 1!",
                            leadingIcon = Icons.Default.Star,
                            onClick = {
                                viewModel.updateProfile {
                                    it.copy(onboardingComplete = true, starterCheckComplete = true)
                                }
                                onFinishToHome()
                            },
                            testTag = "finish_to_world1_btn"
                        )
                        KqButton(
                            text = "Full 10-Area Check (Optional)",
                            variant = KqButtonVariant.SECONDARY,
                            onClick = {
                                viewModel.updateProfile { it.copy(onboardingComplete = true) }
                                viewModel.startSession(SessionMode.STARTER)
                            },
                            testTag = "start_starter_check_btn"
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun VisualHeroPill(icon: ImageVector, label: String, modifier: Modifier = Modifier) {
    val palette = LocalKnowIqPalette.current
    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(16.dp),
        color = palette.surfaceTint,
        border = BorderStroke(1.dp, palette.border)
    ) {
        Column(
            modifier = Modifier.padding(vertical = 10.dp, horizontal = 6.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Icon(icon, contentDescription = null, tint = KqViolet, modifier = Modifier.size(20.dp))
            Spacer(Modifier.height(4.dp))
            Text(label, style = MaterialTheme.typography.labelMedium, color = palette.text, maxLines = 1)
        }
    }
}
