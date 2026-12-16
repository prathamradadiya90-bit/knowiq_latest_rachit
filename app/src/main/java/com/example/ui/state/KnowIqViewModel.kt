package com.example.ui.state

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.AttemptEntity
import com.example.data.LocalDataService
import com.example.data.PersistedSnapshot
import com.example.data.ReportEntity
import com.example.engine.AuthorityService
import com.example.engine.EloEngine
import com.example.engine.Generators
import com.example.engine.ItemValidators
import com.example.engine.RevisionScheduler
import com.example.engine.SeededRng
import com.example.engine.SessionPlanner
import com.example.model.AgeMode
import com.example.model.AppLanguage
import com.example.model.AppThemeMode
import com.example.model.AreaProgress
import com.example.model.AttemptRecord
import com.example.model.AvatarRecipe
import com.example.model.CognitiveArea
import com.example.model.ComfortSettings
import com.example.model.DemoFriend
import com.example.model.FeatureFlags
import com.example.model.FeedbackKind
import com.example.model.IdentityKind
import com.example.model.ItemStatus
import com.example.model.MistakeRecord
import com.example.model.PhotoVisibility
import com.example.model.QuestionItem
import com.example.model.QuestionType
import com.example.model.ReviewEntry
import com.example.model.ScenarioCategory
import com.example.model.SessionMode
import com.example.model.StreakState
import com.example.model.UserProfile
import com.example.model.VisualPayload
import com.example.platform.AndroidHapticsPlatform
import com.example.platform.AndroidTtsPlatform
import com.example.platform.NetworkChecker
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.Calendar
import java.util.UUID

import com.example.cloud.KnowIqCloudBridge
import com.example.cloud.KnowIqCloudRepository
import com.example.cloud.KnowIqGoogleAuthHelper
import com.example.engine.BlueprintCatalog
import com.example.engine.GameEngine
import com.example.engine.WorldSimSummary
import com.example.model.AgeInference
import com.example.model.BlueprintSummary
import com.example.model.BlueprintTask
import com.example.model.ChallengeMode
import com.example.model.ChallengeRoomModel
import com.example.model.FunFactCard
import com.example.model.GameProgressState
import com.example.model.QuoWardrobeItem
import com.example.model.StickerSpec
import com.example.model.TaskRecord
import com.example.model.TaskTwist
import com.example.model.TaskType
import com.example.platform.WorldAmbientAudio
import kotlinx.coroutines.Job

data class SessionFeedbackState(
    val kind: FeedbackKind,
    val isCorrect: Boolean,
    val title: String,
    val correctAnswerText: String,
    val steps: List<String>,
    val showComebackOffer: Boolean = false
)

data class SessionSummaryState(
    val mode: SessionMode,
    val totalQuestions: Int,
    val correctCount: Int,
    val xpGained: Int,
    val streakBefore: Int,
    val streakAfter: Int,
    val milestoneTitle: String?,
    val areasPractised: List<CognitiveArea>,
    val nextReviewCount: Int,
    val isStarterCheck: Boolean = false,
    val starterResults: Map<CognitiveArea, AreaProgress> = emptyMap(),
    val taskId: String? = null,
    val taskSkin: String? = null,
    val worldTitle: String? = null,
    val starsEarned: Int = 0,
    val sparksEarned: Int = 0,
    val boltRefunded: Boolean = false,
    val funFact: FunFactCard? = null,
    val goldenPageRestoredWorld: String? = null,
    val elapsedMillis: Long = 0L,
    val bestCombo: Int = 0,
    val totalHintsUsed: Int = 0,
    val challengeRoom: ChallengeRoomModel? = null
)

data class ActiveSessionState(
    val sessionId: String,
    val mode: SessionMode,
    val questions: List<QuestionItem>,
    val currentIndex: Int = 0,
    val sessionStartTimeMs: Long = System.currentTimeMillis(),
    val questionStartTimeMs: Long = System.currentTimeMillis(),
    val hintRevealedCount: Int = 0,
    val totalHintsUsed: Int = 0,
    val currentCombo: Int = 0,
    val bestCombo: Int = 0,
    val selectedMcqIndex: Int? = null,
    val typedNumber: String = "",
    val selectedGridIndices: Set<Int> = emptySet(),
    val selectedOrderList: List<String> = emptyList(),
    val selectedPairs: Map<Int, Int> = emptyMap(),
    val memoryFlashVisible: Boolean = true,
    val feedback: SessionFeedbackState? = null,
    val correctCount: Int = 0,
    val consecutiveMisses: Int = 0,
    val rushedCount: Int = 0,
    val allExplanationsRead: Boolean = true,
    val reportedItemIds: Set<String> = emptySet(),
    val summary: SessionSummaryState? = null,
    val taskId: String? = null,
    val taskType: TaskType? = null,
    val taskSkin: String? = null,
    val worldId: String? = null,
    val worldGuideName: String? = null,
    val worldAccentHex: Long? = null,
    val twist: TaskTwist? = null,
    val beatLabels: List<String> = emptyList(),
    val showIntroBanner: Boolean = false,
    val bossMeterCorrect: Int = 0,
    val challengeRoomCode: String? = null,
    val challengeTimeLimitSec: Int? = null
) {
    val currentQuestion: QuestionItem? get() = questions.getOrNull(currentIndex)
    val currentBeat: String get() = beatLabels.getOrElse(currentIndex) { "Practice" }
    val isBossSession: Boolean get() = taskType == TaskType.BOSS || taskType == TaskType.GUARDIAN
    val isChallengeSession: Boolean get() = mode == SessionMode.SHARE_CHALLENGE
    val progressFraction: Float
        get() = if (questions.isEmpty()) 0f else (currentIndex + if (feedback != null) 1 else 0).toFloat() / questions.size
}

data class EngineSimResult(
    val label: String,
    val trueSkill: Double,
    val finalRating: Double,
    val accuracyRate: Double
)

data class KnowIqUiState(
    val isLoading: Boolean = true,
    val profile: UserProfile = UserProfile(),
    val comfort: ComfortSettings = ComfortSettings(),
    val themeMode: AppThemeMode = AppThemeMode.SYSTEM,
    val streak: StreakState = StreakState(),
    val areaProgress: Map<CognitiveArea, AreaProgress> = CognitiveArea.entries.associateWith { AreaProgress(it) },
    val reviewEntries: List<ReviewEntry> = emptyList(),
    val seenItemIds: Set<String> = emptySet(),
    val flags: FeatureFlags = FeatureFlags(),
    val attempts: List<AttemptEntity> = emptyList(),
    val reports: List<ReportEntity> = emptyList(),
    val mistakes: List<MistakeRecord> = emptyList(),
    val offlineCachedItems: List<QuestionItem> = emptyList(),
    val isOnline: Boolean = true,
    val simulatedDayOffset: Long = 0L,
    val activeSession: ActiveSessionState? = null,
    val showPaywall: Boolean = false,
    val showRewardedAdPrompt: Boolean = false,
    val rewardedAdError: String? = null,
    val devUnlocked: Boolean = false,
    val blockedFriendIds: Set<String> = emptySet(),
    val demoFriends: List<DemoFriend> = defaultDemoFriends(),
    val contentStatuses: Map<String, ItemStatus> = emptyMap(),
    val engineSimResults: List<EngineSimResult> = emptyList(),
    val worldSimResults: List<WorldSimSummary> = emptyList(),
    val gameProgress: GameProgressState = GameProgressState(),
    val blueprintSummary: BlueprintSummary = BlueprintCatalog.summary,
    val pendingMysteryTask: BlueprintTask? = null,
    val showEnergyRefillDialog: Boolean = false,
    val showBreakReminderDialog: Boolean = false,
    val extraDraftBatchCount: Int = 0,
    val toastMessage: String? = null,
    val signedInUid: String? = null,
    val signedInEmail: String? = null,
    val isAuthBusy: Boolean = false,
    val authErrorMessage: String? = null,
    val activeChallengeRoom: ChallengeRoomModel? = null,
    val myChallenges: List<ChallengeRoomModel> = emptyList(),
    val challengeBusy: Boolean = false,
    val challengeError: String? = null
) {
    val effectiveEpochDay: Long
        get() = currentLocalEpochDay() + simulatedDayOffset

    val effectiveAgeMode: AgeMode
        get() = profile.ageMode.effectiveMode

    val todaysAreas: Pair<CognitiveArea, CognitiveArea>
        get() = SessionPlanner.todaysAreas(effectiveEpochDay)

    val averageUserRating: Double
        get() = areaProgress.values.map { it.rating }.average()

    val dailyPuzzle: QuestionItem
        get() = SessionPlanner.buildDailyPuzzle(effectiveAgeMode, effectiveEpochDay, profile.language, averageUserRating)

    val triesRemaining: Int
        get() {
            val s = if (streak.lastActiveEpochDay != effectiveEpochDay) {
                streak.copy(triesUsedToday = 0, extraTriesEarnedToday = 0, heartsUsedToday = 0)
            } else streak
            return if (profile.isPremium) {
                (AuthorityService.MAX_HEARTS_PER_DAY - s.heartsUsedToday).coerceAtLeast(0)
            } else {
                ((AuthorityService.MAX_FREE_TRIES_PER_DAY + s.extraTriesEarnedToday)
                    .coerceAtMost(AuthorityService.MAX_FREE_TRIES_PER_DAY + AuthorityService.MAX_EXTRA_TRIES_CAP) - s.triesUsedToday)
                    .coerceAtLeast(0)
            }
        }
}

fun currentLocalEpochDay(): Long {
    val cal = Calendar.getInstance()
    val localOffsetMs = cal.get(Calendar.ZONE_OFFSET) + cal.get(Calendar.DST_OFFSET)
    return (System.currentTimeMillis() + localOffsetMs) / 86_400_000L
}

private fun defaultDemoFriends(): List<DemoFriend> = listOf(
    DemoFriend("df_1", "Aanya", 12, 4, AvatarRecipe(baseId = "F-T-01", skinToneId = "tone_06", hairStyle = "braids", outfitColorId = "teal", backgroundId = "lavender_soft")),
    DemoFriend("df_2", "Rohan", 8, 5, AvatarRecipe(baseId = "M-A-01", skinToneId = "tone_07", hairStyle = "short_crop", outfitColorId = "amber", accessory = "glasses_round", backgroundId = "sunrise")),
    DemoFriend("df_3", "Mira", 19, 3, AvatarRecipe(baseId = "N-A-01", skinToneId = "tone_04", hairStyle = "wavy_bob", outfitColorId = "violet", petType = "cat", backgroundId = "sparkle"))
)

class KnowIqViewModel(application: Application) : AndroidViewModel(application) {
    private val storage = LocalDataService(application)
    val haptics = AndroidHapticsPlatform(application)
    private val tts = AndroidTtsPlatform(application)
    val ambientAudio = WorldAmbientAudio()

    private val _uiState = MutableStateFlow(KnowIqUiState())
    val uiState: StateFlow<KnowIqUiState> = _uiState.asStateFlow()

    private var challengesListJob: Job? = null
    private var activeRoomJob: Job? = null
    private val persistMutex = Mutex()

    private fun cloudRepoOrNull(): KnowIqCloudRepository? {
        val app = getApplication<Application>()
        val db = KnowIqCloudBridge.firestoreOrNull(app) ?: return null
        val auth = KnowIqCloudBridge.authOrNull(app) ?: return null
        return KnowIqCloudRepository(db, auth)
    }

    init {
        loadInitialState()
        observeRoom()
        refreshFirebaseSessionState()
    }

    private fun refreshFirebaseSessionState() {
        val auth = KnowIqCloudBridge.authOrNull(getApplication())
        val user = auth?.currentUser
        if (user != null) {
            _uiState.update {
                it.copy(
                    signedInUid = user.uid,
                    signedInEmail = user.email
                )
            }
            attachChallengeListListener()
        }
    }

    private fun attachChallengeListListener() {
        challengesListJob?.cancel()
        val repo = cloudRepoOrNull() ?: return
        challengesListJob = viewModelScope.launch {
            repo.observeMyChallenges().collect { list ->
                _uiState.update { it.copy(myChallenges = list.sortedByDescending { r -> r.seed }) }
            }
        }
    }

    private fun attachActiveRoomListener(roomCode: String) {
        activeRoomJob?.cancel()
        val repo = cloudRepoOrNull() ?: return
        activeRoomJob = viewModelScope.launch {
            repo.observeChallengeRoom(roomCode).collect { updated ->
                if (updated != null) {
                    _uiState.update { cur ->
                        val activeSes = cur.activeSession
                        val updatedSummary = if (activeSes?.summary?.challengeRoom?.roomCode == updated.roomCode) {
                            activeSes.summary.copy(challengeRoom = updated)
                        } else activeSes?.summary
                        cur.copy(
                            activeChallengeRoom = updated,
                            activeSession = activeSes?.copy(summary = updatedSummary)
                        )
                    }
                }
            }
        }
    }

    private fun syncCloudProfileIfSignedIn() {
        val repo = cloudRepoOrNull() ?: return
        val auth = KnowIqCloudBridge.authOrNull(getApplication()) ?: return
        if (auth.currentUser == null) return
        val snap = _uiState.value
        viewModelScope.launch {
            repo.syncUserProfile(
                profile = snap.profile,
                totalSparks = snap.gameProgress.sparks,
                currentStreak = snap.streak.currentStreak,
                xp = snap.streak.xp,
                longestStreak = snap.streak.longestStreak,
                themeMode = snap.themeMode.name
            )
        }
    }

    private fun loadInitialState() {
        viewModelScope.launch {
            val snap = withContext(Dispatchers.IO) { storage.loadSnapshot() }
            val today = currentLocalEpochDay()
            val normalizedStreak = AuthorityService.normalizeForNewDay(snap.streak, today, snap.flags)
            val online = NetworkChecker.isOnline(getApplication())
            val offlinePack = SessionPlanner.buildOfflinePack(snap.profile.ageMode, today, snap.profile.language)
            val refreshedGame = GameEngine.regenerateEnergyIfDue(
                progress = snap.gameProgress,
                nowMs = System.currentTimeMillis(),
                isPremium = snap.profile.isPremium
            ).let { gp ->
                if (gp.kidsLastPlayedDay != today) gp.copy(kidsMinutesPlayedToday = 0, kidsLastPlayedDay = today) else gp
            }

            ambientAudio.setEnabled(refreshedGame.ambientAudioEnabled)

            _uiState.update { cur ->
                val keepModifiedProfile = cur.profile != UserProfile()
                cur.copy(
                    isLoading = false,
                    profile = if (keepModifiedProfile) cur.profile else snap.profile,
                    comfort = snap.comfort,
                    themeMode = snap.themeMode,
                    streak = normalizedStreak,
                    areaProgress = snap.areaProgress,
                    reviewEntries = snap.reviewEntries,
                    seenItemIds = snap.seenItemIds,
                    flags = snap.flags,
                    blockedFriendIds = snap.blockedFriendIds,
                    offlineCachedItems = offlinePack,
                    isOnline = online,
                    gameProgress = if (cur.gameProgress != GameProgressState()) cur.gameProgress else refreshedGame
                )
            }
        }
    }

    private fun observeRoom() {
        viewModelScope.launch {
            storage.attemptsFlow.collect { list ->
                val mistakes = withContext(Dispatchers.Default) {
                    val snapshot = _uiState.value
                    val catalog = SessionPlanner.buildCatalog(snapshot.effectiveEpochDay)
                        .associateBy { it.id }
                    val reviewMap = snapshot.reviewEntries.associateBy { it.variantGroup }
                    val attemptsByItemId = list.groupBy { it.itemId }
                    list
                        .filter { !it.correct }
                        .distinctBy { it.itemId }
                        .mapNotNull { att ->
                            val item = catalog[att.itemId]
                                ?: Generators.generateVariantForGroup(
                                    "vg_${att.areaId}",
                                    CognitiveArea.entries.firstOrNull { a -> a.id == att.areaId } ?: CognitiveArea.FLUID,
                                    2,
                                    att.seed ?: 101L
                                )
                            if (item == null) null else {
                                val rev = reviewMap[item.variantGroup]
                                val itemAttempts = attemptsByItemId[att.itemId].orEmpty()
                                val history = itemAttempts.take(5).map { it.correct }
                                MistakeRecord(
                                    id = att.id,
                                    item = item,
                                    userAnswerText = att.userAnswer,
                                    correctAnswerText = item.openAnswer ?: item.options.getOrElse(item.correctIndex) { "" },
                                    attemptsCount = itemAttempts.size,
                                    lastReviewedEpochDay = att.epochDay,
                                    nextReviewEpochDay = rev?.nextReviewEpochDay ?: (att.epochDay + 1L),
                                    retentionHistory = history
                                )
                            }
                        }
                }
                _uiState.update { it.copy(attempts = list, mistakes = mistakes) }
            }
        }
        viewModelScope.launch {
            storage.reportsFlow.collect { reps ->
                _uiState.update { it.copy(reports = reps) }
            }
        }
    }

    private fun persist() {
        val s = _uiState.value
        viewModelScope.launch(Dispatchers.IO) {
            persistMutex.withLock {
                storage.saveSnapshot(
                    PersistedSnapshot(
                        profile = s.profile,
                        comfort = s.comfort,
                        themeMode = s.themeMode,
                        streak = s.streak,
                        areaProgress = s.areaProgress,
                        reviewEntries = s.reviewEntries,
                        seenItemIds = s.seenItemIds,
                        flags = s.flags,
                        blockedFriendIds = s.blockedFriendIds,
                        gameProgress = s.gameProgress
                    )
                )
            }
        }
    }

    fun updateProfile(transform: (UserProfile) -> UserProfile) {
        _uiState.update { state ->
            val updated = transform(state.profile)
            // Enforce under-13 privacy guards on every update
            val safeProfile = if (updated.ageMode.effectiveMode.isUnder13) {
                updated.copy(
                    leaguesEnabled = false,
                    promoOptIn = false,
                    identityKind = if (updated.parentApprovedPhoto) updated.identityKind else IdentityKind.AVATAR,
                    photoVisibility = PhotoVisibility.ONLY_ME
                )
            } else updated
            state.copy(profile = safeProfile)
        }
        persist()
        syncCloudProfileIfSignedIn()
    }

    fun updateComfort(transform: (ComfortSettings) -> ComfortSettings) {
        _uiState.update { it.copy(comfort = transform(it.comfort)) }
        persist()
    }

    fun setThemeMode(mode: AppThemeMode) {
        _uiState.update { it.copy(themeMode = mode) }
        persist()
    }

    fun toggleOnlineSimulation() {
        _uiState.update { it.copy(isOnline = !it.isOnline) }
    }

    fun advanceSimulatedDays(delta: Long) {
        _uiState.update { state ->
            val nextOffset = state.simulatedDayOffset + delta
            val nextDay = currentLocalEpochDay() + nextOffset
            val nextStreak = AuthorityService.normalizeForNewDay(state.streak, nextDay, state.flags)
            state.copy(simulatedDayOffset = nextOffset, streak = nextStreak)
        }
        persist()
    }

    fun pauseStreak(days: Long) {
        _uiState.update { state ->
            val updated = AuthorityService.activatePause(state.streak, state.effectiveEpochDay, days)
            state.copy(streak = updated, toastMessage = "Streak paused safely for $days days.")
        }
        persist()
    }

    fun clearToast() {
        _uiState.update { it.copy(toastMessage = null) }
    }

    fun unlockDevTools() {
        _uiState.update { it.copy(devUnlocked = true, toastMessage = "Developer tools unlocked in Me tab.") }
    }

    fun toggleFeatureFlag(transform: (FeatureFlags) -> FeatureFlags) {
        _uiState.update { it.copy(flags = transform(it.flags)) }
        persist()
    }

    // --- Session & Question Execution ---

    fun startSession(
        mode: SessionMode,
        focusArea: CognitiveArea? = null,
        focusScenario: ScenarioCategory? = null
    ) {
        val state = _uiState.value
        val today = state.effectiveEpochDay

        // Daily puzzle and starter check never consume tries; regular sessions check tries
        val consumesTry = mode in setOf(SessionMode.QUICK, SessionMode.DAILY, SessionMode.DEEP)
        if (consumesTry && !AuthorityService.canStartSession(state.streak, state.profile.isPremium, today)) {
            if (state.effectiveAgeMode.isAdult && state.isOnline && state.streak.extraTriesEarnedToday < AuthorityService.MAX_EXTRA_TRIES_CAP) {
                _uiState.update { it.copy(showRewardedAdPrompt = true, rewardedAdError = null) }
            } else {
                _uiState.update {
                    it.copy(toastMessage = "Great work today. More tries are ready whenever you want them.")
                }
            }
            return
        }

        val questions = SessionPlanner.planSession(
            mode = mode,
            ageMode = state.effectiveAgeMode,
            language = state.profile.language,
            todayEpochDay = today,
            areaProgress = state.areaProgress,
            reviewQueue = state.reviewEntries,
            mistakes = state.mistakes,
            seenItemIdsLast30Days = state.seenItemIds,
            focusArea = focusArea,
            focusScenario = focusScenario
        )

        val updatedStreak = if (consumesTry) {
            AuthorityService.consumeTryOnStart(state.streak, state.profile.isPremium, today)
        } else state.streak

        _uiState.update {
            it.copy(
                streak = updatedStreak,
                activeSession = ActiveSessionState(
                    sessionId = UUID.randomUUID().toString(),
                    mode = mode,
                    questions = questions,
                    currentIndex = 0,
                    questionStartTimeMs = System.currentTimeMillis()
                )
            )
        }
        persist()

        val firstQ = questions.firstOrNull()
        if (firstQ != null && (state.comfort.ttsReadAloud || state.effectiveAgeMode == AgeMode.TINY || state.effectiveAgeMode == AgeMode.LITTLE)) {
            tts.speak(firstQ.stem, state.profile.language == AppLanguage.HI)
        }
    }

    fun speakCurrentQuestion() {
        val q = _uiState.value.activeSession?.currentQuestion ?: return
        tts.speak(q.stem, _uiState.value.profile.language == AppLanguage.HI)
    }

    fun selectMcqOption(idx: Int) {
        haptics.tap()
        _uiState.update { state ->
            val ses = state.activeSession ?: return@update state
            if (ses.feedback != null) return@update state
            state.copy(activeSession = ses.copy(selectedMcqIndex = idx))
        }
    }

    fun updateTypedNumber(value: String) {
        _uiState.update { state ->
            val ses = state.activeSession ?: return@update state
            if (ses.feedback != null) return@update state
            state.copy(activeSession = ses.copy(typedNumber = value))
        }
    }

    fun toggleGridCell(idx: Int) {
        haptics.tap()
        _uiState.update { state ->
            val ses = state.activeSession ?: return@update state
            if (ses.feedback != null || ses.memoryFlashVisible && ses.currentQuestion?.type == QuestionType.MEMORY_GRID) return@update state
            val next = if (idx in ses.selectedGridIndices) ses.selectedGridIndices - idx else ses.selectedGridIndices + idx
            state.copy(activeSession = ses.copy(selectedGridIndices = next))
        }
    }

    fun finishMemoryFlash() {
        _uiState.update { state ->
            val ses = state.activeSession ?: return@update state
            state.copy(activeSession = ses.copy(memoryFlashVisible = false))
        }
    }

    fun toggleOrderToken(token: String) {
        haptics.tap()
        _uiState.update { state ->
            val ses = state.activeSession ?: return@update state
            if (ses.feedback != null) return@update state
            val next = if (token in ses.selectedOrderList) {
                ses.selectedOrderList - token
            } else {
                ses.selectedOrderList + token
            }
            state.copy(activeSession = ses.copy(selectedOrderList = next))
        }
    }

    fun selectPairMatch(leftIndex: Int, rightIndex: Int) {
        haptics.tap()
        _uiState.update { state ->
            val ses = state.activeSession ?: return@update state
            if (ses.feedback != null) return@update state
            val next = ses.selectedPairs.toMutableMap()
            next[leftIndex] = rightIndex
            state.copy(activeSession = ses.copy(selectedPairs = next))
        }
    }

    fun revealNextHint() {
        _uiState.update { state ->
            val ses = state.activeSession ?: return@update state
            val maxHints = ses.currentQuestion?.hints?.size ?: 0
            val next = (ses.hintRevealedCount + 1).coerceAtMost(maxHints)
            val delta = if (next > ses.hintRevealedCount) 1 else 0
            state.copy(
                activeSession = ses.copy(
                    hintRevealedCount = next,
                    totalHintsUsed = ses.totalHintsUsed + delta
                )
            )
        }
    }

    fun submitAnswer() {
        val state = _uiState.value
        val ses = state.activeSession ?: return
        val q = ses.currentQuestion ?: return
        if (ses.feedback != null) return

        val timeTaken = (System.currentTimeMillis() - ses.questionStartTimeMs).coerceAtLeast(100L)
        val isRushed = q.area != CognitiveArea.PROCESSING_SPEED && timeTaken < 800L

        val (isCorrect, userAnswerString, correctDisplay) = evaluateDeterministicAnswer(q, ses)

        if (isCorrect) haptics.success() else haptics.gentleError()

        // Record attempt + update Elo + Review Scheduler
        val today = state.effectiveEpochDay
        val attempt = AttemptRecord(
            id = UUID.randomUUID().toString(),
            itemId = q.id,
            area = q.area,
            generatorName = q.generator?.name,
            generatorVersion = q.generator?.version,
            seed = q.generator?.seed,
            userAnswer = userAnswerString,
            correct = isCorrect,
            timeTakenMs = timeTaken,
            hintUsedCount = ses.hintRevealedCount,
            epochDay = today,
            timestampMs = System.currentTimeMillis(),
            synced = state.isOnline
        )
        viewModelScope.launch(Dispatchers.IO) {
            storage.saveAttempt(attempt)
        }

        val currentAreaProg = state.areaProgress[q.area] ?: AreaProgress(q.area)
        val isFourMcq = q.type != QuestionType.NUMBER_INPUT && q.options.size == 4
        val eloUpdate = EloEngine.updateRatings(
            userRating = currentAreaProg.rating,
            userAreaAttempts = currentAreaProg.totalAttempts,
            itemRating = q.itemRating,
            itemAttempts = 10,
            correct = isCorrect,
            isFourOptionMcq = isFourMcq,
            area = q.area,
            timeTakenMs = timeTaken
        )

        val updatedAreaProg = currentAreaProg.copy(
            rating = eloUpdate.newUserRating,
            totalAttempts = currentAreaProg.totalAttempts + 1,
            recentResults = (currentAreaProg.recentResults + isCorrect).takeLast(20),
            historyRatings = (currentAreaProg.historyRatings + eloUpdate.newUserRating).takeLast(30)
        )

        val existingReview = state.reviewEntries.firstOrNull { it.variantGroup == q.variantGroup }
        val updatedReview = RevisionScheduler.updateReview(
            existing = existingReview,
            variantGroup = q.variantGroup,
            area = q.area,
            correct = isCorrect,
            hintUsed = ses.hintRevealedCount > 0,
            todayEpochDay = today
        )
        val nextReviews = state.reviewEntries.filterNot { it.variantGroup == q.variantGroup } + updatedReview

        val nextCombo = if (isCorrect) ses.currentCombo + 1 else 0
        val nextBestCombo = maxOf(ses.bestCombo, nextCombo)
        if (isCorrect && nextCombo >= 2) {
            ambientAudio.playComboChime(nextCombo)
        }

        val nextConsecutiveMisses = if (isCorrect) 0 else ses.consecutiveMisses + 1
        val feedbackKind = when {
            isCorrect -> FeedbackKind.CORRECT
            nextConsecutiveMisses >= 2 -> FeedbackKind.COMEBACK
            q.explanationSteps.size >= 2 && (q.area == CognitiveArea.QUANTITATIVE || q.area == CognitiveArea.LOGIC) -> FeedbackKind.STEP_BY_STEP
            else -> FeedbackKind.NOT_THIS_TIME
        }

        val feedbackTitle = when (feedbackKind) {
            FeedbackKind.CORRECT -> when {
                state.profile.language == AppLanguage.HI -> "बिल्कुल सही!"
                nextCombo >= 3 -> "On Fire! ${nextCombo}x Streak!"
                nextCombo == 2 -> "Nice! 2x Combo!"
                else -> "Correct!"
            }
            FeedbackKind.COMEBACK -> "Try a calmer pace"
            else -> if (state.profile.language == AppLanguage.HI) "आसान तरीका देखें" else "Quick Tip"
        }

        val fb = SessionFeedbackState(
            kind = feedbackKind,
            isCorrect = isCorrect,
            title = feedbackTitle,
            correctAnswerText = correctDisplay,
            steps = q.explanationSteps,
            showComebackOffer = feedbackKind == FeedbackKind.COMEBACK
        )

        _uiState.update {
            it.copy(
                areaProgress = it.areaProgress + (q.area to updatedAreaProg),
                reviewEntries = nextReviews,
                seenItemIds = it.seenItemIds + q.id,
                activeSession = ses.copy(
                    feedback = fb,
                    correctCount = ses.correctCount + if (isCorrect) 1 else 0,
                    currentCombo = nextCombo,
                    bestCombo = nextBestCombo,
                    bossMeterCorrect = ses.bossMeterCorrect + if (isCorrect) 1 else 0,
                    consecutiveMisses = nextConsecutiveMisses,
                    rushedCount = ses.rushedCount + if (isRushed) 1 else 0
                )
            )
        }
        persist()
    }

    private fun evaluateDeterministicAnswer(
        q: QuestionItem,
        ses: ActiveSessionState
    ): Triple<Boolean, String, String> {
        return when (q.type) {
            QuestionType.NUMBER_INPUT -> {
                val expected = q.openAnswer.orEmpty().trim()
                val actual = ses.typedNumber.trim()
                Triple(actual == expected, actual, expected)
            }
            QuestionType.MEMORY_GRID -> {
                val payload = q.visualPayload as? VisualPayload.MemoryGridPayload
                val expectedSet = payload?.highlightedCells?.toSet() ?: emptySet()
                val ok = ses.selectedGridIndices == expectedSet
                Triple(
                    ok,
                    ses.selectedGridIndices.sorted().joinToString(","),
                    expectedSet.sorted().map { it + 1 }.joinToString(", ")
                )
            }
            QuestionType.SYMBOL_SEARCH -> {
                val payload = q.visualPayload as? VisualPayload.SymbolSearchPayload
                val expectedSet = payload?.targetIndices ?: emptySet()
                val ok = ses.selectedGridIndices == expectedSet
                Triple(
                    ok,
                    "${ses.selectedGridIndices.size} selected",
                    "All ${expectedSet.size} matching ${payload?.targetSymbol ?: ""} symbols"
                )
            }
            QuestionType.ORDER_SEQUENCE -> {
                val payload = q.visualPayload as? VisualPayload.SequencePayload
                val expected = payload?.expectedOrder ?: emptyList()
                val ok = ses.selectedOrderList == expected
                Triple(
                    ok,
                    ses.selectedOrderList.joinToString(" → "),
                    expected.joinToString(" → ")
                )
            }
            QuestionType.PAIRS_MATCH -> {
                val payload = q.visualPayload as? VisualPayload.PairsPayload
                val expected = payload?.correctPairs ?: emptyMap()
                val ok = ses.selectedPairs == expected
                val correctDisplay = payload?.let { p ->
                    expected.entries.joinToString(", ") { (l, r) -> "${p.leftItems[l]} → ${p.rightItems[r]}" }
                } ?: ""
                Triple(ok, ses.selectedPairs.toString(), correctDisplay)
            }
            else -> {
                val chosen = ses.selectedMcqIndex ?: -1
                val ok = chosen == q.correctIndex
                val userText = q.options.getOrElse(chosen) { "Skipped" }
                val rightText = q.options.getOrElse(q.correctIndex) { "" }
                Triple(ok, userText, rightText)
            }
        }
    }

    fun nextQuestionOrFinish() {
        tts.stop()
        val state = _uiState.value
        val ses = state.activeSession ?: return
        val nextIdx = ses.currentIndex + 1

        if (nextIdx < ses.questions.size) {
            val nextQ = ses.questions[nextIdx]
            _uiState.update {
                it.copy(
                    activeSession = ses.copy(
                        currentIndex = nextIdx,
                        questionStartTimeMs = System.currentTimeMillis(),
                        hintRevealedCount = 0,
                        selectedMcqIndex = null,
                        typedNumber = "",
                        selectedGridIndices = emptySet(),
                        selectedOrderList = emptyList(),
                        selectedPairs = emptyMap(),
                        memoryFlashVisible = true,
                        feedback = null
                    )
                )
            }
            if (state.comfort.ttsReadAloud || state.effectiveAgeMode == AgeMode.TINY || state.effectiveAgeMode == AgeMode.LITTLE) {
                tts.speak(nextQ.stem, state.profile.language == AppLanguage.HI)
            }
            return
        }

        // Session finished -> update AuthorityService (streak, XP, milestones)
        val today = state.effectiveEpochDay
        val streakBefore = state.streak.currentStreak
        val (updatedStreak, milestoneHit) = AuthorityService.completeSession(
            state = state.streak,
            sessionKey = ses.sessionId,
            mode = ses.mode,
            todayEpochDay = today,
            readAllExplanations = ses.allExplanationsRead,
            rushedAnswersCount = ses.rushedCount,
            flags = state.flags
        )
        val xpGained = updatedStreak.xp - state.streak.xp

        var updatedProfile = state.profile
        var updatedAreaMap = state.areaProgress
        if (ses.mode == SessionMode.STARTER) {
            val grouped = ses.questions.mapIndexed { idx, q ->
                val wasRight = idx < ses.correctCount
                q.area to (q.difficultyLevel to wasRight)
            }.groupBy({ it.first }, { it.second })

            updatedAreaMap = state.areaProgress.mapValues { (area, prog) ->
                val list = grouped[area] ?: emptyList()
                val (lvl, initRating) = EloEngine.computeStarterLevel(list)
                prog.copy(
                    starterLevel = lvl,
                    rating = (prog.rating + initRating) / 2.0
                )
            }
            updatedProfile = state.profile.copy(starterCheckComplete = true, onboardingComplete = true)
        }

        val elapsedMs = (System.currentTimeMillis() - ses.sessionStartTimeMs).coerceAtLeast(1000L)

        // Game Expansion reward + 3-Star performance formula (Accuracy + Speed + Combo/Hints)
        var nextGameProgress = state.gameProgress
        var starsEarned = GameEngine.starsForPerformance(
            correctCount = ses.correctCount,
            totalQuestions = ses.questions.size,
            elapsedMillis = elapsedMs,
            hintsUsed = ses.totalHintsUsed,
            bestCombo = ses.bestCombo
        )
        var sparksEarned = 0
        var boltRefunded = false
        var collectedFact: FunFactCard? = null
        var goldenPageWorldTitle: String? = null
        var finalChallengeRoom: ChallengeRoomModel? = null

        val taskId = ses.taskId
        if (taskId != null) {
            val bpTask = BlueprintCatalog.findTask(taskId)
            val bpChapter = bpTask?.let { BlueprintCatalog.findChapter(it.chapterId) }
            val bpUnit = bpTask?.let { BlueprintCatalog.findUnit(it.unitId) }
            val accPct = if (ses.questions.isNotEmpty()) (ses.correctCount * 100) / ses.questions.size else 0
            val twist = ses.twist ?: TaskTwist.QUOS_CHOICE
            val alreadyCollected = nextGameProgress.collectedFacts.any { it.taskId == taskId }

            if (bpTask != null) {
                sparksEarned = GameEngine.sparksForTask(bpTask, twist, isNewFunFact = !alreadyCollected)
                val factCard = FunFactCard(
                    taskId = taskId,
                    worldId = bpTask.chapterId,
                    unitTitle = bpUnit?.title ?: bpChapter?.spec?.title ?: "Secret Island",
                    fact = bpTask.funFactText,
                    sourceNote = bpTask.funFactSource,
                    isFavorite = nextGameProgress.collectedFacts.firstOrNull { it.taskId == taskId }?.isFavorite ?: false,
                    isNew = !alreadyCollected
                )
                collectedFact = factCard

                val prevRecord = nextGameProgress.taskRecords[taskId]
                val updatedRecord = TaskRecord(
                    taskId = taskId,
                    stars = maxOf(prevRecord?.stars ?: 0, starsEarned),
                    bestAccuracyPct = maxOf(prevRecord?.bestAccuracyPct ?: 0, accPct),
                    playCount = (prevRecord?.playCount ?: 0) + 1,
                    twistUsed = twist.label
                )

                val isGuardian = bpTask.type == TaskType.GUARDIAN
                val nextPages = if (isGuardian && bpChapter != null) {
                    goldenPageWorldTitle = bpChapter.spec.title
                    nextGameProgress.restoredPages + bpChapter.spec.id
                } else nextGameProgress.restoredPages

                val nextStickers = if (bpChapter != null && (bpTask.type == TaskType.BOSS || bpTask.type == TaskType.GUARDIAN)) {
                    nextGameProgress.unlockedStickers + "sticker_${bpChapter.spec.id}_${bpTask.type.name.lowercase()}"
                } else nextGameProgress.unlockedStickers

                val canRefundBolt = !state.effectiveAgeMode.isUnder13 && starsEarned >= 2
                boltRefunded = canRefundBolt
                val nextBolts = if (canRefundBolt) {
                    (nextGameProgress.energyBolts + 1).coerceAtMost(nextGameProgress.maxEnergyBolts)
                } else nextGameProgress.energyBolts

                val nextMinutesKids = if (state.effectiveAgeMode.isUnder13) {
                    nextGameProgress.kidsMinutesPlayedToday + 2
                } else nextGameProgress.kidsMinutesPlayedToday

                val nextFacts = if (alreadyCollected) {
                    nextGameProgress.collectedFacts
                } else {
                    nextGameProgress.collectedFacts + factCard
                }

                nextGameProgress = nextGameProgress.copy(
                    sparks = nextGameProgress.sparks + sparksEarned,
                    energyBolts = nextBolts,
                    kidsMinutesPlayedToday = nextMinutesKids,
                    kidsLastPlayedDay = today,
                    continuousSessionMinutes = nextGameProgress.continuousSessionMinutes + 3,
                    taskRecords = nextGameProgress.taskRecords + (taskId to updatedRecord),
                    restoredPages = nextPages,
                    unlockedStickers = nextStickers,
                    collectedFacts = nextFacts
                )
            }
        } else if (ses.mode == SessionMode.SHARE_CHALLENGE && ses.challengeRoomCode != null) {
            val activeRoom = state.activeChallengeRoom
            val timeLimit = ses.challengeTimeLimitSec ?: activeRoom?.timeLimitSeconds ?: 90
            val duelScore = GameEngine.scoreChallenge(
                correctCount = ses.correctCount,
                totalQuestions = ses.questions.size,
                elapsedMillis = elapsedMs,
                timeLimitSeconds = timeLimit,
                bestCombo = ses.bestCombo
            )
            sparksEarned = 5 + starsEarned * 2
            nextGameProgress = nextGameProgress.copy(sparks = nextGameProgress.sparks + sparksEarned)

            if (state.signedInUid != null && activeRoom != null && activeRoom.hostUid != "offline_local") {
                val roomCode = activeRoom.roomCode
                val repo = cloudRepoOrNull()
                if (repo != null) {
                    viewModelScope.launch {
                        val res = repo.submitChallengeResult(roomCode, duelScore, ses.correctCount, elapsedMs)
                        res.onSuccess { updatedRoom ->
                            _uiState.update { cur ->
                                val won = updatedRoom.status == "FINISHED" && updatedRoom.winnerUid == cur.signedInUid
                                val nextProfile = if (won) {
                                    cur.profile.copy(
                                        challengeWins = cur.profile.challengeWins + 1,
                                        challengePlayed = cur.profile.challengePlayed + 1
                                    )
                                } else {
                                    cur.profile.copy(challengePlayed = cur.profile.challengePlayed + 1)
                                }
                                val curSes = cur.activeSession
                                cur.copy(
                                    profile = nextProfile,
                                    activeChallengeRoom = updatedRoom,
                                    activeSession = curSes?.copy(
                                        summary = curSes.summary?.copy(challengeRoom = updatedRoom)
                                    )
                                )
                            }
                            persist()
                            syncCloudProfileIfSignedIn()
                        }
                    }
                }
                finalChallengeRoom = activeRoom.copy(
                    hostFinished = if (activeRoom.hostUid == state.signedInUid) true else activeRoom.hostFinished,
                    hostScore = if (activeRoom.hostUid == state.signedInUid) duelScore else activeRoom.hostScore,
                    hostCorrect = if (activeRoom.hostUid == state.signedInUid) ses.correctCount else activeRoom.hostCorrect,
                    hostElapsedMs = if (activeRoom.hostUid == state.signedInUid) elapsedMs else activeRoom.hostElapsedMs,
                    guestFinished = if (activeRoom.guestUid == state.signedInUid) true else activeRoom.guestFinished,
                    guestScore = if (activeRoom.guestUid == state.signedInUid) duelScore else activeRoom.guestScore,
                    guestCorrect = if (activeRoom.guestUid == state.signedInUid) ses.correctCount else activeRoom.guestCorrect,
                    guestElapsedMs = if (activeRoom.guestUid == state.signedInUid) elapsedMs else activeRoom.guestElapsedMs
                )
            } else if (activeRoom != null) {
                // Offline Practice Duel vs deterministic pace benchmark
                val botCorrect = (ses.questions.size - 1).coerceAtLeast(1)
                val botElapsed = (ses.questions.size * 11_000L).coerceAtMost(timeLimit * 1000L)
                val botScore = GameEngine.scoreChallenge(botCorrect, ses.questions.size, botElapsed, timeLimit, 2)
                val playerWon = when {
                    ses.correctCount != botCorrect -> ses.correctCount > botCorrect
                    duelScore != botScore -> duelScore > botScore
                    else -> elapsedMs <= botElapsed
                }
                finalChallengeRoom = activeRoom.copy(
                    status = "FINISHED",
                    hostFinished = true,
                    hostScore = duelScore,
                    hostCorrect = ses.correctCount,
                    hostElapsedMs = elapsedMs,
                    guestName = "Quo Pace Bot",
                    guestFinished = true,
                    guestScore = botScore,
                    guestCorrect = botCorrect,
                    guestElapsedMs = botElapsed,
                    winnerUid = if (playerWon) activeRoom.hostUid else "quo_bot",
                    winnerName = if (playerWon) activeRoom.hostName else "Quo Pace Bot"
                )
                updatedProfile = updatedProfile.copy(
                    challengeWins = updatedProfile.challengeWins + if (playerWon) 1 else 0,
                    challengePlayed = updatedProfile.challengePlayed + 1
                )
            }
        }

        val summary = SessionSummaryState(
            mode = ses.mode,
            totalQuestions = ses.questions.size,
            correctCount = ses.correctCount,
            xpGained = xpGained,
            streakBefore = streakBefore,
            streakAfter = updatedStreak.currentStreak,
            milestoneTitle = milestoneHit?.title,
            areasPractised = ses.questions.map { it.area }.distinct(),
            nextReviewCount = state.reviewEntries.count { it.nextReviewEpochDay <= today + 1L },
            isStarterCheck = ses.mode == SessionMode.STARTER,
            starterResults = updatedAreaMap,
            taskId = taskId,
            taskSkin = ses.taskSkin,
            worldTitle = ses.worldId?.let { BlueprintCatalog.findChapter(it)?.spec?.title },
            starsEarned = starsEarned,
            sparksEarned = sparksEarned,
            boltRefunded = boltRefunded,
            funFact = collectedFact,
            goldenPageRestoredWorld = goldenPageWorldTitle,
            elapsedMillis = elapsedMs,
            bestCombo = ses.bestCombo,
            totalHintsUsed = ses.totalHintsUsed,
            challengeRoom = finalChallengeRoom
        )

        val breakLimitMin = if (state.effectiveAgeMode.isUnder13) 20 else 45
        val showBreak = nextGameProgress.continuousSessionMinutes >= breakLimitMin

        _uiState.update {
            it.copy(
                profile = updatedProfile,
                streak = updatedStreak,
                areaProgress = updatedAreaMap,
                gameProgress = nextGameProgress,
                activeChallengeRoom = finalChallengeRoom ?: it.activeChallengeRoom,
                showBreakReminderDialog = showBreak,
                activeSession = ses.copy(summary = summary, feedback = null)
            )
        }
        persist()
        syncCloudProfileIfSignedIn()
    }

    fun closeSession() {
        tts.stop()
        _uiState.update { it.copy(activeSession = null) }
    }

    fun reportCurrentQuestion(reason: String) {
        val q = _uiState.value.activeSession?.currentQuestion ?: return
        viewModelScope.launch(Dispatchers.IO) {
            storage.saveReport(q.id, q.generator?.seed, reason)
        }
        _uiState.update { state ->
            val ses = state.activeSession ?: return@update state
            state.copy(
                activeSession = ses.copy(reportedItemIds = ses.reportedItemIds + q.id),
                toastMessage = "Report saved with seed ${q.generator?.seed ?: 0}. Thank you for helping keep questions clear."
            )
        }
    }

    // --- Monetization, Rewarded Ad (mock), Friends, Parent, Account Deletion ---

    fun setShowPaywall(show: Boolean) {
        _uiState.update { it.copy(showPaywall = show) }
    }

    fun toggleMockPremium(active: Boolean) {
        _uiState.update {
            it.copy(
                profile = it.profile.copy(isPremium = active),
                showPaywall = false,
                toastMessage = if (active) "KnowIQ Plus preview enabled (mock)." else "Returned to Free plan."
            )
        }
        persist()
    }

    fun watchMockRewardedAd(simulateFailure: Boolean = false) {
        val state = _uiState.value
        if (!state.effectiveAgeMode.isAdult || !state.isOnline) return
        if (simulateFailure) {
            _uiState.update {
                it.copy(rewardedAdError = "Ad failed to load right now. Your streak is safe—try again later or practise free review items.")
            }
            return
        }
        val nextStreak = AuthorityService.grantRewardedAdTry(state.streak, isAdult = true)
        _uiState.update {
            it.copy(
                streak = nextStreak,
                showRewardedAdPrompt = false,
                rewardedAdError = null,
                toastMessage = "+1 extra 10-question session unlocked!"
            )
        }
        persist()
    }

    fun dismissRewardedAdPrompt() {
        _uiState.update { it.copy(showRewardedAdPrompt = false, rewardedAdError = null) }
    }

    fun blockFriend(friendId: String) {
        _uiState.update { it.copy(blockedFriendIds = it.blockedFriendIds + friendId, toastMessage = "User blocked and hidden.") }
        persist()
    }

    fun runEngineLabSimulation() {
        val rng = SeededRng(4242L)
        val trueSkills = listOf(800.0, 1000.0, 1200.0)
        val pool = SessionPlanner.buildCatalog(2026L)
        val results = trueSkills.map { skill ->
            var userRating = 1000.0
            val recent = mutableListOf<Boolean>()
            var hits = 0
            val runs = 100
            for (step in 1..runs) {
                val action = EloEngine.evaluateSafetyNet(recent)
                val item = EloEngine.selectBestNextItem(pool, userRating, action)
                    ?: Generators.generateNumberSeries(step * 17L, 3)
                val pTrue = EloEngine.expectedSuccess(skill, item.itemRating, item.options.size == 4)
                val correct = rng.nextDouble() < pTrue
                if (correct) hits++
                recent.add(correct)
                val upd = EloEngine.updateRatings(
                    userRating = userRating,
                    userAreaAttempts = step,
                    itemRating = item.itemRating,
                    itemAttempts = 20,
                    correct = correct,
                    isFourOptionMcq = item.options.size == 4,
                    area = item.area,
                    timeTakenMs = 3500L
                )
                userRating = upd.newUserRating
            }
            EngineSimResult(
                label = "Sim Skill ${skill.toInt()}",
                trueSkill = skill,
                finalRating = userRating,
                accuracyRate = hits.toDouble() / runs
            )
        }

        // Also validate 500 generated items pass ItemValidators
        var failures = 0
        for (i in 1..500) {
            val lvl = (i % 5) + 1
            val item = when (i % 5) {
                0 -> Generators.generateNumberSeries(i * 13L, lvl)
                1 -> Generators.generateMatrix(i * 17L, lvl)
                2 -> Generators.generateRotation(i * 19L, lvl)
                3 -> Generators.generateMemoryGrid(i * 23L, lvl)
                else -> Generators.generateSymbolSearch(i * 29L, lvl)
            }
            if (!ItemValidators.validate(item).valid) failures++
        }

        _uiState.update {
            it.copy(
                engineSimResults = results,
                toastMessage = "Engine Lab complete · 500 generated items checked ($failures validator failures)."
            )
        }
    }

    fun updateContentStatus(itemId: String, status: ItemStatus) {
        _uiState.update { it.copy(contentStatuses = it.contentStatuses + (itemId to status)) }
    }

    fun startWorldTask(taskId: String, isDailySpark: Boolean = false) {
        val state = _uiState.value
        val today = state.effectiveEpochDay
        val task = BlueprintCatalog.findTask(taskId) ?: return
        val chapter = BlueprintCatalog.findChapter(task.chapterId) ?: return
        val isUnder13 = state.effectiveAgeMode.isUnder13

        // Kids play-time limit check (no energy bar for under-13!)
        if (isUnder13 && state.gameProgress.kidsMinutesPlayedToday >= state.gameProgress.kidsDailyLimitMinutes && !isDailySpark) {
            _uiState.update { it.copy(showBreakReminderDialog = true) }
            return
        }

        val refreshed = GameEngine.regenerateEnergyIfDue(state.gameProgress, System.currentTimeMillis(), state.profile.isPremium)
        // 13+ uses Energy Bolts (Daily Spark is ALWAYS free!)
        if (!isUnder13 && !isDailySpark && refreshed.energyBolts <= 0) {
            _uiState.update { it.copy(gameProgress = refreshed, showEnergyRefillDialog = true) }
            return
        }

        val nextBolts = if (!isUnder13 && !isDailySpark) {
            (refreshed.energyBolts - 1).coerceAtLeast(0)
        } else refreshed.energyBolts

        val playCount = refreshed.taskRecords[taskId]?.playCount ?: 0
        val plan = GameEngine.planTaskQuestions(
            task = task,
            chapter = chapter,
            ageMode = state.effectiveAgeMode,
            language = state.profile.language,
            todayEpochDay = today,
            areaProgress = state.areaProgress,
            reviewQueue = state.reviewEntries,
            mistakes = state.mistakes,
            playCount = playCount
        )

        val sessionMode = when {
            isDailySpark -> SessionMode.DAILY_SPARK
            task.type == TaskType.BOSS -> SessionMode.BOSS_GATEKEEPER
            task.type == TaskType.GUARDIAN -> SessionMode.GUARDIAN_SHOWDOWN
            else -> SessionMode.WORLD_TASK
        }

        _uiState.update {
            it.copy(
                pendingMysteryTask = null,
                gameProgress = refreshed.copy(
                    energyBolts = nextBolts,
                    lastBoltRegenMs = if (refreshed.lastBoltRegenMs == 0L) System.currentTimeMillis() else refreshed.lastBoltRegenMs
                ),
                activeSession = ActiveSessionState(
                    sessionId = UUID.randomUUID().toString(),
                    mode = sessionMode,
                    questions = plan.questions,
                    currentIndex = 0,
                    questionStartTimeMs = System.currentTimeMillis(),
                    taskId = task.id,
                    taskType = task.type,
                    taskSkin = task.skin,
                    worldId = chapter.spec.id,
                    worldGuideName = "${chapter.spec.guideName} ${chapter.spec.guideSpecies}",
                    worldAccentHex = chapter.spec.accentColorHex,
                    twist = plan.twist,
                    beatLabels = plan.beatLabels,
                    showIntroBanner = true
                )
            )
        }
        persist()
    }

    fun dismissTaskIntroBanner() {
        _uiState.update { s ->
            val ses = s.activeSession ?: return@update s
            s.copy(activeSession = ses.copy(showIntroBanner = false))
        }
    }

    fun requestMysteryReveal(task: BlueprintTask) {
        _uiState.update { it.copy(pendingMysteryTask = task) }
    }

    fun dismissMysteryReveal() {
        _uiState.update { it.copy(pendingMysteryTask = null) }
    }

    fun dismissBreakReminder() {
        _uiState.update {
            it.copy(
                showBreakReminderDialog = false,
                gameProgress = it.gameProgress.copy(continuousSessionMinutes = 0)
            )
        }
    }

    fun dismissEnergyRefillDialog() {
        _uiState.update { it.copy(showEnergyRefillDialog = false) }
    }

    fun watchRewardedAdForBolts() {
        val state = _uiState.value
        if (!state.effectiveAgeMode.isAdult || !state.isOnline) return
        val nextBolts = (state.gameProgress.energyBolts + 3).coerceAtMost(state.gameProgress.maxEnergyBolts)
        _uiState.update {
            it.copy(
                showEnergyRefillDialog = false,
                gameProgress = it.gameProgress.copy(energyBolts = nextBolts),
                toastMessage = "+3 Energy Bolts refilled!"
            )
        }
        persist()
    }

    fun buyOrEquipWardrobeItem(item: QuoWardrobeItem) {
        _uiState.update { state ->
            val gp = state.gameProgress
            if (item.id in gp.ownedWardrobeIds) {
                state.copy(
                    gameProgress = gp.copy(equippedWardrobeId = item.id),
                    toastMessage = "Equipped ${item.title}!"
                )
            } else if (gp.sparks >= item.costSparks) {
                state.copy(
                    gameProgress = gp.copy(
                        sparks = gp.sparks - item.costSparks,
                        ownedWardrobeIds = gp.ownedWardrobeIds + item.id,
                        equippedWardrobeId = item.id
                    ),
                    toastMessage = "Unlocked ${item.title} with ${item.costSparks} Sparks!"
                )
            } else {
                state.copy(toastMessage = "Earn ${item.costSparks - gp.sparks} more Sparks by completing tasks!")
            }
        }
        persist()
    }

    fun toggleFavoriteFunFact(taskId: String) {
        _uiState.update { state ->
            val updated = state.gameProgress.collectedFacts.map {
                if (it.taskId == taskId) it.copy(isFavorite = !it.isFavorite, isNew = false) else it
            }
            state.copy(gameProgress = state.gameProgress.copy(collectedFacts = updated))
        }
        persist()
    }

    fun reportFunFact(taskId: String) {
        viewModelScope.launch(Dispatchers.IO) {
            storage.saveReport(taskId, null, "Fun Fact verification report")
        }
        _uiState.update { state ->
            val updated = state.gameProgress.collectedFacts.map {
                if (it.taskId == taskId) it.copy(reported = true) else it
            }
            state.copy(
                gameProgress = state.gameProgress.copy(collectedFacts = updated),
                toastMessage = "Fun Fact flagged for source review. Thank you!"
            )
        }
        persist()
    }

    fun updateKidsDailyLimit(minutes: Int) {
        _uiState.update { state ->
            state.copy(
                gameProgress = state.gameProgress.copy(kidsDailyLimitMinutes = minutes.coerceIn(10, 60))
            )
        }
        persist()
    }

    fun toggleDevUnlockAllWorlds() {
        _uiState.update { state ->
            val next = !state.gameProgress.unlockAllDevOverride
            state.copy(
                gameProgress = state.gameProgress.copy(unlockAllDevOverride = next),
                toastMessage = if (next) "All 10 Worlds & 112 Units unlocked (Dev)." else "Standard unlock rules restored."
            )
        }
        persist()
    }

    fun runWorldEngineLabSimulation() {
        val sims = GameEngine.simulateThousandPlayersAcrossWorlds()
        _uiState.update {
            it.copy(
                worldSimResults = sims,
                toastMessage = "1,000-player World Simulation complete across Worlds 1–5."
            )
        }
    }

    fun markWorldVisited(chapterId: String) {
        _uiState.update { state ->
            if (chapterId in state.gameProgress.visitedWorldIds) state
            else state.copy(
                gameProgress = state.gameProgress.copy(
                    visitedWorldIds = state.gameProgress.visitedWorldIds + chapterId
                )
            )
        }
        persist()
    }

    fun toggleAmbientAudio(chapterId: String? = null) {
        _uiState.update { state ->
            val next = !state.gameProgress.ambientAudioEnabled
            ambientAudio.setEnabled(next, chapterId)
            state.copy(
                gameProgress = state.gameProgress.copy(ambientAudioEnabled = next),
                toastMessage = if (next) "World ambient chimes enabled." else "Ambient audio muted."
            )
        }
        persist()
    }

    fun unlockStickerWithSparks(sticker: StickerSpec) {
        _uiState.update { state ->
            val gp = state.gameProgress
            when {
                sticker.id in gp.unlockedStickers -> state
                sticker.bossUnlockedOnly -> state.copy(toastMessage = "Clear ${sticker.chapterId}'s World Guardian to earn this rare crest!")
                gp.sparks >= sticker.costSparks -> state.copy(
                    gameProgress = gp.copy(
                        sparks = gp.sparks - sticker.costSparks,
                        unlockedStickers = gp.unlockedStickers + sticker.id
                    ),
                    toastMessage = "Added ${sticker.title} to your Sticker Album!"
                )
                else -> state.copy(toastMessage = "Earn ${sticker.costSparks - gp.sparks} more Sparks to unlock ${sticker.title}!")
            }
        }
        persist()
    }

    fun generateDevContentBatchDraft() {
        _uiState.update { state ->
            state.copy(
                extraDraftBatchCount = state.extraDraftBatchCount + 10,
                toastMessage = "+10 new Draft templates queued for editorial review."
            )
        }
    }

    // --- Google Sign-In & Share-Code Challenge Arena ---

    fun signInWithGoogle(context: android.content.Context) {
        val auth = KnowIqCloudBridge.authOrNull(context)
        if (auth == null) {
            _uiState.update { it.copy(authErrorMessage = "Cloud services unavailable offline.") }
            return
        }
        _uiState.update { it.copy(isAuthBusy = true, authErrorMessage = null) }
        viewModelScope.launch {
            val res = KnowIqGoogleAuthHelper.signInWithGoogleButton(context, auth)
            res.onSuccess { user ->
                val email = user.email
                val inferred = AgeInference.inferFromEmailAndRole(email, _uiState.value.profile.occupationRole)
                _uiState.update { cur ->
                    val nextNick = if (cur.profile.nickname == "Explorer" && !user.displayName.isNullOrBlank()) {
                        user.displayName!!.take(28)
                    } else cur.profile.nickname
                    val preserveUnder13 = cur.profile.onboardingComplete && cur.profile.ageMode.isUnder13
                    cur.copy(
                        isAuthBusy = false,
                        signedInUid = user.uid,
                        signedInEmail = email,
                        authErrorMessage = null,
                        profile = cur.profile.copy(
                            nickname = nextNick,
                            accountEmail = email,
                            isGuest = false,
                            ageMode = if (preserveUnder13) cur.profile.ageMode else inferred.ageMode,
                            inferredBirthYearHint = if (preserveUnder13) cur.profile.inferredBirthYearHint else inferred.birthYearHint
                        ),
                        toastMessage = "Signed in as ${email ?: nextNick}!"
                    )
                }
                persist()
                syncCloudProfileIfSignedIn()
                attachChallengeListListener()
            }.onFailure { err ->
                _uiState.update {
                    it.copy(
                        isAuthBusy = false,
                        authErrorMessage = err.message ?: "Google Sign-In cancelled."
                    )
                }
            }
        }
    }

    fun signOutGoogle(context: android.content.Context) {
        challengesListJob?.cancel()
        activeRoomJob?.cancel()
        val auth = KnowIqCloudBridge.authOrNull(context) ?: return
        viewModelScope.launch {
            KnowIqGoogleAuthHelper.signOut(context, auth)
            _uiState.update {
                it.copy(
                    signedInUid = null,
                    signedInEmail = null,
                    myChallenges = emptyList(),
                    activeChallengeRoom = null,
                    toastMessage = "Signed out safely."
                )
            }
        }
    }

    fun clearChallengeError() {
        _uiState.update { it.copy(challengeError = null) }
    }

    fun leaveChallengeRoom() {
        activeRoomJob?.cancel()
        _uiState.update { it.copy(activeChallengeRoom = null, challengeError = null) }
    }

    fun createShareChallenge(
        mode: ChallengeMode,
        worldId: String,
        questionCount: Int,
        timeLimitSeconds: Int
    ) {
        val state = _uiState.value
        val seed = kotlin.math.abs(System.currentTimeMillis() xor state.profile.nickname.hashCode().toLong()) % 900_000L + 1000L
        val title = "${mode.label} · ${if (worldId == "ALL") "All Worlds" else worldId}"

        val repo = cloudRepoOrNull()
        if (state.signedInUid != null && repo != null && state.isOnline) {
            _uiState.update { it.copy(challengeBusy = true, challengeError = null) }
            viewModelScope.launch {
                val res = repo.createChallengeRoom(
                    hostName = state.profile.nickname,
                    title = title,
                    mode = mode,
                    worldId = worldId,
                    questionCount = questionCount,
                    timeLimitSeconds = timeLimitSeconds,
                    seed = seed
                )
                res.onSuccess { room ->
                    _uiState.update {
                        it.copy(
                            challengeBusy = false,
                            activeChallengeRoom = room,
                            toastMessage = "Share Code ${room.roomCode} ready!"
                        )
                    }
                    attachActiveRoomListener(room.roomCode)
                }.onFailure { err ->
                    _uiState.update {
                        it.copy(challengeBusy = false, challengeError = err.message ?: "Could not create room.")
                    }
                }
            }
        } else {
            // Instant offline / guest practice duel room with shareable seed code
            val code = KnowIqCloudRepository.generateShortShareCode()
            val offlineRoom = ChallengeRoomModel(
                roomCode = code,
                hostUid = "offline_local",
                hostName = state.profile.nickname,
                title = title,
                mode = mode,
                worldId = worldId,
                questionCount = questionCount,
                timeLimitSeconds = timeLimitSeconds,
                seed = seed,
                status = "WAITING",
                participantUids = listOf("offline_local")
            )
            _uiState.update {
                it.copy(
                    activeChallengeRoom = offlineRoom,
                    challengeError = null,
                    toastMessage = "Practice Duel $code created! Sign in with Google for live cloud multiplayer."
                )
            }
        }
    }

    fun joinShareChallenge(rawCode: String) {
        val state = _uiState.value
        val code = KnowIqCloudRepository.sanitizeRoomCode(rawCode)
        if (code == null) {
            _uiState.update { it.copy(challengeError = "Enter a valid Share Code (e.g. IQ7K2M).") }
            return
        }
        val repo = cloudRepoOrNull()
        if (state.signedInUid != null && repo != null && state.isOnline) {
            _uiState.update { it.copy(challengeBusy = true, challengeError = null) }
            viewModelScope.launch {
                val res = repo.joinChallengeRoom(code, state.profile.nickname)
                res.onSuccess { room ->
                    _uiState.update {
                        it.copy(challengeBusy = false, activeChallengeRoom = room)
                    }
                    attachActiveRoomListener(room.roomCode)
                    startChallengeRace(room)
                }.onFailure { err ->
                    _uiState.update {
                        it.copy(challengeBusy = false, challengeError = err.message ?: "Code not found.")
                    }
                }
            }
        } else {
            _uiState.update {
                it.copy(challengeError = "Sign in with Google while online to join a friend's live room.")
            }
        }
    }

    fun startChallengeRace(room: ChallengeRoomModel) {
        val state = _uiState.value
        val questions = GameEngine.generateChallengeQuestions(
            mode = room.mode,
            worldId = room.worldId,
            questionCount = room.questionCount,
            seed = room.seed,
            ageMode = state.effectiveAgeMode,
            language = state.profile.language
        )
        val now = System.currentTimeMillis()
        _uiState.update {
            it.copy(
                activeChallengeRoom = room,
                activeSession = ActiveSessionState(
                    sessionId = "duel_${room.roomCode}_$now",
                    mode = SessionMode.SHARE_CHALLENGE,
                    questions = questions,
                    currentIndex = 0,
                    sessionStartTimeMs = now,
                    questionStartTimeMs = now,
                    challengeRoomCode = room.roomCode,
                    challengeTimeLimitSec = room.timeLimitSeconds
                )
            )
        }
    }

    fun finishTimedChallengeEarly() {
        val ses = _uiState.value.activeSession ?: return
        if (ses.summary != null || !ses.isChallengeSession) return
        // Advance current index to last so nextQuestionOrFinish finalizes score immediately
        _uiState.update {
            it.copy(activeSession = ses.copy(currentIndex = ses.questions.lastIndex, feedback = null))
        }
        nextQuestionOrFinish()
    }

    fun deleteAllUserData(onComplete: () -> Unit) {
        challengesListJob?.cancel()
        activeRoomJob?.cancel()
        viewModelScope.launch {
            val app = getApplication<Application>()
            val repo = cloudRepoOrNull()
            val auth = KnowIqCloudBridge.authOrNull(app)
            withContext(Dispatchers.IO) {
                repo?.deleteUserCloudData()
                if (auth != null) {
                    KnowIqGoogleAuthHelper.signOut(app, auth)
                }
                persistMutex.withLock {
                    storage.wipeAllData()
                }
            }
            _uiState.value = KnowIqUiState(isLoading = false)
            onComplete()
        }
    }

    override fun onCleared() {
        challengesListJob?.cancel()
        activeRoomJob?.cancel()
        tts.shutdown()
        super.onCleared()
    }
}
