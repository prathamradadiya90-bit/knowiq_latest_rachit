import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  Activity,
  BookOpen,
  Check,
  Cloud,
  Copy,
  Flame,
  Heart,
  Home,
  Lightbulb,
  LogIn,
  Menu,
  Moon,
  Sun,
  Trophy,
  User,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  AGE_MODES,
  ActiveSessionConfig,
  AreaProgress,
  BlueprintChapter,
  BlueprintTask,
  COGNITIVE_AREAS,
  CognitiveAreaId,
  CompetitionRoom,
  QuestionItem,
  effectiveAgeMode,
} from './types/knowiq';
import { getCopyDeck, isRtlLanguage } from './data/i18n';
import { getCountryFlag } from './data/localesAndCountries';
import { buildMistakeReviewQuestions, buildSessionQuestions } from './engine/seedBank';
import { buildGlobalDailyPuzzle, getLocalDateKey } from './engine/dailyPuzzle';
import { computeCalibratedIqTelemetry, updateAreaElo } from './engine/eloEngine';
import { evaluateTrophies } from './engine/gamification';
import { currentEpochDay, updateReviewEntry } from './engine/revisionScheduler';
import { CHAPTERS } from './engine/worldCatalog';
import { isChapterCompleted, isUnitCompleted } from './engine/progression';
import { playFeedbackSound } from './utils/feedbackAudio';
import { copyTextSafely } from './utils/clipboard';
import {
  MAX_BACKUP_JSON_BYTES,
  generateShortInviteCode,
  isValidDuelRoomCode,
  isValidInviteCode,
  sanitizePersistedState,
} from './utils/stateSanitizer';
import { AvatarPortrait } from './components/AvatarRenderer';
import { ActiveTransitionState, TransitionOverlay } from './components/TransitionOverlay';
import { OfflineIndicator } from './components/PWAInstallButton';
import { CloudDuelLobbyModal } from './components/CloudDuelLobbyModal';
import { AdOverlayModal } from './components/AdOverlayModal';
import { getAdConfig } from './ads/adConfig';
import {
  AdConsentPreference,
  AdDisplayRequest,
  RewardedPlacementId,
  canShowAppOpenAd,
  canShowPostSessionInterstitial,
  canWatchRewardedAd,
  getRemainingRewardedAdsToday,
  hideAdaptiveBannerIfNative,
  initializeNativeAdMobIfPresent,
  loadAdConsent,
  loadAdLedger,
  recordAppOpenAdShown,
  recordCompletedSessionForAds,
  recordRewardedAdWatch,
  runNativeAppOpenAd,
  runNativeOrWebInterstitialAd,
  runNativeOrWebRewardedAd,
  saveAdConsent,
  showAdaptiveBannerIfNative,
} from './ads/adManager';
import { AppTabId, InfoPageId, tabToPath, useAppRouter } from './hooks/useAppRouter';
import { signInWithGoogle, signOutUser, subscribeToAuth } from './firebase';
import {
  CloudChallengeRoom,
  PersistedAppState,
  createCloudDuelRoom,
  joinCloudDuelRoom,
  loadUserCloudProgress,
  mergeLocalAndCloudState,
  saveUserCloudProgress,
  submitCloudDuelResult,
  syncLeagueStanding,
} from './cloud/knowiqCloud';
import {
  OnboardingCalibrationPayload,
  OnboardingFlow,
  applyStarterCalibration,
} from './screens/OnboardingFlow';
import { SessionCompletionPayload, SessionScreen, formatCountdown } from './screens/SessionScreen';
import { WorldMapScreen } from './screens/WorldMapScreen';

const GrowthScreen = lazy(() =>
  import('./screens/GrowthScreen').then((m) => ({ default: m.GrowthScreen }))
);
const FriendsScreen = lazy(() =>
  import('./screens/FriendsScreen').then((m) => ({ default: m.FriendsScreen }))
);
const MeScreen = lazy(() =>
  import('./screens/MeScreen').then((m) => ({ default: m.MeScreen }))
);
const InfoPages = lazy(() =>
  import('./screens/InfoPages').then((m) => ({ default: m.InfoPages }))
);

function getLeagueTierForWeeklyXp(weeklyXp: number): number {
  if (weeklyXp >= 500) return 5;
  if (weeklyXp >= 320) return 4;
  if (weeklyXp >= 180) return 3;
  if (weeklyXp >= 80) return 2;
  return 1;
}

const STORAGE_KEY = 'knowiq_web_state_v2';
const HINT_REFILL_MS = 6 * 3600 * 1000; // 6-hour refill cycle for 3 hints
const HEART_REFILL_MS = 5 * 3600 * 1000; // 5-hour refill cycle for 5 hearts
const ONE_DAY_MS = 24 * 3600 * 1000;
const THREE_DAYS_MS = 3 * 24 * 3600 * 1000;
const ONE_WEEK_MS = 7 * 24 * 3600 * 1000;
const FIFTEEN_MIN_MS = 15 * 60 * 1000;

function generatePersonalInviteCode(): string {
  return generateShortInviteCode();
}

function createInitialAreaProgress(): Record<CognitiveAreaId, AreaProgress> {
  const rec = {} as Record<CognitiveAreaId, AreaProgress>;
  for (const area of COGNITIVE_AREAS) {
    rec[area.id] = {
      area: area.id,
      rating: 840,
      totalAttempts: 0,
      recentResults: [],
      historyRatings: [840],
      starterLevel: 1,
    };
  }
  return rec;
}

function createInitialState(): PersistedAppState {
  const todayKey = getLocalDateKey(new Date());
  return {
    profile: {
      nickname: 'Explorer',
      gender: 'Male',
      age: 18,
      country: 'India',
      email: '',
      ageMode: 'adult',
      language: 'en',
      avatarRecipe: {
        baseId: 'M-A-01',
        skinToneId: 'tone_06',
        faceShape: 'oval',
        eyeShape: 'round',
        eyeColorId: 'brown',
        hairStyle: 'short_crop',
        hairColorId: 'dark_brown',
        outfitTop: 'tee',
        outfitColorId: 'violet',
        accessory: 'glasses_round',
        petType: 'none',
        petColorId: 'cream',
        backgroundId: 'gradient_violet',
        frameId: 'lime_ring',
        portraitMode: '3d_preset',
        portraitPresetId: 'male_scholar',
      },
      dailyGoalMinutes: 5,
      streakRemindersEnabled: true,
      onboardingComplete: false,
      starterCheckComplete: false,
      inviteCode: generatePersonalInviteCode(),
      referredByCode: '',
      challengeWins: 0,
      challengePlayed: 0,
      soundEnabled: true,
      textScale: 'standard',
      reducedMotion: false,
      highContrast: false,
    },
    themeMode: 'LIGHT',
    streak: {
      currentStreak: 0,
      longestStreak: 0,
      completedEpochDays: [],
      completedDateKeys: [],
      lastActiveDateKey: todayKey,
      xp: 0,
      dailyXpHistory: {},
      dailyActivityHistory: {},
      gamesPlayed: 0,
      todayTasksCompleted: 0,
      todayAccuracySum: 0,
      todayAccuracyCount: 0,
      widgetPinned: false,
    },
    gameProgress: {
      currentChapterId: CHAPTERS[0].spec.id,
      currentUnitIndex: 0,
      sparks: 10,
      streakFreezes: 0,
      doubleXpUntilMs: null,
      taskRecords: {},
      restoredPages: [],
    },
    resources: {
      hintsRemaining: 3,
      hintRefillAtMs: null,
      heartsRemaining: 5,
      heartRefillAtMs: null,
    },
    inviteRewards: {
      invitedFriendsTimestamps: [],
      unlimitedHintsUntilMs: null,
      unlimitedHeartsUntilMs: null,
    },
    areaProgress: createInitialAreaProgress(),
    reviewEntries: {},
  };
}

function loadState(): PersistedAppState {
  const base = createInitialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw || raw.length > MAX_BACKUP_JSON_BYTES) return base;
    const parsed: unknown = JSON.parse(raw);
    const sanitized = sanitizePersistedState(parsed, base);
    const todayKey = getLocalDateKey(new Date());
    const mergedStreak = { ...sanitized.streak };
    if (mergedStreak.lastActiveDateKey && mergedStreak.lastActiveDateKey !== todayKey) {
      mergedStreak.todayTasksCompleted = 0;
      mergedStreak.todayAccuracySum = 0;
      mergedStreak.todayAccuracyCount = 0;
      mergedStreak.lastActiveDateKey = todayKey;
    } else if (!mergedStreak.lastActiveDateKey) {
      mergedStreak.lastActiveDateKey = todayKey;
    }
    return {
      ...sanitized,
      streak: mergedStreak,
    };
  } catch {
    return base;
  }
}

export default function App() {
  const { route, navigate } = useAppRouter();
  const [appState, setAppState] = useState<PersistedAppState>(loadState);
  const [activeSession, setActiveSession] = useState<ActiveSessionConfig | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [copiedDrawerCode, setCopiedDrawerCode] = useState(false);
  const [nowMs, setNowMs] = useState(Date.now());
  const [activeTransition, setActiveTransition] = useState<ActiveTransitionState | null>(null);
  const [previewTarget, setPreviewTarget] = useState<{ chapterId: string; unitIndex: number } | null>(null);
  const [cloudUser, setCloudUser] = useState<FirebaseUser | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'guest' | 'syncing' | 'synced' | 'error'>('guest');
  const [activeCloudDuelCode, setActiveCloudDuelCode] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [trophyToast, setTrophyToast] = useState<{ titles: string[]; bonusSparks: number } | null>(null);
  const [adLedger, setAdLedger] = useState(() => loadAdLedger());
  const [adConsent, setAdConsent] = useState<AdConsentPreference>(() => loadAdConsent());
  const [activeAdOverlay, setActiveAdOverlay] = useState<{
    request: AdDisplayRequest;
    resolve: (earned: boolean) => void;
  } | null>(null);

  const cloudHydratedUidRef = useRef<string | null>(null);
  const lastSyncedFingerprintRef = useRef<string>('');
  const autoOpenedDailyRef = useRef<boolean>(false);

  const activeTab: AppTabId = route.tab;
  const setActiveTab = useCallback(
    (tab: AppTabId) => {
      navigate(tabToPath(tab));
    },
    [navigate]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
    } catch {
      // Ignore storage quota errors
    }
  }, [appState]);

  // Sync /duel/:code deep link into live Cloud Duel modal (only for valid room codes)
  useEffect(() => {
    if (route.duelCode && isValidDuelRoomCode(route.duelCode)) {
      setActiveCloudDuelCode(route.duelCode.trim().toUpperCase());
    }
  }, [route.duelCode]);

  // Close slide-out drawer with Escape key
  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  // Subscribe to Firebase Auth & hydrate user cloud progress on sign-in
  useEffect(() => {
    const unsub = subscribeToAuth((user) => {
      setCloudUser(user);
      if (!user) {
        cloudHydratedUidRef.current = null;
        lastSyncedFingerprintRef.current = '';
        setCloudSyncStatus('guest');
        return;
      }

      if (cloudHydratedUidRef.current === user.uid) return;
      cloudHydratedUidRef.current = user.uid;
      setCloudSyncStatus('syncing');

      // Associate verified email with profile; keep 18+ Adult default if age mode was unset
      if (user.email) {
        const cleanEmail = user.email.trim().toLowerCase().slice(0, 160);
        setAppState((prev) => ({
          ...prev,
          profile: {
            ...prev.profile,
            email: cleanEmail,
            ageMode: prev.profile.ageMode === 'unknown' ? 'adult' : prev.profile.ageMode,
            age: prev.profile.ageMode === 'unknown' ? Math.max(18, prev.profile.age || 18) : prev.profile.age,
          },
        }));
      }

      void (async () => {
        try {
          const remote = await loadUserCloudProgress(user.uid);
          if (remote) {
            setAppState((prev) => mergeLocalAndCloudState(prev, remote));
          }
          setCloudSyncStatus('synced');
        } catch {
          setCloudSyncStatus('error');
        }
      })();
    });
    return () => unsub();
  }, []);

  // Debounced cloud sync whenever authenticated state changes (skips redundant writes)
  useEffect(() => {
    if (!cloudUser || !cloudUser.emailVerified) return;
    if (cloudHydratedUidRef.current !== cloudUser.uid) return;

    const fingerprint = JSON.stringify({
      xp: appState.streak.xp,
      streak: appState.streak.currentStreak,
      sparks: appState.gameProgress.sparks,
      ch: appState.gameProgress.currentChapterId,
      u: appState.gameProgress.currentUnitIndex,
      tasks: Object.keys(appState.gameProgress.taskRecords).length,
      nick: appState.profile.nickname,
      age: appState.profile.age,
      lang: appState.profile.language,
      theme: appState.themeMode,
      games: appState.streak.gamesPlayed,
      daily: Object.keys(appState.streak.dailyPuzzleHistory ?? {}).length,
      quests: Object.values(appState.gameProgress.claimedDailyQuests ?? {}).reduce(
        (sum, arr) => sum + arr.length,
        0
      ),
      chests: (appState.gameProgress.claimedDailyChestDates ?? []).length,
      coop: (appState.gameProgress.claimedCoopWeeks ?? []).length,
      badges: (appState.gameProgress.unlockedBadgeIds ?? []).length,
      bosses: appState.gameProgress.bossesDefeated ?? 0,
      avatarMode: appState.profile.avatarRecipe.portraitMode ?? '3d_preset',
      avatarPreset: appState.profile.avatarRecipe.portraitPresetId ?? '',
    });

    if (fingerprint === lastSyncedFingerprintRef.current) return;

    const timer = setTimeout(() => {
      lastSyncedFingerprintRef.current = fingerprint;
      setCloudSyncStatus('syncing');
      void (async () => {
        try {
          await saveUserCloudProgress(cloudUser, appState);
          let wkXp = 0;
          for (let i = 0; i < 7; i++) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            wkXp += appState.streak.dailyXpHistory?.[getLocalDateKey(d)] ?? 0;
          }
          const telemetry = computeCalibratedIqTelemetry(
            appState.areaProgress,
            appState.streak.completedEpochDays.length
          );
          await syncLeagueStanding(
            cloudUser,
            appState,
            wkXp,
            telemetry.skillIndex,
            getLeagueTierForWeeklyXp(wkXp)
          );
          setCloudSyncStatus('synced');
        } catch {
          setCloudSyncStatus('error');
        }
      })();
    }, 2000);

    return () => clearTimeout(timer);
  }, [cloudUser, appState]);

  const handleGoogleSignIn = useCallback(async () => {
    setAuthNotice(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthNotice('Google sign-in could not complete. Please allow popups and try again.');
      }
    }
  }, []);

  const handleGoogleSignOut = useCallback(async () => {
    await signOutUser();
    setAuthNotice(null);
  }, []);

  const handleExportBackup = useCallback(() => {
    const payload = {
      app: 'KnowIQ',
      version: 1,
      exportedAt: new Date().toISOString(),
      state: appState,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `knowiq-backup-${getLocalDateKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [appState]);

  const handleImportBackup = useCallback((rawJson: string): { ok: boolean; message: string } => {
    if (!rawJson || rawJson.length > MAX_BACKUP_JSON_BYTES) {
      return { ok: false, message: 'Backup file is empty or exceeds the 2 MB size limit.' };
    }
    try {
      const parsed: unknown = JSON.parse(rawJson);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ok: false, message: 'Invalid KnowIQ backup file.' };
      }
      const root = parsed as Record<string, unknown>;
      const candidate =
        root.state && typeof root.state === 'object' && !Array.isArray(root.state)
          ? (root.state as Record<string, unknown>)
          : root;
      if (
        !candidate.profile ||
        typeof candidate.profile !== 'object' ||
        !candidate.streak ||
        typeof candidate.streak !== 'object' ||
        !candidate.areaProgress ||
        typeof candidate.areaProgress !== 'object'
      ) {
        return { ok: false, message: 'Invalid KnowIQ backup file.' };
      }
      const base = createInitialState();
      const sanitized = sanitizePersistedState(candidate, base);
      setAppState(sanitized);
      return { ok: true, message: 'Progress restored cleanly from backup.' };
    } catch {
      return { ok: false, message: 'Could not parse JSON backup file.' };
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (appState.themeMode === 'DARK') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [appState.themeMode]);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = appState.profile.language;
    root.dir = isRtlLanguage(appState.profile.language) ? 'rtl' : 'ltr';
  }, [appState.profile.language]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.textScale = appState.profile.textScale ?? 'standard';
    if (appState.profile.reducedMotion) {
      root.dataset.reducedMotion = 'true';
    } else {
      delete root.dataset.reducedMotion;
    }
    if (appState.profile.highContrast) {
      root.dataset.highContrast = 'true';
    } else {
      delete root.dataset.highContrast;
    }
  }, [
    appState.profile.textScale,
    appState.profile.reducedMotion,
    appState.profile.highContrast,
  ]);

  useEffect(() => {
    const id = setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      setAppState((prev) => {
        const { hintsRemaining, hintRefillAtMs, heartsRemaining, heartRefillAtMs } = prev.resources;
        const shouldRefillHints =
          hintsRemaining < 3 && hintRefillAtMs !== null && now >= hintRefillAtMs;
        const shouldRefillHearts =
          heartsRemaining < 5 && heartRefillAtMs !== null && now >= heartRefillAtMs;

        if (!shouldRefillHints && !shouldRefillHearts) return prev;
        return {
          ...prev,
          resources: {
            hintsRemaining: shouldRefillHints ? 3 : hintsRemaining,
            hintRefillAtMs: shouldRefillHints ? null : hintRefillAtMs,
            heartsRemaining: shouldRefillHearts ? 5 : heartsRemaining,
            heartRefillAtMs: shouldRefillHearts ? null : heartRefillAtMs,
          },
        };
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const effAge = effectiveAgeMode(appState.profile.ageMode);
  const isChildSafe = AGE_MODES[effAge].isUnder13;
  const reducedMotion = Boolean(appState.profile.reducedMotion);
  const copy = getCopyDeck(appState.profile.language);

  const unlimitedHintsActive =
    appState.inviteRewards.unlimitedHintsUntilMs !== null &&
    nowMs < appState.inviteRewards.unlimitedHintsUntilMs;
  const unlimitedHeartsActive =
    appState.inviteRewards.unlimitedHeartsUntilMs !== null &&
    nowMs < appState.inviteRewards.unlimitedHeartsUntilMs;
  const doubleXpActive =
    appState.gameProgress.doubleXpUntilMs !== null &&
    nowMs < appState.gameProgress.doubleXpUntilMs;

  const viewedChapterId = previewTarget?.chapterId ?? appState.gameProgress.currentChapterId;
  const currentChapter =
    CHAPTERS.find((c) => c.spec.id === viewedChapterId) ?? CHAPTERS[0];
  const chapterBg =
    appState.themeMode === 'DARK'
      ? currentChapter.spec.gradientBgDark
      : currentChapter.spec.gradientBgLight;

  const handleFinishTransition = useCallback(() => {
    setActiveTransition(null);
  }, []);

  const triggerChapterOrUnitTransition = (
    targetChapterId: string,
    targetUnitIndex: number
  ) => {
    const curChapter =
      CHAPTERS.find((c) => c.spec.id === viewedChapterId) ?? CHAPTERS[0];
    const curUnitIdx = Math.max(
      0,
      Math.min(curChapter.units.length - 1, appState.gameProgress.currentUnitIndex)
    );
    const curUnit = curChapter.units[curUnitIdx] ?? curChapter.units[0];

    const destChapter = CHAPTERS.find((c) => c.spec.id === targetChapterId) ?? CHAPTERS[0];
    const safeDestUnitIdx = Math.max(0, Math.min(destChapter.units.length - 1, targetUnitIndex));
    const destUnit = destChapter.units[safeDestUnitIdx] ?? destChapter.units[0];

    const commit = () => {
      setPreviewTarget(null);
      setAppState((prev) => ({
        ...prev,
        gameProgress: {
          ...prev.gameProgress,
          currentChapterId: targetChapterId,
          currentUnitIndex: safeDestUnitIdx,
        },
      }));
    };

    const prefersReducedOs =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion || prefersReducedOs) {
      commit();
      return;
    }

    const uid = `tr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    if (targetChapterId !== curChapter.spec.id) {
      setActiveTransition({
        id: uid,
        kind: 'CHAPTER_CLOUD_WIPE',
        fromTitle: curChapter.spec.title,
        toTitle: destChapter.spec.title,
        planetName: destChapter.spec.planetName,
        toEmoji: destChapter.spec.guideEmoji,
        accentColorHex: destChapter.spec.accentColorHex,
        onCommit: commit,
      });
    } else if (safeDestUnitIdx !== curUnitIdx) {
      setActiveTransition({
        id: uid,
        kind: 'UNIT_AVATAR_JUMP',
        fromUnitLabel: `Unit ${curUnit.indexInChapter + 1}: ${curUnit.title}`,
        fromEmoji: curUnit.emoji,
        toUnitLabel: `Unit ${destUnit.indexInChapter + 1}: ${destUnit.title}`,
        toEmoji: destUnit.emoji,
        accentColorHex: destChapter.spec.accentColorHex,
        onCommit: commit,
      });
    } else {
      commit();
    }
  };

  const handleApplyInviteCode = (rawCode: string) => {
    if (appState.profile.onboardingComplete) return;
    const code = rawCode.trim().toUpperCase();
    if (!isValidInviteCode(code)) return;
    if (code === appState.profile.inviteCode.toUpperCase()) return;

    setAppState((prev) => {
      if (prev.profile.onboardingComplete || prev.gameProgress.claimedReferralBonus) return prev;
      return {
        ...prev,
        profile: {
          ...prev.profile,
          referredByCode: code,
        },
      };
    });
  };

  const handleSimulateFriendJoin = () => {
    const now = Date.now();
    setAppState((prev) => {
      const nextTimestamps = [...prev.inviteRewards.invitedFriendsTimestamps, now];
      const oneWeekAgo = now - ONE_WEEK_MS;
      const weeklyCount = nextTimestamps.filter((t) => t >= oneWeekAgo).length;

      let nextHintsUntil = prev.inviteRewards.unlimitedHintsUntilMs;
      let nextHeartsUntil = prev.inviteRewards.unlimitedHeartsUntilMs;

      if (nextTimestamps.length >= 1) {
        nextHintsUntil = Math.max(nextHintsUntil ?? 0, now + ONE_DAY_MS);
      }
      if (weeklyCount >= 5) {
        nextHintsUntil = Math.max(nextHintsUntil ?? 0, now + THREE_DAYS_MS);
        nextHeartsUntil = Math.max(nextHeartsUntil ?? 0, now + THREE_DAYS_MS);
      }

      return {
        ...prev,
        inviteRewards: {
          invitedFriendsTimestamps: nextTimestamps,
          unlimitedHintsUntilMs: nextHintsUntil,
          unlimitedHeartsUntilMs: nextHeartsUntil,
        },
      };
    });
  };

  const handleConsumeHint = (): boolean => {
    if (unlimitedHintsActive) return true;
    if (appState.resources.hintsRemaining <= 0) return false;
    const now = Date.now();
    setAppState((prev) => {
      if (prev.resources.hintsRemaining <= 0) return prev;
      return {
        ...prev,
        resources: {
          ...prev.resources,
          hintsRemaining: prev.resources.hintsRemaining - 1,
          hintRefillAtMs: prev.resources.hintRefillAtMs ?? now + HINT_REFILL_MS,
        },
      };
    });
    return true;
  };

  const handleConsumeHeart = () => {
    if (unlimitedHeartsActive) return;
    const now = Date.now();
    setAppState((prev) => {
      if (prev.resources.heartsRemaining <= 0) return prev;
      return {
        ...prev,
        resources: {
          ...prev.resources,
          heartsRemaining: prev.resources.heartsRemaining - 1,
          heartRefillAtMs: prev.resources.heartRefillAtMs ?? now + HEART_REFILL_MS,
        },
      };
    });
  };

  const launchSession = (params: {
    mode: ActiveSessionConfig['mode'];
    title: string;
    count: number;
    focusArea?: CognitiveAreaId;
    difficulty?: number;
    isDailySpecial?: boolean;
    taskId?: string;
    taskType?: BlueprintTask['type'];
    worldId?: string;
    worldTitle?: string;
    unitTitle?: string;
    taskTip?: string;
    competitionRoom?: CompetitionRoom;
  }) => {
    const seed = Math.floor(Date.now() % 1000000);
    const { questions, beatLabels } = buildSessionQuestions({
      count: params.count,
      seed,
      ageMode: effAge,
      language: appState.profile.language,
      focusArea: params.focusArea,
      difficulty: params.difficulty,
      areaProgress: appState.areaProgress,
    });
    setActiveSession({
      mode: params.mode,
      title: params.title,
      questions,
      beatLabels,
      isDailySpecial: params.isDailySpecial,
      taskId: params.taskId,
      taskType: params.taskType,
      worldId: params.worldId,
      worldTitle: params.worldTitle,
      unitTitle: params.unitTitle,
      taskTip: params.taskTip,
      competitionRoom: params.competitionRoom,
    });
  };

  const handleBuyPowerUp = (item: 'double_xp' | 'streak_freeze' | 'heart_refill') => {
    const now = Date.now();
    setAppState((prev) => {
      if (item === 'double_xp') {
        if (prev.gameProgress.sparks < 15) return prev;
        return {
          ...prev,
          gameProgress: {
            ...prev.gameProgress,
            sparks: prev.gameProgress.sparks - 15,
            doubleXpUntilMs: Math.max(prev.gameProgress.doubleXpUntilMs ?? 0, now) + FIFTEEN_MIN_MS,
          },
        };
      }
      if (item === 'streak_freeze') {
        if (prev.gameProgress.sparks < 20 || prev.gameProgress.streakFreezes >= 2) return prev;
        return {
          ...prev,
          gameProgress: {
            ...prev.gameProgress,
            sparks: prev.gameProgress.sparks - 20,
            streakFreezes: prev.gameProgress.streakFreezes + 1,
          },
        };
      }
      if (prev.gameProgress.sparks < 10 || prev.resources.heartsRemaining >= 5) return prev;
      const nextHearts = Math.min(5, prev.resources.heartsRemaining + 1);
      return {
        ...prev,
        gameProgress: {
          ...prev.gameProgress,
          sparks: prev.gameProgress.sparks - 10,
        },
        resources: {
          ...prev.resources,
          heartsRemaining: nextHearts,
          heartRefillAtMs: nextHearts >= 5 ? null : prev.resources.heartRefillAtMs,
        },
      };
    });
  };

  const triggerTrophyToast = useCallback(
    (titles: string[], bonusSparks: number) => {
      if (titles.length === 0) return;
      playFeedbackSound('unlock', appState.profile.soundEnabled ?? true, 3);
      setTrophyToast({ titles, bonusSparks });
      window.setTimeout(() => {
        setTrophyToast((cur) => (cur?.titles[0] === titles[0] ? null : cur));
      }, 5500);
    },
    [appState.profile.soundEnabled]
  );

  const handleClaimDailyQuest = useCallback(
    (questId: string, rewardSparks: number) => {
      const todayKey = getLocalDateKey(new Date());
      playFeedbackSound('unlock', appState.profile.soundEnabled ?? true, 2);
      setAppState((prev) => {
        const existing = prev.gameProgress.claimedDailyQuests?.[todayKey] ?? [];
        if (existing.includes(questId)) return prev;
        return {
          ...prev,
          gameProgress: {
            ...prev.gameProgress,
            sparks: prev.gameProgress.sparks + rewardSparks,
            claimedDailyQuests: {
              ...(prev.gameProgress.claimedDailyQuests ?? {}),
              [todayKey]: [...existing, questId],
            },
          },
        };
      });
    },
    [appState.profile.soundEnabled]
  );

  const handleClaimDailyChest = useCallback(
    (sparks: number, doubleXpMinutes: number) => {
      const todayKey = getLocalDateKey(new Date());
      const now = Date.now();
      let unlockedNames: string[] = [];
      let trophySparks = 0;

      setAppState((prev) => {
        const openedDates = prev.gameProgress.claimedDailyChestDates ?? [];
        if (openedDates.includes(todayKey)) return prev;
        const nextGameProgress = {
          ...prev.gameProgress,
          sparks: prev.gameProgress.sparks + sparks,
          doubleXpUntilMs:
            Math.max(prev.gameProgress.doubleXpUntilMs ?? 0, now) + doubleXpMinutes * 60 * 1000,
          claimedDailyChestDates: [...openedDates, todayKey],
        };
        const prevBadgeSet = new Set(prev.gameProgress.unlockedBadgeIds ?? []);
        const evaluated = evaluateTrophies(prev.streak, nextGameProgress, prev.areaProgress);
        const newlyUnlocked = evaluated.filter((t) => t.unlocked && !prevBadgeSet.has(t.id));
        if (newlyUnlocked.length > 0) {
          unlockedNames = newlyUnlocked.map((t) => t.title);
          trophySparks = newlyUnlocked.reduce((s, t) => s + t.rewardSparks, 0);
          nextGameProgress.sparks += trophySparks;
          nextGameProgress.unlockedBadgeIds = [
            ...Array.from(prevBadgeSet),
            ...newlyUnlocked.map((t) => t.id),
          ];
        }
        return {
          ...prev,
          gameProgress: nextGameProgress,
        };
      });

      if (unlockedNames.length > 0) {
        setTimeout(() => triggerTrophyToast(unlockedNames, trophySparks), 120);
      }
    },
    [triggerTrophyToast]
  );

  const handleClaimWeeklyCoop = useCallback(
    (weekKey: string, sparks: number, doubleXpMinutes: number) => {
      const now = Date.now();
      playFeedbackSound('chest', appState.profile.soundEnabled ?? true, 1);
      setAppState((prev) => {
        const claimed = prev.gameProgress.claimedCoopWeeks ?? [];
        if (claimed.includes(weekKey)) return prev;
        return {
          ...prev,
          gameProgress: {
            ...prev.gameProgress,
            sparks: prev.gameProgress.sparks + sparks,
            doubleXpUntilMs:
              Math.max(prev.gameProgress.doubleXpUntilMs ?? 0, now) + doubleXpMinutes * 60 * 1000,
            claimedCoopWeeks: [...claimed, weekKey],
          },
        };
      });
      setAuthNotice(`Weekly Co-Op complete! +${sparks} Sparks & ${doubleXpMinutes}m 2× XP Boost activated.`);
    },
    [appState.profile.soundEnabled]
  );

  useEffect(() => {
    const incoming = route.inviteCode;
    if (!incoming || isChildSafe) return;
    // Referral codes apply only on first-time app startup before onboarding finishes
    if (
      !appState.profile.onboardingComplete &&
      incoming !== appState.profile.inviteCode &&
      !appState.gameProgress.claimedReferralBonus &&
      !appState.profile.referredByCode
    ) {
      setAppState((prev) => {
        if (prev.profile.onboardingComplete || prev.profile.referredByCode) return prev;
        return {
          ...prev,
          profile: {
            ...prev.profile,
            referredByCode: incoming,
          },
        };
      });
    }
    navigate('/', true);
  }, [
    route.inviteCode,
    isChildSafe,
    appState.profile.onboardingComplete,
    appState.profile.inviteCode,
    appState.profile.referredByCode,
    appState.gameProgress.claimedReferralBonus,
    navigate,
  ]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const launchMistakeReview = () => {
    const today = currentEpochDay();
    const seed = Math.floor(Date.now() % 1000000);
    const { questions, beatLabels } = buildMistakeReviewQuestions({
      count: 5,
      seed,
      ageMode: effAge,
      language: appState.profile.language,
      reviewEntries: appState.reviewEntries,
      areaProgress: appState.areaProgress,
      todayEpochDay: today,
    });
    setActiveSession({
      mode: 'MISTAKE_REVIEW',
      title: 'Mistake Tune-Up',
      questions,
      beatLabels,
      worldTitle: currentChapter.spec.title,
      taskTip: 'Targets patterns you missed earlier with fresh variants to lock them in.',
    });
  };

  const handleCompleteSession = (
    payload: SessionCompletionPayload,
    opts?: { skipInterstitial?: boolean }
  ) => {
    const today = currentEpochDay();
    const todayKey = getLocalDateKey(new Date());
    const now = Date.now();
    const cloudRoomCode = payload.config.cloudDuelRoomCode;
    let transitionScheduled = false;
    let trophyToastScheduled = false;
    setAppState((prev) => {
      const nextAreas = { ...prev.areaProgress };
      const nextReview = { ...prev.reviewEntries };

      for (const out of payload.outcomes) {
        const area = out.item.area;
        const cur = nextAreas[area];
        const nextRating = updateAreaElo(
          cur.rating,
          cur.totalAttempts,
          out.item.itemRating,
          out.correct,
          out.item.options.length,
          area,
          out.timeTakenMs
        );
        nextAreas[area] = {
          ...cur,
          rating: nextRating,
          totalAttempts: cur.totalAttempts + 1,
          recentResults: [...cur.recentResults.slice(-19), out.correct],
          historyRatings: [...cur.historyRatings, nextRating],
        };

        nextReview[out.item.variantGroup] = updateReviewEntry(
          nextReview[out.item.variantGroup],
          out.item.variantGroup,
          area,
          out.correct,
          out.hintsUsed > 0,
          today
        );
      }

      const nextRecords = { ...prev.gameProgress.taskRecords };
      const nextRestored = new Set(prev.gameProgress.restoredPages);
      const totalQ = Math.max(1, payload.config.questions.length);
      const accPct = Math.round((payload.correctCount / totalQ) * 100);

      if (payload.config.taskId) {
        const old = nextRecords[payload.config.taskId];
        nextRecords[payload.config.taskId] = {
          taskId: payload.config.taskId,
          stars: Math.max(old?.stars ?? 0, payload.starsEarned),
          bestAccuracyPct: Math.max(old?.bestAccuracyPct ?? 0, accPct),
          playCount: (old?.playCount ?? 0) + 1,
        };
        if (payload.config.taskType === 'GUARDIAN' && payload.config.worldId) {
          nextRestored.add(payload.config.worldId);
        }
      }

      // Sequential auto-advance to next unlocked unit or next chapter theme
      let nextChapterId = prev.gameProgress.currentChapterId;
      let nextUnitIndex = prev.gameProgress.currentUnitIndex;
      const curChIdx = Math.max(
        0,
        CHAPTERS.findIndex((c) => c.spec.id === nextChapterId)
      );
      const curCh = CHAPTERS[curChIdx];
      if (curCh) {
        const curUnit = curCh.units[nextUnitIndex];
        if (
          curUnit &&
          isUnitCompleted(curUnit, nextRecords) &&
          nextUnitIndex < curCh.units.length - 1
        ) {
          nextUnitIndex += 1;
        }
        if (isChapterCompleted(curCh, nextRecords) && curChIdx < CHAPTERS.length - 1) {
          nextChapterId = CHAPTERS[curChIdx + 1].spec.id;
          nextUnitIndex = 0;
        }
      }

      const completedDays = prev.streak.completedEpochDays.includes(today)
        ? prev.streak.completedEpochDays
        : [...prev.streak.completedEpochDays, today];

      const prevDateKeys = prev.streak.completedDateKeys ?? [];
      const completedDateKeys = prevDateKeys.includes(todayKey)
        ? prevDateKeys
        : [...prevDateKeys, todayKey];

      const lastDay =
        prev.streak.completedEpochDays.length > 0
          ? prev.streak.completedEpochDays[prev.streak.completedEpochDays.length - 1]
          : today;
      const missedDays = today - lastDay;
      let nextFreezes = prev.gameProgress.streakFreezes;
      let nextStreak = prev.streak.currentStreak;
      if (prev.streak.completedEpochDays.length === 0) {
        nextStreak = 1;
      } else if (!prev.streak.completedEpochDays.includes(today)) {
        if (missedDays <= 1) {
          nextStreak = prev.streak.currentStreak + 1;
        } else if (missedDays === 2 && nextFreezes > 0) {
          nextFreezes -= 1;
          nextStreak = prev.streak.currentStreak + 1;
        } else if (missedDays > 1) {
          nextStreak = 1;
        }
      }

      const isComp = payload.config.mode === 'COMPETITION';
      const prevDailyXp = prev.streak.dailyXpHistory?.[todayKey] ?? 0;
      const prevDayActivity = prev.streak.dailyActivityHistory?.[todayKey] ?? {
        xp: prevDailyXp,
        tasks: prev.streak.lastActiveDateKey === todayKey ? prev.streak.todayTasksCompleted : 0,
        accuracySum: prev.streak.lastActiveDateKey === todayKey ? prev.streak.todayAccuracySum : 0,
        accuracyCount: prev.streak.lastActiveDateKey === todayKey ? prev.streak.todayAccuracyCount : 0,
      };
      const nextDoubleUntil = payload.unlockedDoubleXp
        ? Math.max(prev.gameProgress.doubleXpUntilMs ?? 0, now) + FIFTEEN_MIN_MS
        : prev.gameProgress.doubleXpUntilMs;

      const prevChIdx = Math.max(
        0,
        CHAPTERS.findIndex((c) => c.spec.id === prev.gameProgress.currentChapterId)
      );
      const prevUnitIdx = prev.gameProgress.currentUnitIndex;
      const autoId = `auto_${Date.now()}`;
      if (nextChapterId !== prev.gameProgress.currentChapterId && !transitionScheduled) {
        transitionScheduled = true;
        const destCh = CHAPTERS.find((c) => c.spec.id === nextChapterId) ?? CHAPTERS[0];
        const prevCh = CHAPTERS[prevChIdx] ?? CHAPTERS[0];
        setTimeout(() => {
          setActiveTransition({
            id: autoId,
            kind: 'CHAPTER_CLOUD_WIPE',
            fromTitle: prevCh.spec.title,
            toTitle: destCh.spec.title,
            planetName: destCh.spec.planetName,
            toEmoji: destCh.spec.guideEmoji,
            accentColorHex: destCh.spec.accentColorHex,
            onCommit: () => {},
          });
        }, 80);
      } else if (nextUnitIndex !== prevUnitIdx && curCh && !transitionScheduled) {
        transitionScheduled = true;
        const prevU = curCh.units[prevUnitIdx] ?? curCh.units[0];
        const destU = curCh.units[nextUnitIndex] ?? curCh.units[0];
        setTimeout(() => {
          setActiveTransition({
            id: autoId,
            kind: 'UNIT_AVATAR_JUMP',
            fromUnitLabel: `Unit ${prevU.indexInChapter + 1}: ${prevU.title}`,
            fromEmoji: prevU.emoji,
            toUnitLabel: `Unit ${destU.indexInChapter + 1}: ${destU.title}`,
            toEmoji: destU.emoji,
            accentColorHex: curCh.spec.accentColorHex,
            onCommit: () => {},
          });
        }, 80);
      }

      const nextStreakState = {
        ...prev.streak,
        currentStreak: nextStreak,
        longestStreak: Math.max(prev.streak.longestStreak, nextStreak),
        completedEpochDays: completedDays,
        completedDateKeys,
        lastActiveDateKey: todayKey,
        xp: prev.streak.xp + payload.xpEarned,
        dailyXpHistory: {
          ...(prev.streak.dailyXpHistory ?? {}),
          [todayKey]: prevDailyXp + payload.xpEarned,
        },
        dailyActivityHistory: {
          ...(prev.streak.dailyActivityHistory ?? {}),
          [todayKey]: {
            xp: prevDayActivity.xp + payload.xpEarned,
            tasks: prevDayActivity.tasks + 1,
            accuracySum: prevDayActivity.accuracySum + accPct,
            accuracyCount: prevDayActivity.accuracyCount + 1,
          },
        },
        dailySpecialCompletedDate: payload.config.isDailySpecial
          ? todayKey
          : prev.streak.dailySpecialCompletedDate,
        dailyPuzzleHistory:
          payload.config.dailyPuzzleNumber !== undefined
            ? {
                ...(prev.streak.dailyPuzzleHistory ?? {}),
                [todayKey]: {
                  dateKey: todayKey,
                  puzzleNumber: payload.config.dailyPuzzleNumber,
                  results: payload.outcomes.map((o) =>
                    o.correct ? (o.hintsUsed > 0 ? 'hinted' : 'clean') : 'missed'
                  ),
                  correctCount: payload.correctCount,
                  elapsedMs: payload.elapsedMs,
                },
              }
            : prev.streak.dailyPuzzleHistory,
        gamesPlayed: prev.streak.gamesPlayed + 1,
        todayTasksCompleted: prev.streak.todayTasksCompleted + 1,
        todayAccuracySum: prev.streak.todayAccuracySum + accPct,
        todayAccuracyCount: prev.streak.todayAccuracyCount + 1,
      };

      const isPerfect = payload.correctCount === totalQ && totalQ >= 3;
      const nextGameProgress = {
        ...prev.gameProgress,
        currentChapterId: nextChapterId,
        currentUnitIndex: nextUnitIndex,
        sparks: prev.gameProgress.sparks + payload.sparksEarned,
        streakFreezes: nextFreezes,
        doubleXpUntilMs: nextDoubleUntil,
        taskRecords: nextRecords,
        restoredPages: Array.from(nextRestored),
        bestComboEver: Math.max(prev.gameProgress.bestComboEver ?? 0, payload.bestCombo),
        totalPerfectRounds: (prev.gameProgress.totalPerfectRounds ?? 0) + (isPerfect ? 1 : 0),
        bossesDefeated: (prev.gameProgress.bossesDefeated ?? 0) + (payload.bossDefeated ? 1 : 0),
      };

      const prevBadgeSet = new Set(prev.gameProgress.unlockedBadgeIds ?? []);
      const evalTrophies = evaluateTrophies(nextStreakState, nextGameProgress, nextAreas);
      const newlyEarned = evalTrophies.filter((t) => t.unlocked && !prevBadgeSet.has(t.id));
      if (newlyEarned.length > 0) {
        const bonusSparks = newlyEarned.reduce((sum, t) => sum + t.rewardSparks, 0);
        nextGameProgress.sparks += bonusSparks;
        nextGameProgress.unlockedBadgeIds = [
          ...Array.from(prevBadgeSet),
          ...newlyEarned.map((t) => t.id),
        ];
        const titles = newlyEarned.map((t) => t.title);
        if (!trophyToastScheduled) {
          trophyToastScheduled = true;
          setTimeout(() => triggerTrophyToast(titles, bonusSparks), 180);
        }
      }

      return {
        ...prev,
        profile: {
          ...prev.profile,
          challengePlayed: prev.profile.challengePlayed + (isComp ? 1 : 0),
          challengeWins: prev.profile.challengeWins + (isComp && payload.wonCompetition ? 1 : 0),
        },
        areaProgress: nextAreas,
        reviewEntries: nextReview,
        streak: nextStreakState,
        gameProgress: nextGameProgress,
      };
    });
    setActiveSession(null);

    // Trigger frequency-capped post-session interstitial at natural break (never Starter, never Under-13)
    const shouldSkipInterstitial =
      opts?.skipInterstitial || payload.config.mode === 'STARTER' || Boolean(cloudRoomCode);
    if (!shouldSkipInterstitial) {
      const latestLedger = loadAdLedger();
      const canInterstitial = canShowPostSessionInterstitial(
        {
          isChildSafe,
          totalSessionsCompleted: appState.streak.gamesPlayed + 1,
        },
        latestLedger
      );
      if (canInterstitial) {
        void (async () => {
          const outcome = await runNativeOrWebInterstitialAd('post_session', isChildSafe, adConsent);
          if (outcome === 'shown') {
            setAdLedger(recordCompletedSessionForAds(true));
          } else if (outcome === 'fallback_ui') {
            const cfg = getAdConfig();
            setActiveAdOverlay({
              request: {
                kind: 'interstitial',
                placement: 'post_session',
                unitId: cfg.admobInterstitialUnitId,
                isTestMode: cfg.isTestMode,
              },
              resolve: () => {
                setAdLedger(recordCompletedSessionForAds(true));
              },
            });
          } else {
            setAdLedger(recordCompletedSessionForAds(false));
          }
        })();
      } else {
        setAdLedger(recordCompletedSessionForAds(false));
      }
    }

    // If this session was a Live Cloud Seeded Duel, publish score and reopen live scoreboard
    if (cloudRoomCode && cloudUser) {
      const duelScore =
        payload.correctCount * 1000 + Math.max(0, 500 - Math.floor(payload.elapsedMs / 300));
      void (async () => {
        try {
          await submitCloudDuelResult({
            roomCode: cloudRoomCode,
            uid: cloudUser.uid,
            score: duelScore,
            correctCount: payload.correctCount,
            elapsedMs: payload.elapsedMs,
          });
        } catch {
          // Non-blocking; room modal shows live state
        } finally {
          setActiveCloudDuelCode(cloudRoomCode);
        }
      })();
    }
  };

  const handleChangeAdConsent = useCallback((pref: AdConsentPreference) => {
    saveAdConsent(pref);
    setAdConsent(pref);
  }, []);

  useEffect(() => {
    void initializeNativeAdMobIfPresent(isChildSafe, adConsent);
  }, [isChildSafe, adConsent]);

  // Native Play Store Adaptive Banner: strictly hidden during active sessions, onboarding, or Under-13
  useEffect(() => {
    if (!appState.profile.onboardingComplete || activeSession || isChildSafe) {
      void hideAdaptiveBannerIfNative();
      return;
    }
    void showAdaptiveBannerIfNative(isChildSafe, adConsent);
  }, [appState.profile.onboardingComplete, activeSession, isChildSafe, adConsent]);

  // Native Play Store App Open resume ad (4-hour cooldown, max 2/day, never Day-1 or Under-13)
  useEffect(() => {
    if (!appState.profile.onboardingComplete || isChildSafe) return;
    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible' || activeSession) return;
      const latest = loadAdLedger();
      if (
        !canShowAppOpenAd(
          { isChildSafe, totalSessionsCompleted: appState.streak.gamesPlayed },
          latest
        )
      ) {
        return;
      }
      void (async () => {
        const res = await runNativeAppOpenAd(isChildSafe, adConsent);
        if (res === 'shown') {
          setAdLedger(recordAppOpenAdShown());
        }
      })();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [appState.profile.onboardingComplete, appState.streak.gamesPlayed, activeSession, isChildSafe, adConsent]);

  const rewardedAdsRemaining = isChildSafe ? 0 : getRemainingRewardedAdsToday(adLedger);

  const requestRewardedAd = useCallback(
    async (
      placement: RewardedPlacementId,
      rewardLabel: string,
      rewardDetail: string
    ): Promise<boolean> => {
      const latestLedger = loadAdLedger();
      if (!canWatchRewardedAd({ isChildSafe }, latestLedger)) return false;

      const outcome = await runNativeOrWebRewardedAd(placement, isChildSafe, adConsent);
      if (outcome === 'rewarded') {
        setAdLedger(recordRewardedAdWatch());
        return true;
      }
      if (outcome === 'dismissed') return false;

      const cfg = getAdConfig();
      const earned = await new Promise<boolean>((resolve) => {
        setActiveAdOverlay({
          request: {
            kind: 'rewarded',
            placement,
            rewardLabel,
            rewardDetail,
            unitId: cfg.admobRewardedUnitId,
            isTestMode: cfg.isTestMode,
          },
          resolve,
        });
      });
      if (earned) {
        setAdLedger(recordRewardedAdWatch());
      }
      return earned;
    },
    [isChildSafe, adConsent]
  );

  const handleWatchAdForHeart = useCallback(async (): Promise<boolean> => {
    const earned = await requestRewardedAd(
      'session_out_of_hearts',
      '+1 Heart',
      'Restore 1 Heart immediately and keep your puzzle run going.'
    );
    if (!earned) return false;
    playFeedbackSound('unlock', appState.profile.soundEnabled ?? true, 1);
    setAppState((prev) => {
      const nextHearts = Math.min(5, prev.resources.heartsRemaining + 1);
      return {
        ...prev,
        resources: {
          ...prev.resources,
          heartsRemaining: nextHearts,
          heartRefillAtMs: nextHearts >= 5 ? null : prev.resources.heartRefillAtMs,
        },
      };
    });
    return true;
  }, [requestRewardedAd, appState.profile.soundEnabled]);

  const handleWatchAdForHint = useCallback(async (): Promise<boolean> => {
    const earned = await requestRewardedAd(
      'session_free_hint',
      '+1 Free Hint',
      'Unlock a guided hint right away for this puzzle.'
    );
    if (!earned) return false;
    playFeedbackSound('unlock', appState.profile.soundEnabled ?? true, 1);
    return true;
  }, [requestRewardedAd, appState.profile.soundEnabled]);

  const handleWatchAdForSparks = useCallback(async (): Promise<boolean> => {
    const earned = await requestRewardedAd(
      'home_free_sparks',
      '+10 Sparks',
      'Add 10 free Sparks directly to your vault for power-ups.'
    );
    if (!earned) return false;
    playFeedbackSound('unlock', appState.profile.soundEnabled ?? true, 1);
    setAppState((prev) => ({
      ...prev,
      gameProgress: {
        ...prev.gameProgress,
        sparks: prev.gameProgress.sparks + 10,
      },
    }));
    return true;
  }, [requestRewardedAd, appState.profile.soundEnabled]);

  const handleWatchAdForStreakFreeze = useCallback(async (): Promise<boolean> => {
    const earned = await requestRewardedAd(
      'home_streak_freeze',
      '+1 Streak Freeze',
      'Protect your daily streak automatically if you miss a day.'
    );
    if (!earned) return false;
    playFeedbackSound('unlock', appState.profile.soundEnabled ?? true, 1);
    setAppState((prev) => ({
      ...prev,
      gameProgress: {
        ...prev.gameProgress,
        streakFreezes: Math.min(2, prev.gameProgress.streakFreezes + 1),
      },
    }));
    return true;
  }, [requestRewardedAd, appState.profile.soundEnabled]);

  const handleWatchAdDoubleSession = useCallback(async (): Promise<boolean> => {
    const earned = await requestRewardedAd(
      'session_double_rewards',
      '2× Sparks & +50% XP',
      'Double your Sparks and boost session XP before collecting.'
    );
    if (earned) {
      playFeedbackSound('celebrate', appState.profile.soundEnabled ?? true, 1);
    }
    return earned;
  }, [requestRewardedAd, appState.profile.soundEnabled]);

  const iqTelemetry = computeCalibratedIqTelemetry(
    appState.areaProgress,
    appState.streak.completedEpochDays.length
  );
  const iqIndex = iqTelemetry.skillIndex;
  const knowledgeLevel = iqTelemetry.knowledgeLevel;
  const calibrationLabel = `${iqTelemetry.masteryBand} · ${iqTelemetry.calibrationSummary}`;
  const tasksCompleted = Object.values(appState.gameProgress.taskRecords).filter(
    (r) => r.playCount > 0
  ).length;

  const handleRetryMissed = (
    missedItems: QuestionItem[],
    completedPayload: SessionCompletionPayload
  ) => {
    handleCompleteSession(completedPayload, { skipInterstitial: true });
    if (missedItems.length === 0) return;
    const stamp = Date.now();
    const retryQuestions = missedItems.map((q, idx) => ({
      ...q,
      id: `${q.id}_retry_${stamp}_${idx}`,
    }));
    setActiveSession({
      mode: 'MISTAKE_REVIEW',
      title: 'Quick Retry',
      questions: retryQuestions,
      beatLabels: retryQuestions.map((_, idx) => `Retry ${idx + 1}`),
      worldId: completedPayload.config.worldId,
      worldTitle: completedPayload.config.worldTitle ?? currentChapter.spec.title,
      taskTip: 'Second chance! Apply the pattern you just saw to lock it into memory.',
    });
  };

  const launchDailySpecial = useCallback(() => {
    const daily = buildGlobalDailyPuzzle(getLocalDateKey(), appState.profile.language);
    setActiveSession({
      mode: 'DAILY',
      isDailySpecial: true,
      dailyPuzzleNumber: daily.puzzleNumber,
      title: `KnowIQ Daily #${daily.puzzleNumber}`,
      questions: daily.questions,
      beatLabels: daily.beatLabels,
      taskType: 'MYSTERY',
      worldId: currentChapter.spec.id,
      worldTitle: `KnowIQ Daily #${daily.puzzleNumber}`,
      taskTip: 'Global Daily Set — same 5 puzzles for everyone today. Solve cleanly for green tiles!',
    });
  }, [appState.profile.language, currentChapter.spec.id]);

  // Deep-link /daily -> launch today's Global Daily Puzzle automatically for onboarded users
  useEffect(() => {
    if (route.openDaily && appState.profile.onboardingComplete && !activeSession && !autoOpenedDailyRef.current) {
      autoOpenedDailyRef.current = true;
      launchDailySpecial();
      navigate('/', true);
    }
  }, [route.openDaily, appState.profile.onboardingComplete, activeSession, launchDailySpecial, navigate]);

  const handleCreateCloudDuel = useCallback(
    async (questionCount: 5 | 8 | 10) => {
      if (!cloudUser) return;
      const room = await createCloudDuelRoom({
        user: cloudUser,
        hostName: appState.profile.nickname,
        worldId: currentChapter.spec.id,
        questionCount,
      });
      setActiveCloudDuelCode(room.roomCode);
      navigate(`/duel/${room.roomCode}`);
    },
    [cloudUser, appState.profile.nickname, currentChapter.spec.id, navigate]
  );

  const handleJoinCloudDuel = useCallback(
    async (roomCode: string) => {
      if (!cloudUser) return;
      await joinCloudDuelRoom(roomCode, cloudUser, appState.profile.nickname);
    },
    [cloudUser, appState.profile.nickname]
  );

  const handleStartSeededCloudMatch = useCallback(
    (room: CloudChallengeRoom) => {
      const { questions, beatLabels } = buildSessionQuestions({
        count: room.questionCount,
        seed: room.seed,
        ageMode: effAge,
        language: appState.profile.language,
        areaProgress: appState.areaProgress,
      });
      setActiveCloudDuelCode(null);
      setActiveSession({
        mode: 'COMPETITION',
        title: `Live Duel ${room.roomCode}`,
        questions,
        beatLabels,
        worldId: room.worldId,
        worldTitle: `Live Seeded Duel · ${room.roomCode}`,
        taskTip: 'Both players solve the exact same puzzle seed. Accuracy + speed decide the winner!',
        cloudDuelRoomCode: room.roomCode,
        cloudDuelSeed: room.seed,
      });
    },
    [effAge, appState.profile.language, appState.areaProgress]
  );

  if (activeSession) {
    const sessionKey = `${activeSession.mode}_${activeSession.title}_${activeSession.questions
      .map((q) => q.id)
      .join('|')}`;
    return (
      <>
        <SessionScreen
          key={sessionKey}
          config={activeSession}
          language={appState.profile.language}
          nickname={appState.profile.nickname}
          avatarRecipe={appState.profile.avatarRecipe}
          streakDays={appState.streak.currentStreak}
          inviteCode={appState.profile.inviteCode}
          iqIndex={iqIndex}
          knowledgeLevel={knowledgeLevel}
          tasksCompleted={tasksCompleted}
          calibrationLabel={calibrationLabel}
          topSkill={iqTelemetry.topSkillTitle}
          percentileLabel={iqTelemetry.topPercentileLabel}
          soundEnabled={appState.profile.soundEnabled ?? true}
          onToggleSound={() =>
            setAppState((prev) => ({
              ...prev,
              profile: {
                ...prev.profile,
                soundEnabled: !(prev.profile.soundEnabled ?? true),
              },
            }))
          }
          isChildSafe={isChildSafe}
          reducedMotion={reducedMotion}
          resources={appState.resources}
          unlimitedHintsActive={unlimitedHintsActive}
          unlimitedHeartsActive={unlimitedHeartsActive}
          doubleXpActive={doubleXpActive}
          rewardedAdsRemaining={rewardedAdsRemaining}
          onConsumeHint={handleConsumeHint}
          onConsumeHeart={handleConsumeHeart}
          onWatchAdForHeart={handleWatchAdForHeart}
          onWatchAdForHint={handleWatchAdForHint}
          onWatchAdDoubleRewards={handleWatchAdDoubleSession}
          onFinish={handleCompleteSession}
          onRetryMissed={handleRetryMissed}
          onExit={() => setActiveSession(null)}
        />
        <AdOverlayModal
          request={activeAdOverlay?.request ?? null}
          onComplete={(earned) => {
            const pending = activeAdOverlay;
            setActiveAdOverlay(null);
            pending?.resolve(earned);
          }}
        />
      </>
    );
  }

  const handleOnboardingComplete = (calibration?: OnboardingCalibrationPayload) => {
    if (calibration && calibration.outcomes.length > 0) {
      setAppState((prev) => {
        const todayEpoch = currentEpochDay();
        const todayKey = getLocalDateKey(new Date());
        const nextAreas = applyStarterCalibration(prev.areaProgress, calibration.outcomes);

        const nextReview = { ...prev.reviewEntries };
        for (const outcome of calibration.outcomes) {
          const vg = outcome.item.variantGroup || outcome.item.id;
          nextReview[vg] = updateReviewEntry(
            nextReview[vg],
            vg,
            outcome.item.area,
            outcome.correct,
            false,
            todayEpoch
          );
        }

        const correctCount = calibration.outcomes.filter((o) => o.correct).length;
        const accPct = Math.round((correctCount / Math.max(1, calibration.outcomes.length)) * 100);
        const completedDays = prev.streak.completedEpochDays.includes(todayEpoch)
          ? prev.streak.completedEpochDays
          : [...prev.streak.completedEpochDays, todayEpoch];
        const prevDateKeys = prev.streak.completedDateKeys ?? [];
        const completedDateKeys = prevDateKeys.includes(todayKey)
          ? prevDateKeys
          : [...prevDateKeys, todayKey];

        const prevDailyXp = prev.streak.dailyXpHistory?.[todayKey] ?? 0;
        const prevDayActivity = prev.streak.dailyActivityHistory?.[todayKey] ?? {
          xp: prevDailyXp,
          tasks: 0,
          accuracySum: 0,
          accuracyCount: 0,
        };
        const nextStreak = Math.max(1, prev.streak.currentStreak);

        return {
          ...prev,
          areaProgress: nextAreas,
          reviewEntries: nextReview,
          streak: {
            ...prev.streak,
            currentStreak: nextStreak,
            longestStreak: Math.max(prev.streak.longestStreak, nextStreak),
            completedEpochDays: completedDays,
            completedDateKeys,
            lastActiveDateKey: todayKey,
            xp: prev.streak.xp + calibration.xpEarned,
            dailyXpHistory: {
              ...(prev.streak.dailyXpHistory ?? {}),
              [todayKey]: prevDailyXp + calibration.xpEarned,
            },
            dailyActivityHistory: {
              ...(prev.streak.dailyActivityHistory ?? {}),
              [todayKey]: {
                xp: prevDayActivity.xp + calibration.xpEarned,
                tasks: prevDayActivity.tasks + 1,
                accuracySum: prevDayActivity.accuracySum + accPct,
                accuracyCount: prevDayActivity.accuracyCount + 1,
              },
            },
            gamesPlayed: prev.streak.gamesPlayed + 1,
            todayTasksCompleted: prev.streak.todayTasksCompleted + 1,
            todayAccuracySum: prev.streak.todayAccuracySum + accPct,
            todayAccuracyCount: prev.streak.todayAccuracyCount + 1,
            widgetPinned: calibration.widgetPinned ?? prev.streak.widgetPinned,
          },
          gameProgress: {
            ...prev.gameProgress,
            sparks:
              prev.gameProgress.sparks +
              calibration.sparksEarned +
              (prev.profile.referredByCode && !prev.gameProgress.claimedReferralBonus ? 15 : 0),
            claimedReferralBonus:
              prev.gameProgress.claimedReferralBonus || Boolean(prev.profile.referredByCode),
          },
        };
      });
    } else {
      setAppState((prev) => {
        const grantReferral =
          Boolean(prev.profile.referredByCode) && !prev.gameProgress.claimedReferralBonus;
        const teaserXp = calibration?.xpEarned ?? 0;
        const teaserSparks = calibration?.sparksEarned ?? 0;
        if (
          !grantReferral &&
          calibration?.widgetPinned === undefined &&
          teaserXp <= 0 &&
          teaserSparks <= 0
        ) {
          return prev;
        }
        const todayKey = getLocalDateKey(new Date());
        const prevDailyXp = prev.streak.dailyXpHistory?.[todayKey] ?? 0;
        return {
          ...prev,
          streak: {
            ...prev.streak,
            xp: prev.streak.xp + teaserXp,
            dailyXpHistory:
              teaserXp > 0
                ? {
                    ...(prev.streak.dailyXpHistory ?? {}),
                    [todayKey]: prevDailyXp + teaserXp,
                  }
                : prev.streak.dailyXpHistory,
            widgetPinned:
              calibration?.widgetPinned !== undefined
                ? Boolean(calibration.widgetPinned)
                : prev.streak.widgetPinned,
          },
          gameProgress: {
            ...prev.gameProgress,
            sparks: prev.gameProgress.sparks + teaserSparks + (grantReferral ? 15 : 0),
            claimedReferralBonus: prev.gameProgress.claimedReferralBonus || grantReferral,
          },
        };
      });
    }
    setActiveTab('home');
  };

  // Allow public /science, /privacy, /terms info pages even before onboarding completes
  if (route.infoPage) {
    return (
      <div className="min-h-[100dvh] bg-[var(--kq-bg)] text-[var(--kq-text)]">
        <OfflineIndicator />
        <main className="max-w-5xl mx-auto px-3 sm:px-6 py-5 sm:py-8">
          <Suspense
            fallback={
              <div className="py-12 text-center text-xs font-semibold text-[var(--kq-muted)]">
                Loading...
              </div>
            }
          >
            <InfoPages
              page={route.infoPage}
              onBack={() => navigate('/')}
              onSwitchPage={(p: InfoPageId) => navigate(`/${p}`)}
            />
          </Suspense>
        </main>
      </div>
    );
  }

  if (!appState.profile.onboardingComplete) {
    return (
      <OnboardingFlow
        profile={appState.profile}
        onUpdateProfile={(patch) =>
          setAppState((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }))
        }
        onApplyInviteCode={handleApplyInviteCode}
        onComplete={handleOnboardingComplete}
      />
    );
  }

  const navItems: { id: AppTabId; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: copy.navHome, icon: <Home className="w-4 h-4" /> },
    { id: 'growth', label: copy.navGrowth, icon: <Activity className="w-4 h-4" /> },
    { id: 'friends', label: copy.navFriends, icon: <Users className="w-4 h-4" /> },
    { id: 'me', label: copy.navMe, icon: <User className="w-4 h-4" /> },
  ];

  const level = Math.floor(appState.streak.xp / 60) + 1;
  const flag = getCountryFlag(appState.profile.country);
  const todayEp = currentEpochDay();
  const dueReviewCount = Object.values(appState.reviewEntries).filter(
    (r) => r.missesLast14Days > 0 || r.nextReviewEpochDay <= todayEp
  ).length;

  let weeklyXp = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const k = getLocalDateKey(d);
    weeklyXp += appState.streak.dailyXpHistory?.[k] ?? 0;
  }

  return (
    <div
      className="min-h-[100dvh] text-[var(--kq-text)] pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-8 transition-colors"
      style={activeTab === 'home' ? { background: chapterBg } : { backgroundColor: 'var(--kq-bg)' }}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#5C11ED] focus:text-white focus:text-xs focus:font-bold focus:shadow-lg"
      >
        Skip to main content
      </a>
      <OfflineIndicator />

      {activeCloudDuelCode && !isChildSafe && (
        <CloudDuelLobbyModal
          roomCode={activeCloudDuelCode}
          currentUid={cloudUser?.uid ?? null}
          onStartSeededMatch={handleStartSeededCloudMatch}
          onJoinAsGuest={handleJoinCloudDuel}
          onSignIn={handleGoogleSignIn}
          onClose={() => {
            setActiveCloudDuelCode(null);
            if (route.duelCode) {
              navigate('/friends', true);
            }
          }}
        />
      )}
      {/* Slide-out Left Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-72 sm:w-80 max-w-[85vw] h-full bg-[var(--kq-surface)] border-r border-[var(--kq-border)] p-4 sm:p-5 flex flex-col justify-between overflow-y-auto shadow-2xl">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-lg text-[#5C11ED] dark:text-[#CEF818]">
                  KnowIQ
                </span>
                <button
                  onClick={() => setDrawerOpen(false)}
                  className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[var(--kq-muted)] hover:bg-[var(--kq-surface-tint)]"
                  aria-label="Close drawer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3.5 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center gap-3">
                <AvatarPortrait
                  recipe={appState.profile.avatarRecipe}
                  size={52}
                  roundedSquare
                  xp={appState.streak.xp}
                  showLevelBadge
                />
                <div className="min-w-0">
                  <p className="font-bold text-sm text-[var(--kq-text)] truncate">
                    {appState.profile.nickname}
                  </p>
                  <p className="text-xs text-[var(--kq-muted)] truncate">
                    {flag} {appState.profile.country} · Lv.{level}
                  </p>
                  <p className="text-[11px] font-bold text-[#5C11ED] dark:text-[#CEF818] truncate">
                    Ch.{currentChapter.spec.number} {currentChapter.spec.title}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                <div className="p-2.5 rounded-xl bg-[var(--kq-surface-tint)]">
                  <p className="text-sm tabular-nums">⚡ {appState.streak.xp}</p>
                  <p className="text-[11px] text-[var(--kq-muted)]">{copy.xpLabel}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-[var(--kq-surface-tint)]">
                  <p className="text-sm tabular-nums">🔥 {appState.streak.currentStreak}d</p>
                  <p className="text-[11px] text-[var(--kq-muted)]">{copy.streakLabel}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-[var(--kq-surface-tint)]">
                  <p className="text-sm tabular-nums text-rose-500">
                    ♥ {unlimitedHeartsActive ? '∞' : `${appState.resources.heartsRemaining}/5`}
                  </p>
                  <p className="text-[11px] text-[var(--kq-muted)]">
                    {unlimitedHeartsActive
                      ? copy.activeLabel
                      : appState.resources.heartsRemaining < 5
                        ? formatCountdown(appState.resources.heartRefillAtMs, nowMs)
                        : '5h'}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-[var(--kq-surface-tint)]">
                  <p className="text-sm tabular-nums text-[#FFB020]">
                    💡 {unlimitedHintsActive ? '∞' : `${appState.resources.hintsRemaining}/3`}
                  </p>
                  <p className="text-[11px] text-[var(--kq-muted)]">
                    {unlimitedHintsActive
                      ? copy.activeLabel
                      : appState.resources.hintsRemaining < 3
                        ? formatCountdown(appState.resources.hintRefillAtMs, nowMs)
                        : '6h'}
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-2">
                <p className="text-xs font-bold text-[var(--kq-muted)]">{copy.displayTheme}</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setAppState((p) => ({ ...p, themeMode: 'LIGHT' }))}
                    className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border ${
                      appState.themeMode === 'LIGHT'
                        ? 'border-[#5C11ED] bg-[#5C11ED] text-white'
                        : 'border-[var(--kq-border)] text-[var(--kq-text)]'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" /> {copy.whiteMode}
                  </button>
                  <button
                    onClick={() => setAppState((p) => ({ ...p, themeMode: 'DARK' }))}
                    className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border ${
                      appState.themeMode === 'DARK'
                        ? 'border-[#5C11ED] bg-[#5C11ED] text-white'
                        : 'border-[var(--kq-border)] text-[var(--kq-text)]'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" /> {copy.darkMode}
                  </button>
                </div>
              </div>

              {!isChildSafe ? (
                <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold text-[var(--kq-muted)]">{copy.inviteCodeLabel}</p>
                    <p className="text-sm font-bold tabular-nums">{appState.profile.inviteCode}</p>
                  </div>
                  <button
                    onClick={() => {
                      void copyTextSafely(appState.profile.inviteCode);
                      setCopiedDrawerCode(true);
                      setTimeout(() => setCopiedDrawerCode(false), 1500);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#5C11ED] text-white text-xs font-bold flex items-center gap-1"
                  >
                    {copiedDrawerCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedDrawerCode ? copy.copiedLabel : copy.copyLabel}
                  </button>
                </div>
              ) : (
                <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  Safe Explorer Mode · Social links hidden for learners under 13.
                </div>
              )}
              {/* Cloud Sync + PWA Install inside Drawer */}
              <div className="space-y-2">
                {cloudUser ? (
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    <Cloud className="w-4 h-4 shrink-0" />
                    <span className="truncate">{cloudUser.email || 'Cloud Synced'}</span>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setDrawerOpen(false);
                      void handleGoogleSignIn();
                    }}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <LogIn className="w-3.5 h-3.5 text-[#CEF818]" /> Sign in to Sync Progress
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-bold text-[var(--kq-muted)]">
                <button
                  onClick={() => {
                    setDrawerOpen(false);
                    navigate('/science');
                  }}
                  className="hover:text-[#5C11ED] dark:hover:text-[#CEF818] flex items-center gap-1"
                >
                  <BookOpen className="w-3 h-3" /> Science
                </button>
                <span>·</span>
                <button
                  onClick={() => {
                    setDrawerOpen(false);
                    navigate('/privacy');
                  }}
                  className="hover:text-[#5C11ED] dark:hover:text-[#CEF818]"
                >
                  Privacy
                </button>
                <span>·</span>
                <button
                  onClick={() => {
                    setDrawerOpen(false);
                    navigate('/terms');
                  }}
                  className="hover:text-[#5C11ED] dark:hover:text-[#CEF818]"
                >
                  Terms
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--kq-border)] space-y-1.5">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setDrawerOpen(false);
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-left text-sm font-bold flex items-center gap-2.5 ${
                    activeTab === item.id
                      ? 'bg-[#5C11ED] text-white'
                      : 'text-[var(--kq-text)] hover:bg-[var(--kq-surface-tint)]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* Compact Old-Mobile-Friendly Top Bar (No Voice Mute Button) */}
      <header className="sticky top-0 z-30 border-b border-[var(--kq-border)] bg-[var(--kq-surface)]/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-2.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              onClick={() => setDrawerOpen(true)}
              className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[var(--kq-text)] hover:bg-[var(--kq-surface-tint)]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab('home')}
              className="flex items-center gap-1.5 text-base sm:text-xl font-display font-bold tracking-tight text-[var(--kq-text)] whitespace-nowrap"
            >
              <img
                src="/assets/knowiq/knowiq_logo.png"
                alt="KnowIQ"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-cover border border-[#5C11ED]/30"
              />
              <span>KnowIQ</span>
            </button>
          </div>

          <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                aria-current={activeTab === item.id ? 'page' : undefined}
                className={`text-sm font-bold whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  activeTab === item.id
                    ? 'border-[#5C11ED] text-[#5C11ED] dark:text-[#CEF818] dark:border-[#CEF818]'
                    : 'border-transparent text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm font-bold tabular-nums">
              <span className="flex items-center gap-0.5 text-[#5C11ED] dark:text-[#CEF818]">
                <Zap className="w-4 h-4 fill-current" />
                {appState.streak.xp}
              </span>
              <span className="flex items-center gap-0.5 text-[var(--kq-text)]">
                <Flame className="w-4 h-4 text-[#FFB020] fill-[#FFB020]" />
                {appState.streak.currentStreak}
              </span>
              <span className="flex items-center gap-0.5 text-rose-500">
                <Heart className="w-4 h-4 fill-rose-500" />
                {unlimitedHeartsActive ? '∞' : appState.resources.heartsRemaining}
              </span>
              <span className="hidden sm:flex items-center gap-1 text-[#FFB020]">
                <Lightbulb className="w-4 h-4" />
                {unlimitedHintsActive ? '∞' : `${appState.resources.hintsRemaining}/3`}
              </span>
            </div>

            <button
              onClick={() =>
                setAppState((prev) => ({
                  ...prev,
                  themeMode: prev.themeMode === 'DARK' ? 'LIGHT' : 'DARK',
                }))
              }
              className="min-h-[36px] min-w-[36px] rounded-xl border border-[var(--kq-border)] flex items-center justify-center text-[var(--kq-text)] hover:bg-[var(--kq-surface-tint)]"
              aria-label="Toggle Dark or White Mode"
            >
              {appState.themeMode === 'DARK' ? (
                <Sun className="w-4 h-4 text-[#CEF818]" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <button
              onClick={() => setActiveTab('me')}
              className="rounded-xl p-0.5 hover:opacity-90 transition-opacity"
              aria-label="Open profile"
            >
              <AvatarPortrait
                recipe={appState.profile.avatarRecipe}
                size={32}
                roundedSquare
                xp={appState.streak.xp}
              />
            </button>
          </div>
        </div>
      </header>

      {activeTransition && (
        <TransitionOverlay
          transition={activeTransition}
          avatarRecipe={appState.profile.avatarRecipe}
          xp={appState.streak.xp}
          onFinish={handleFinishTransition}
        />
      )}

      <main id="main-content" className="max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-7">
        {trophyToast && (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 px-4 py-3 rounded-2xl bg-[#1E0B5C] text-white border border-[#CEF818]/60 shadow-lg flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Trophy className="w-5 h-5 text-[#CEF818] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#CEF818]">
                  Trophy Unlocked! +{trophyToast.bonusSparks} Sparks
                </p>
                <p className="text-xs text-white/90 truncate">
                  {trophyToast.titles.join(' · ')}
                </p>
              </div>
            </div>
            <button
              onClick={() => setTrophyToast(null)}
              className="text-white/75 hover:text-white shrink-0"
              aria-label="Dismiss trophy notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {authNotice && (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 px-4 py-2.5 rounded-2xl bg-amber-500/12 border border-amber-500/30 text-xs font-semibold text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2"
          >
            <span>{authNotice}</span>
            <button onClick={() => setAuthNotice(null)} aria-label="Dismiss notice">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {activeTab === 'home' && (
          <WorldMapScreen
            nickname={appState.profile.nickname}
            language={appState.profile.language}
            themeMode={appState.themeMode}
            streak={appState.streak}
            gameProgress={appState.gameProgress}
            previewTarget={previewTarget}
            resources={appState.resources}
            unlimitedHintsActive={unlimitedHintsActive}
            unlimitedHeartsActive={unlimitedHeartsActive}
            doubleXpActive={doubleXpActive}
            dueReviewCount={dueReviewCount}
            skillIndex={iqIndex}
            soundEnabled={appState.profile.soundEnabled ?? true}
            isChildSafe={isChildSafe}
            rewardedAdsRemaining={rewardedAdsRemaining}
            onWatchAdForSparks={handleWatchAdForSparks}
            onWatchAdForHeart={handleWatchAdForHeart}
            onWatchAdForStreakFreeze={handleWatchAdForStreakFreeze}
            onSelectChapterUnit={(chapterId, unitIndex) =>
              triggerChapterOrUnitTransition(chapterId, unitIndex)
            }
            onExitPreview={() =>
              triggerChapterOrUnitTransition(
                appState.gameProgress.currentChapterId,
                appState.gameProgress.currentUnitIndex
              )
            }
            onStartTask={(chapter: BlueprintChapter, task: BlueprintTask, unitTitle: string) =>
              launchSession({
                mode: 'WORLD_TASK',
                title: task.skin,
                count: task.questionCount13Plus,
                focusArea: task.focusArea,
                difficulty: task.baseDifficulty,
                taskId: task.id,
                taskType: task.type,
                worldId: chapter.spec.id,
                worldTitle: chapter.spec.title,
                unitTitle,
                taskTip: `Fun Fact (${chapter.spec.title}): ${task.funFactText}`,
              })
            }
            onStartDailyChallenge={() =>
              launchSession({
                mode: 'DAILY',
                title: 'Daily Orbit Boost',
                count: 5,
                worldId: currentChapter.spec.id,
                worldTitle: currentChapter.spec.title,
                taskTip: 'Daily Blitz: Answer fast & accurately for extra Speed XP!',
              })
            }
            onStartDailySpecial={launchDailySpecial}
            onStartMistakeReview={launchMistakeReview}
            onBuyPowerUp={handleBuyPowerUp}
            onClaimDailyQuest={handleClaimDailyQuest}
            onClaimDailyChest={handleClaimDailyChest}
            onTogglePinWidget={() =>
              setAppState((prev) => ({
                ...prev,
                streak: { ...prev.streak, widgetPinned: !prev.streak.widgetPinned },
              }))
            }
          />
        )}

        <Suspense
          fallback={
            <div className="py-12 text-center text-xs font-semibold text-[var(--kq-muted)]">
              Loading view...
            </div>
          }
        >
          {activeTab === 'growth' && (
            <GrowthScreen
              language={appState.profile.language}
              nickname={appState.profile.nickname}
              avatarRecipe={appState.profile.avatarRecipe}
              inviteCode={appState.profile.inviteCode}
              chapterTitle={currentChapter.spec.title}
              tasksCompleted={tasksCompleted}
              streak={appState.streak}
              gameProgress={appState.gameProgress}
              areaProgress={appState.areaProgress}
              dueReviewCount={dueReviewCount}
              isChildSafe={isChildSafe}
              onOpenMonthlyCheck={() =>
                launchSession({
                  mode: 'STARTER',
                  title: '13-Skill Monthly Check',
                  count: 13,
                  worldTitle: currentChapter.spec.title,
                })
              }
              onStartMistakeReview={launchMistakeReview}
              onDrillArea={(area, title) =>
                launchSession({
                  mode: 'QUICK',
                  title: `${title} Drill`,
                  count: 5,
                  focusArea: area,
                  worldTitle: currentChapter.spec.title,
                  taskTip: `Targeted 5-puzzle adaptive drill for ${title}.`,
                })
              }
            />
          )}

          {activeTab === 'friends' && (
            <FriendsScreen
              profile={appState.profile}
              weeklyXp={weeklyXp}
              totalXp={appState.streak.xp}
              streakDays={appState.streak.currentStreak}
              iqIndex={iqIndex}
              knowledgeLevel={knowledgeLevel}
              tasksCompleted={tasksCompleted}
              calibrationLabel={calibrationLabel}
              topSkill={iqTelemetry.topSkillTitle}
              percentileLabel={iqTelemetry.topPercentileLabel}
              chapterTitle={currentChapter.spec.title}
              inviteRewards={appState.inviteRewards}
              unlimitedHintsActive={unlimitedHintsActive}
              unlimitedHeartsActive={unlimitedHeartsActive}
              cloudUid={cloudUser?.uid ?? null}
              claimedCoopWeeks={appState.gameProgress.claimedCoopWeeks ?? []}
              onClaimWeeklyCoop={handleClaimWeeklyCoop}
              onSignInGoogle={handleGoogleSignIn}
              onCreateCloudDuel={handleCreateCloudDuel}
              onOpenCloudDuel={(code) => {
                setActiveCloudDuelCode(code);
                navigate(`/duel/${code}`);
              }}
              onSimulateFriendJoin={handleSimulateFriendJoin}
              onStartCompetition={(room) =>
                launchSession({
                  mode: 'COMPETITION',
                  title: room.title,
                  count: room.questionCount,
                  worldTitle: currentChapter.spec.title,
                  competitionRoom: room,
                })
              }
              onReturnHome={() => setActiveTab('home')}
            />
          )}

          {activeTab === 'me' && (() => {
            const allTrophies = evaluateTrophies(
              appState.streak,
              appState.gameProgress,
              appState.areaProgress
            );
            return (
              <MeScreen
                profile={appState.profile}
                themeMode={appState.themeMode}
                streak={appState.streak}
                resources={appState.resources}
                inviteRewards={appState.inviteRewards}
                unlimitedHintsActive={unlimitedHintsActive}
                unlimitedHeartsActive={unlimitedHeartsActive}
                chapterTitle={currentChapter.spec.title}
                unlockedTrophyCount={allTrophies.filter((t) => t.unlocked).length}
                totalTrophyCount={allTrophies.length}
                cloudUserEmail={cloudUser?.email ?? null}
                cloudSyncStatus={cloudSyncStatus}
                onSignInGoogle={handleGoogleSignIn}
                onSignOutGoogle={handleGoogleSignOut}
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportBackup}
                onOpenInfoPage={(page) => navigate(`/${page}`)}
                onUpdateProfile={(patch) =>
                  setAppState((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }))
                }
                onTogglePinWidget={() =>
                  setAppState((prev) => ({
                    ...prev,
                    streak: { ...prev.streak, widgetPinned: !prev.streak.widgetPinned },
                  }))
                }
                onToggleTheme={(mode) => setAppState((prev) => ({ ...prev, themeMode: mode }))}
                adConsent={adConsent}
                onChangeAdConsent={handleChangeAdConsent}
                rewardedAdsRemaining={rewardedAdsRemaining}
                onResetAll={() => {
                  localStorage.removeItem(STORAGE_KEY);
                  setAppState(createInitialState());
                  setActiveTab('home');
                }}
              />
            );
          })()}
        </Suspense>
      </main>

      {/* Mobile Bottom 4-Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] bg-[var(--kq-surface)]/95 backdrop-blur-md border-t border-[var(--kq-border)] grid grid-cols-4 items-center"
      >
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold leading-tight ${
                active ? 'text-[#5C11ED] dark:text-[#CEF818]' : 'text-[var(--kq-muted)]'
              }`}
            >
              {item.icon}
              <span className="truncate max-w-full px-1">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <AdOverlayModal
        request={activeAdOverlay?.request ?? null}
        onComplete={(earned) => {
          const pending = activeAdOverlay;
          setActiveAdOverlay(null);
          pending?.resolve(earned);
        }}
      />
    </div>
  );
}
