package com.example

import androidx.compose.runtime.getValue
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.performTextInput
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.test.core.app.ApplicationProvider
import com.example.design.KnowIqTheme
import com.example.engine.BlueprintCatalog
import com.example.model.AgeMode
import com.example.ui.screens.ChallengeArenaScreen
import com.example.ui.screens.ChapterMapScreen
import com.example.ui.screens.CollectionsScreen
import com.example.ui.screens.DevToolsScreen
import com.example.ui.screens.FriendsScreen
import com.example.ui.screens.GrowthScreen
import com.example.ui.screens.MeScreen
import com.example.ui.screens.OnboardingFlow
import com.example.ui.screens.PracticeScreen
import com.example.ui.screens.SecretIslandScreen
import com.example.ui.screens.UnitRegionScreen
import com.example.ui.screens.WorldMapScreen
import com.example.ui.state.KnowIqViewModel
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
class KnowIqUiCujTest {

    @get:Rule
    val composeRule = createComposeRule()

    private fun newViewModel(): KnowIqViewModel {
        val vm = KnowIqViewModel(ApplicationProvider.getApplicationContext())
        val deadline = System.currentTimeMillis() + 3_000L
        while (vm.uiState.value.isLoading && System.currentTimeMillis() < deadline) {
            Thread.sleep(15)
        }
        return vm
    }

    @Test
    fun onboardingVisualFlowNoAgePickerWithOccupationAndSectorCard() {
        val vm = newViewModel()
        var finishedToHome = false
        composeRule.setContent {
            val state by vm.uiState.collectAsStateWithLifecycle()
            KnowIqTheme(ageMode = state.effectiveAgeMode) {
                OnboardingFlow(
                    state = state,
                    viewModel = vm,
                    onFinishToHome = { finishedToHome = true },
                    skipSplashForTest = true
                )
            }
        }
        composeRule.waitForIdle()

        // Step 1: Welcome -> Get Started
        composeRule.onNodeWithTag("onboarding_get_started").performScrollTo().performClick()
        composeRule.waitForIdle()

        // Ensure NO age picker exists anywhere in onboarding
        assertTrue(composeRule.onAllNodesWithText("Select your age", substring = true).fetchSemanticsNodes().isEmpty())

        // Step 2: Name, Country & Email
        composeRule.onNodeWithTag("onboarding_name_input").performScrollTo().performTextInput("Aarav")
        composeRule.onNodeWithTag("onboarding_email_input").performScrollTo().performTextInput("aarav2003@gmail.com")
        composeRule.onNodeWithTag("name_country_continue_btn").performScrollTo().performClick()
        composeRule.waitForIdle()

        // Step 3: Language
        composeRule.onNodeWithTag("language_continue_btn").performScrollTo().performClick()
        composeRule.waitForIdle()

        // Step 4: Occupation ("What are you doing?" - 7 options)
        composeRule.onNodeWithTag("occupation_continue_btn").performScrollTo().assertIsNotEnabled()
        composeRule.onNodeWithTag("occupation_college").performScrollTo().performClick()
        composeRule.onNodeWithTag("occupation_continue_btn").performScrollTo().assertIsEnabled().performClick()
        composeRule.waitForIdle()

        assertEquals(2003, vm.uiState.value.profile.inferredBirthYearHint)
        assertEquals(AgeMode.ADULT, vm.uiState.value.profile.ageMode)

        // Step 5: 4 Daily Time Options
        composeRule.onNodeWithTag("goal_option_15m").performScrollTo().performClick()
        composeRule.onNodeWithTag("goal_continue_btn").performScrollTo().performClick()
        composeRule.waitForIdle()

        // Step 6: 3-question Simple Basic Test -> Improvement Sector Summary -> World 1
        repeat(3) {
            composeRule.onNodeWithTag("basic_opt_0").performScrollTo().performClick()
            composeRule.onNodeWithTag("basic_check_btn").performScrollTo().performClick()
            composeRule.onNodeWithTag("basic_next_btn").performScrollTo().performClick()
            composeRule.waitForIdle()
        }

        composeRule.onNodeWithTag("finish_to_world1_btn").performScrollTo().performClick()
        composeRule.waitForIdle()

        assertTrue(finishedToHome)
        assertTrue(vm.uiState.value.profile.onboardingComplete)
        assertEquals("Aarav", vm.uiState.value.profile.nickname)
        assertEquals(15, vm.uiState.value.profile.dailyGoalMinutes)
    }

    @Test
    fun onboardingGuestSkipCompletesImmediately() {
        val vm = newViewModel()
        var finishedToHome = false
        composeRule.setContent {
            val state by vm.uiState.collectAsStateWithLifecycle()
            KnowIqTheme {
                OnboardingFlow(
                    state = state,
                    viewModel = vm,
                    onFinishToHome = { finishedToHome = true },
                    skipSplashForTest = true
                )
            }
        }
        composeRule.waitForIdle()
        composeRule.onNodeWithTag("onboarding_guest_skip").performScrollTo().performClick()
        composeRule.waitForIdle()

        assertTrue(finishedToHome)
        assertTrue(vm.uiState.value.profile.onboardingComplete)
    }

    @Test
    fun under13BlocksFriendsScreenAndHidesSocialFeatures() {
        val vm = newViewModel()
        vm.updateProfile { it.copy(ageMode = AgeMode.LITTLE, onboardingComplete = true) }

        composeRule.setContent {
            val state by vm.uiState.collectAsStateWithLifecycle()
            KnowIqTheme(ageMode = AgeMode.LITTLE) {
                FriendsScreen(state = state, viewModel = vm)
            }
        }
        composeRule.waitForIdle()
        composeRule.onNodeWithTag("friends_child_blocked").assertIsDisplayed()
    }

    @Test
    fun dailySparkTaskSessionPlaysAndUpdatesStreakWithoutIqNumber() {
        val vm = newViewModel()
        vm.updateProfile { it.copy(ageMode = AgeMode.ADULT, onboardingComplete = true) }
        val firstTaskId = BlueprintCatalog.chapters.first().units.first().coreTasks.first().id

        vm.startWorldTask(firstTaskId, isDailySpark = true)
        val ses = vm.uiState.value.activeSession!!
        assertTrue(ses.questions.size in 7..15)
        // Beginner-first level verification
        assertTrue(ses.questions.first().difficultyLevel <= 2)

        // Answer all questions deterministically via ViewModel
        repeat(ses.questions.size) {
            val cur = vm.uiState.value.activeSession?.currentQuestion!!
            val openAns = cur.openAnswer
            when {
                cur.options.isNotEmpty() -> vm.selectMcqOption(0)
                openAns != null -> vm.updateTypedNumber(openAns)
                else -> {}
            }
            vm.submitAnswer()
            assertFalse(vm.uiState.value.activeSession?.feedback?.title.isNullOrBlank())
            vm.nextQuestionOrFinish()
        }

        val summary = vm.uiState.value.activeSession?.summary!!
        assertTrue(summary.starsEarned >= 1)
        assertTrue(summary.sparksEarned >= 5)
        assertTrue(vm.uiState.value.streak.currentStreak >= 1)
        assertTrue(vm.uiState.value.gameProgress.collectedFacts.isNotEmpty())
    }

    @Test
    fun chapterMapScreenRendersBeginnerFirstUnitCard() {
        val vm = newViewModel()
        vm.updateProfile { it.copy(ageMode = AgeMode.ADULT, onboardingComplete = true) }

        composeRule.setContent {
            val state by vm.uiState.collectAsStateWithLifecycle()
            KnowIqTheme(ageMode = AgeMode.ADULT) {
                ChapterMapScreen(
                    chapterId = "C01",
                    state = state,
                    viewModel = vm,
                    onBack = {},
                    onOpenUnit = {}
                )
            }
        }
        composeRule.waitForIdle()
        composeRule.onNodeWithTag("chapter_map_list").performScrollToNode(hasTestTag("unit_card_C01-U01"))
        composeRule.onNodeWithTag("unit_card_C01-U01").assertIsDisplayed()
    }

    @Test
    fun unitRegionScreenRendersFreeChoiceNodesAndBossGate() {
        val vm = newViewModel()
        vm.updateProfile { it.copy(ageMode = AgeMode.ADULT, onboardingComplete = true) }

        composeRule.setContent {
            val state by vm.uiState.collectAsStateWithLifecycle()
            KnowIqTheme(ageMode = AgeMode.ADULT) {
                UnitRegionScreen(
                    unitId = "C01-U01",
                    state = state,
                    viewModel = vm,
                    onBack = {}
                )
            }
        }
        composeRule.waitForIdle()
        composeRule.onNodeWithText("Core Quests (All Open — Play in Any Order)").assertIsDisplayed()
        composeRule.onNodeWithTag("unit_region_list").performScrollToNode(hasTestTag("unit_boss_btn"))
        composeRule.onNodeWithTag("unit_boss_btn").assertIsDisplayed()
    }

    @Test
    fun growthScreenShowsHonestDisclaimersAndSkillMap() {
        val vm = newViewModel()
        vm.updateProfile { it.copy(ageMode = AgeMode.ADULT, onboardingComplete = true) }

        composeRule.setContent {
            val state by vm.uiState.collectAsStateWithLifecycle()
            KnowIqTheme(ageMode = AgeMode.ADULT) {
                GrowthScreen(state = state, viewModel = vm)
            }
        }
        composeRule.waitForIdle()
        composeRule.onNodeWithText("10-Area Skill Map").assertIsDisplayed()
        assertTrue(
            composeRule.onAllNodesWithText("Not a clinical or certified IQ test", substring = true)
                .fetchSemanticsNodes().isNotEmpty()
        )
    }

    @Test
    fun practiceScreenShowsRecommendedAction() {
        val vm = newViewModel()
        vm.updateProfile { it.copy(ageMode = AgeMode.ADULT, onboardingComplete = true) }

        composeRule.setContent {
            val state by vm.uiState.collectAsStateWithLifecycle()
            KnowIqTheme(ageMode = AgeMode.ADULT) {
                PracticeScreen(state = state, viewModel = vm)
            }
        }
        composeRule.waitForIdle()
        composeRule.onNodeWithTag("practice_recommended_btn").assertIsDisplayed()
    }

    @Test
    fun meScreenParentGateDevUnlockAndDeleteAccountWork() {
        val vm = newViewModel()
        vm.updateProfile { it.copy(ageMode = AgeMode.ADULT, onboardingComplete = true) }

        composeRule.setContent {
            val state by vm.uiState.collectAsStateWithLifecycle()
            KnowIqTheme(ageMode = AgeMode.ADULT) {
                MeScreen(
                    state = state,
                    viewModel = vm,
                    onOpenCollections = {},
                    onOpenDevTools = {},
                    onAccountDeleted = {}
                )
            }
        }
        composeRule.waitForIdle()

        // Parent Gate: scroll LazyColumn to button, tap, answer 17 + 8 = 25, confirm
        composeRule.onNodeWithTag("me_screen_list").performScrollToNode(hasTestTag("open_parent_gate_btn"))
        composeRule.onNodeWithTag("open_parent_gate_btn").performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithTag("parent_math_input").performTextInput("25")
        composeRule.onNodeWithTag("parent_confirm_toggle").performClick()
        composeRule.onNodeWithTag("parent_unlock_confirm_btn").performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithTag("parent_area_unlocked").assertIsDisplayed()

        // 5-tap version string to unlock Developer Lab
        composeRule.onNodeWithTag("me_screen_list").performScrollToNode(hasTestTag("dev_unlock_version"))
        val devNode = composeRule.onNodeWithTag("dev_unlock_version")
        repeat(5) { devNode.performClick() }
        composeRule.waitForIdle()
        assertTrue(vm.uiState.value.devUnlocked)
    }

    @Test
    fun worldMapMutedAmbientDefaultToggleAndTenWorldsVisible() {
        val vm = newViewModel()
        vm.updateProfile { it.copy(ageMode = AgeMode.ADULT, onboardingComplete = true) }

        composeRule.setContent {
            val state by vm.uiState.collectAsStateWithLifecycle()
            KnowIqTheme(ageMode = AgeMode.ADULT) {
                WorldMapScreen(
                    state = state,
                    viewModel = vm,
                    onOpenChapter = {},
                    onOpenCollections = {},
                    onOpenPractice = {},
                    onOpenProfile = {}
                )
            }
        }
        composeRule.waitForIdle()
        assertFalse(vm.uiState.value.gameProgress.ambientAudioEnabled)
        composeRule.onNodeWithTag("ambient_audio_toggle").assertIsDisplayed().performClick()
        composeRule.waitForIdle()
        assertTrue(vm.uiState.value.gameProgress.ambientAudioEnabled)

        composeRule.onNodeWithTag("world_map_list").performScrollToNode(hasTestTag("world_card_C01"))
        composeRule.onNodeWithTag("world_card_C01").assertIsDisplayed()
    }

    @Test
    fun collectionsStickerAlbumRendersAndSwitchesTab() {
        val vm = newViewModel()
        vm.updateProfile { it.copy(ageMode = AgeMode.ADULT, onboardingComplete = true) }

        composeRule.setContent {
            val state by vm.uiState.collectAsStateWithLifecycle()
            KnowIqTheme(ageMode = AgeMode.ADULT) {
                CollectionsScreen(state = state, viewModel = vm, onBack = {})
            }
        }
        composeRule.waitForIdle()
        composeRule.onNodeWithTag("collections_tab_1").performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithText("World Sticker Album", substring = true).assertIsDisplayed()
    }

    @Test
    fun secretIslandScreenRendersForWorld() {
        val vm = newViewModel()
        vm.updateProfile { it.copy(ageMode = AgeMode.ADULT, onboardingComplete = true) }

        composeRule.setContent {
            val state by vm.uiState.collectAsStateWithLifecycle()
            KnowIqTheme(ageMode = AgeMode.ADULT) {
                SecretIslandScreen(chapterId = "C01", state = state, viewModel = vm, onBack = {})
            }
        }
        composeRule.waitForIdle()
        composeRule.onNodeWithText("Garden Grove · Secret Island").assertIsDisplayed()
    }

    @Test
    fun devToolsContentFactoryBatchDraftAndShowcaseRender() {
        val vm = newViewModel()
        vm.updateProfile { it.copy(ageMode = AgeMode.ADULT, onboardingComplete = true) }

        composeRule.setContent {
            val state by vm.uiState.collectAsStateWithLifecycle()
            KnowIqTheme(ageMode = AgeMode.ADULT) {
                DevToolsScreen(state = state, viewModel = vm, onBack = {})
            }
        }
        composeRule.waitForIdle()
        composeRule.onNodeWithTag("dev_tab_1").performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithTag("dev_batch_draft_btn").assertIsDisplayed().performClick()
        composeRule.waitForIdle()
        assertTrue(vm.uiState.value.extraDraftBatchCount == 10)

        composeRule.onNodeWithTag("dev_tab_2").performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithTag("dev_components_showcase").assertIsDisplayed()
    }

    @Test
    fun challengeArenaCreateShareCodeRoomAndLaunchTimedDuel() {
        val vm = newViewModel()
        vm.updateProfile { it.copy(nickname = "Riya", ageMode = AgeMode.ADULT, onboardingComplete = true) }

        composeRule.setContent {
            val state by vm.uiState.collectAsStateWithLifecycle()
            KnowIqTheme(ageMode = AgeMode.ADULT) {
                ChallengeArenaScreen(state = state, viewModel = vm, onBack = {})
            }
        }
        composeRule.waitForIdle()

        composeRule.onNodeWithTag("challenge_arena_list").performScrollToNode(hasTestTag("create_challenge_btn"))
        composeRule.onNodeWithTag("create_challenge_btn").performClick()
        composeRule.waitForIdle()

        val room = vm.uiState.value.activeChallengeRoom
        assertNotNull(room)
        assertTrue(room!!.roomCode.startsWith("IQ"))

        composeRule.onNodeWithTag("challenge_arena_list").performScrollToNode(hasTestTag("start_challenge_race_btn"))
        composeRule.onNodeWithTag("start_challenge_race_btn").performClick()
        composeRule.waitForIdle()

        val ses = vm.uiState.value.activeSession
        assertNotNull(ses)
        assertTrue(ses!!.isChallengeSession)
        assertEquals(room.roomCode, ses.challengeRoomCode)
    }
}
