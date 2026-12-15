package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoGraph
import androidx.compose.material.icons.filled.FitnessCenter
import androidx.compose.material.icons.filled.Group
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.outlined.AutoGraph
import androidx.compose.material.icons.outlined.FitnessCenter
import androidx.compose.material.icons.outlined.Group
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.example.data.StringsI18n
import com.example.design.KnowIqTheme
import com.example.design.KqBottomBar
import com.example.design.KqNight
import com.example.design.KqViolet
import com.example.design.LocalKnowIqPalette
import com.example.design.LocalKnowIqTokens
import com.example.design.NavTabSpec
import com.example.mascot.InfinitePathQuoRunner
import androidx.navigation.NavType
import androidx.navigation.navArgument
import com.example.ui.screens.ChallengeArenaScreen
import com.example.ui.screens.ChapterMapScreen
import com.example.ui.screens.CollectionsScreen
import com.example.ui.screens.DevToolsScreen
import com.example.ui.screens.EnergyRefillDialog
import com.example.ui.screens.FriendsScreen
import com.example.ui.screens.GentleBreakDialog
import com.example.ui.screens.GrowthScreen
import com.example.ui.screens.HomeScreen
import com.example.ui.screens.KnowIqPaywallDialog
import com.example.ui.screens.MeScreen
import com.example.ui.screens.MockRewardedAdDialog
import com.example.ui.screens.OnboardingFlow
import com.example.ui.screens.PracticeScreen
import com.example.ui.screens.SecretIslandScreen
import com.example.ui.screens.SessionScreen
import com.example.ui.screens.UnitRegionScreen
import com.example.ui.screens.WorldMapScreen
import com.example.ui.state.KnowIqViewModel

object Routes {
    const val HOME = "home"
    const val PRACTICE = "practice"
    const val GROWTH = "growth"
    const val FRIENDS = "friends"
    const val ME = "me"
    const val DEV_TOOLS = "dev_tools"
    const val CHAPTER = "chapter/{chapterId}"
    const val UNIT = "unit/{unitId}"
    const val SECRET_ISLAND = "secret_island/{chapterId}"
    const val COLLECTIONS = "collections"
    const val CHALLENGE = "challenge"
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            KnowIqRoot()
        }
    }
}

@Composable
fun KnowIqRoot(viewModel: KnowIqViewModel = viewModel()) {
    val state by viewModel.uiState.collectAsStateWithLifecycle()

    KnowIqTheme(
        themeMode = state.themeMode,
        ageMode = state.effectiveAgeMode,
        language = state.profile.language,
        comfort = state.comfort
    ) {
        val palette = LocalKnowIqPalette.current
        val tokens = LocalKnowIqTokens.current
        val copy = StringsI18n.get(state.profile.language)
        val snackbarHostState = remember { SnackbarHostState() }

        LaunchedEffect(state.toastMessage) {
            state.toastMessage?.let { msg ->
                snackbarHostState.showSnackbar(msg)
                viewModel.clearToast()
            }
        }

        if (state.showPaywall) {
            KnowIqPaywallDialog(state = state, viewModel = viewModel)
        }
        if (state.showRewardedAdPrompt) {
            MockRewardedAdDialog(state = state, viewModel = viewModel)
        }
        if (state.showEnergyRefillDialog) {
            EnergyRefillDialog(state = state, viewModel = viewModel)
        }
        if (state.showBreakReminderDialog) {
            GentleBreakDialog(state = state, viewModel = viewModel)
        }

        if (state.isLoading) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(KqNight),
                contentAlignment = Alignment.Center
            ) {
                InfinitePathQuoRunner(caption = "Loading...")
            }
            return@KnowIqTheme
        }

        val activeSession = state.activeSession
        if (activeSession != null) {
            SessionScreen(
                state = state,
                session = activeSession,
                viewModel = viewModel
            )
            return@KnowIqTheme
        }

        if (!state.profile.onboardingComplete) {
            OnboardingFlow(
                state = state,
                viewModel = viewModel,
                onFinishToHome = {}
            )
            return@KnowIqTheme
        }

        val navController = rememberNavController()
        val navBackStack by navController.currentBackStackEntryAsState()
        val currentRoute = navBackStack?.destination?.route ?: Routes.HOME

        val tabs = remember(tokens.showFriendsTab, tokens.navItemLimit, state.profile.language) {
            val all = mutableListOf(
                NavTabSpec(Routes.HOME, copy.navHome, Icons.Outlined.Home, Icons.Filled.Home),
                NavTabSpec(Routes.PRACTICE, copy.navPractice, Icons.Outlined.FitnessCenter, Icons.Filled.FitnessCenter),
                NavTabSpec(Routes.GROWTH, copy.navGrowth, Icons.Outlined.AutoGraph, Icons.Filled.AutoGraph)
            )
            if (tokens.showFriendsTab) {
                all.add(NavTabSpec(Routes.FRIENDS, copy.navFriends, Icons.Outlined.Group, Icons.Filled.Group))
            }
            all.add(NavTabSpec(Routes.ME, copy.navMe, Icons.Outlined.Person, Icons.Filled.Person))
            if (tokens.navItemLimit == 3) {
                listOf(all[0], all[1], all.last())
            } else {
                all
            }
        }

        val isExpandedWidth = LocalConfiguration.current.screenWidthDp >= 720
        var showBars = currentRoute != Routes.DEV_TOOLS

        Scaffold(
            modifier = Modifier.fillMaxSize(),
            containerColor = palette.background,
            snackbarHost = { SnackbarHost(snackbarHostState) },
            bottomBar = {
                if (showBars && !isExpandedWidth) {
                    KqBottomBar(
                        tabs = tabs,
                        currentRoute = currentRoute,
                        onSelect = { target ->
                            navController.navigate(target) {
                                popUpTo(Routes.HOME) { saveState = true }
                                launchSingleTop = true
                                restoreState = true
                            }
                        }
                    )
                }
            }
        ) { innerPadding ->
            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding)
            ) {
                if (showBars && isExpandedWidth) {
                    NavigationRail(
                        containerColor = palette.surface,
                        modifier = Modifier.fillMaxHeight()
                    ) {
                        tabs.forEach { tab ->
                            val selected = currentRoute == tab.route
                            NavigationRailItem(
                                selected = selected,
                                onClick = {
                                    navController.navigate(tab.route) {
                                        popUpTo(Routes.HOME) { saveState = true }
                                        launchSingleTop = true
                                        restoreState = true
                                    }
                                },
                                icon = {
                                    Icon(
                                        imageVector = if (selected) tab.selectedIcon else tab.icon,
                                        contentDescription = tab.label
                                    )
                                },
                                label = { Text(tab.label) }
                            )
                        }
                    }
                }

                Box(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxHeight(),
                    contentAlignment = Alignment.TopCenter
                ) {
                    Box(modifier = Modifier.widthIn(max = 600.dp).fillMaxSize()) {
                        NavHost(
                            navController = navController,
                            startDestination = Routes.HOME
                        ) {
                            composable(Routes.HOME) {
                                WorldMapScreen(
                                    state = state,
                                    viewModel = viewModel,
                                    onOpenChapter = { chId -> navController.navigate("chapter/$chId") },
                                    onOpenCollections = { navController.navigate(Routes.COLLECTIONS) },
                                    onOpenPractice = { navController.navigate(Routes.PRACTICE) },
                                    onOpenProfile = { navController.navigate(Routes.ME) },
                                    onOpenChallenge = { navController.navigate(Routes.CHALLENGE) }
                                )
                            }
                            composable(
                                route = Routes.CHAPTER,
                                arguments = listOf(navArgument("chapterId") { type = NavType.StringType })
                            ) { backStackEntry ->
                                val chId = backStackEntry.arguments?.getString("chapterId") ?: "C01"
                                ChapterMapScreen(
                                    chapterId = chId,
                                    state = state,
                                    viewModel = viewModel,
                                    onBack = { navController.popBackStack() },
                                    onOpenUnit = { unitId -> navController.navigate("unit/$unitId") },
                                    onOpenSecretIsland = { secretChId -> navController.navigate("secret_island/$secretChId") }
                                )
                            }
                            composable(
                                route = Routes.SECRET_ISLAND,
                                arguments = listOf(navArgument("chapterId") { type = NavType.StringType })
                            ) { backStackEntry ->
                                val chId = backStackEntry.arguments?.getString("chapterId") ?: "C01"
                                SecretIslandScreen(
                                    chapterId = chId,
                                    state = state,
                                    viewModel = viewModel,
                                    onBack = { navController.popBackStack() }
                                )
                            }
                            composable(
                                route = Routes.UNIT,
                                arguments = listOf(navArgument("unitId") { type = NavType.StringType })
                            ) { backStackEntry ->
                                val unitId = backStackEntry.arguments?.getString("unitId") ?: "C01-U01"
                                UnitRegionScreen(
                                    unitId = unitId,
                                    state = state,
                                    viewModel = viewModel,
                                    onBack = { navController.popBackStack() }
                                )
                            }
                            composable(Routes.COLLECTIONS) {
                                CollectionsScreen(
                                    state = state,
                                    viewModel = viewModel,
                                    onBack = { navController.popBackStack() }
                                )
                            }
                            composable(Routes.CHALLENGE) {
                                ChallengeArenaScreen(
                                    state = state,
                                    viewModel = viewModel,
                                    onBack = { navController.popBackStack() }
                                )
                            }
                            composable(Routes.PRACTICE) {
                                PracticeScreen(state = state, viewModel = viewModel)
                            }
                            composable(Routes.GROWTH) {
                                GrowthScreen(state = state, viewModel = viewModel)
                            }
                            composable(Routes.FRIENDS) {
                                FriendsScreen(state = state, viewModel = viewModel)
                            }
                            composable(Routes.ME) {
                                MeScreen(
                                    state = state,
                                    viewModel = viewModel,
                                    onOpenCollections = { navController.navigate(Routes.COLLECTIONS) },
                                    onOpenDevTools = { navController.navigate(Routes.DEV_TOOLS) },
                                    onAccountDeleted = {
                                        navController.navigate(Routes.HOME) {
                                            popUpTo(0) { inclusive = true }
                                        }
                                    }
                                )
                            }
                            composable(Routes.DEV_TOOLS) {
                                DevToolsScreen(
                                    state = state,
                                    viewModel = viewModel,
                                    onBack = { navController.popBackStack() },
                                    onJumpToWorld = { chId -> navController.navigate("chapter/$chId") }
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}
