import { User } from 'firebase/auth';
import {
  Unsubscribe,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import { isValidDuelRoomCode } from '../utils/stateSanitizer';
import {
  AGE_MODES,
  AppThemeMode,
  AreaProgress,
  COGNITIVE_AREAS,
  CognitiveAreaId,
  GameProgressState,
  InviteRewardState,
  ResourceTimerState,
  ReviewEntry,
  StreakState,
  UserProfile,
  effectiveAgeMode,
} from '../types/knowiq';

export interface PersistedAppState {
  profile: UserProfile;
  themeMode: AppThemeMode;
  streak: StreakState;
  gameProgress: GameProgressState;
  resources: ResourceTimerState;
  inviteRewards: InviteRewardState;
  areaProgress: Record<CognitiveAreaId, AreaProgress>;
  reviewEntries: Record<string, ReviewEntry>;
}

export interface CloudLeagueEntry {
  userId: string;
  nickname: string;
  country: string;
  weekKey: string;
  weeklyXp: number;
  skillIndex: number;
  leagueTier: number;
  streakDays: number;
}

export interface CloudChallengeRoom {
  roomCode: string;
  hostUid: string;
  hostName: string;
  title: string;
  mode: 'TRIVIA' | 'PUZZLE_RUSH' | 'MIXED';
  worldId: string;
  questionCount: number;
  timeLimitSeconds: number;
  seed: number;
  status: 'WAITING' | 'ACTIVE' | 'FINISHED';
  participantUids: string[];
  hostFinished: boolean;
  hostScore: number;
  hostCorrect: number;
  hostElapsedMs: number;
  guestFinished: boolean;
  guestScore: number;
  guestCorrect: number;
  guestElapsedMs: number;
  guestUid?: string;
  guestName?: string;
  winnerUid?: string;
  winnerName?: string;
}

const VALID_DAILY_GOALS = [2, 5, 10, 15, 25];

function clampInt(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function sanitizeGoalMinutes(mins: number): number {
  if (VALID_DAILY_GOALS.includes(mins)) return mins;
  return 5;
}

function sanitizeNickname(name: string): string {
  const cleaned = (name || 'Explorer').trim().slice(0, 32);
  return cleaned.length > 0 ? cleaned : 'Explorer';
}

function sanitizeCountry(country: string): string {
  const cleaned = (country || 'Global').trim().slice(0, 48);
  return cleaned.length >= 2 ? cleaned : 'Global';
}

function sanitizeProfileForCloud(profile: UserProfile): Record<string, unknown> {
  // Never upload base64 customPhotoDataUrl to Firestore; keep local photos strictly on-device.
  const { customPhotoDataUrl: _omitPhoto, ...safeAvatar } = profile.avatarRecipe;
  return {
    nickname: sanitizeNickname(profile.nickname),
    gender: profile.gender,
    age: clampInt(profile.age, 3, 99),
    country: sanitizeCountry(profile.country),
    ageMode: profile.ageMode,
    language: profile.language,
    avatarRecipe: {
      ...safeAvatar,
      portraitMode:
        safeAvatar.portraitMode === 'custom_photo' ? '3d_preset' : safeAvatar.portraitMode,
    },
    dailyGoalMinutes: sanitizeGoalMinutes(profile.dailyGoalMinutes),
    streakRemindersEnabled: Boolean(profile.streakRemindersEnabled),
    onboardingComplete: Boolean(profile.onboardingComplete),
    starterCheckComplete: Boolean(profile.starterCheckComplete),
    inviteCode: (profile.inviteCode || 'KNOW-1000').slice(0, 24),
    referredByCode: (profile.referredByCode || '').slice(0, 24),
    challengeWins: clampInt(profile.challengeWins, 0, 100000),
    challengePlayed: clampInt(profile.challengePlayed, 0, 100000),
    soundEnabled: profile.soundEnabled ?? true,
    textScale: profile.textScale ?? 'standard',
    reducedMotion: Boolean(profile.reducedMotion),
    highContrast: Boolean(profile.highContrast),
  };
}

function trimReviewEntriesForCloud(
  entries: Record<string, ReviewEntry>
): Record<string, ReviewEntry> {
  const list = Object.entries(entries);
  if (list.length <= 240) return entries;
  // Keep most recently reviewed or missed entries within rule bound (<= 300)
  list.sort((a, b) => (b[1].lastReviewEpochDay ?? 0) - (a[1].lastReviewEpochDay ?? 0));
  return Object.fromEntries(list.slice(0, 240));
}

export function getIsoWeekKey(date: Date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function mergeLocalAndCloudState(
  local: PersistedAppState,
  cloudRaw: Record<string, unknown>
): PersistedAppState {
  const cloudProfile = (cloudRaw.profileData as Partial<UserProfile> | undefined) ?? {};
  const cloudStreak = (cloudRaw.streakData as Partial<StreakState> | undefined) ?? {};
  const cloudGame = (cloudRaw.gameProgressData as Partial<GameProgressState> | undefined) ?? {};
  const cloudAreas =
    (cloudRaw.areaProgressData as Partial<Record<CognitiveAreaId, AreaProgress>> | undefined) ?? {};
  const cloudReviews =
    (cloudRaw.reviewEntriesData as Record<string, ReviewEntry> | undefined) ?? {};

  const localXp = local.streak.xp;
  const cloudXp = typeof cloudStreak.xp === 'number' ? cloudStreak.xp : Number(cloudRaw.xp ?? 0);
  const cloudWins = cloudXp >= localXp;

  // Merge task records keeping highest stars/accuracy/playCount
  const mergedTaskRecords = { ...local.gameProgress.taskRecords };
  for (const [taskId, rec] of Object.entries(cloudGame.taskRecords ?? {})) {
    const existing = mergedTaskRecords[taskId];
    if (!existing) {
      mergedTaskRecords[taskId] = rec;
    } else {
      mergedTaskRecords[taskId] = {
        taskId,
        stars: Math.max(existing.stars, rec.stars),
        bestAccuracyPct: Math.max(existing.bestAccuracyPct, rec.bestAccuracyPct),
        playCount: Math.max(existing.playCount, rec.playCount),
      };
    }
  }

  // Merge cognitive areas keeping whichever has more attempts (or cloud on tie)
  const mergedAreas = { ...local.areaProgress };
  for (const meta of COGNITIVE_AREAS) {
    const l = local.areaProgress[meta.id];
    const c = cloudAreas[meta.id];
    if (c && (c.totalAttempts > l.totalAttempts || (c.totalAttempts === l.totalAttempts && cloudWins))) {
      mergedAreas[meta.id] = c;
    }
  }

  const mergedEpochDays = Array.from(
    new Set([...(local.streak.completedEpochDays ?? []), ...(cloudStreak.completedEpochDays ?? [])])
  ).sort((a, b) => a - b);

  const mergedDateKeys = Array.from(
    new Set([...(local.streak.completedDateKeys ?? []), ...(cloudStreak.completedDateKeys ?? [])])
  ).sort();

  const mergedDailyXp: Record<string, number> = { ...(local.streak.dailyXpHistory ?? {}) };
  for (const [k, v] of Object.entries(cloudStreak.dailyXpHistory ?? {})) {
    mergedDailyXp[k] = Math.max(mergedDailyXp[k] ?? 0, v);
  }

  const mergedDailyPuzzles = {
    ...(local.streak.dailyPuzzleHistory ?? {}),
    ...(cloudStreak.dailyPuzzleHistory ?? {}),
  };

  const mergedRestoredPages = Array.from(
    new Set([...(local.gameProgress.restoredPages ?? []), ...(cloudGame.restoredPages ?? [])])
  );

  // Preserve on-device customPhotoDataUrl if present
  const localPhoto = local.profile.avatarRecipe.customPhotoDataUrl;
  const preferredProfile = cloudWins
    ? { ...local.profile, ...cloudProfile }
    : { ...cloudProfile, ...local.profile };

  const mergedClaimedQuests: Record<string, string[]> = {
    ...(local.gameProgress.claimedDailyQuests ?? {}),
  };
  for (const [dateKey, ids] of Object.entries(cloudGame.claimedDailyQuests ?? {})) {
    mergedClaimedQuests[dateKey] = Array.from(
      new Set([...(mergedClaimedQuests[dateKey] ?? []), ...ids])
    );
  }

  const mergedChestDates = Array.from(
    new Set([
      ...(local.gameProgress.claimedDailyChestDates ?? []),
      ...(cloudGame.claimedDailyChestDates ?? []),
    ])
  ).sort();

  const mergedUnlockedBadges = Array.from(
    new Set([
      ...(local.gameProgress.unlockedBadgeIds ?? []),
      ...(cloudGame.unlockedBadgeIds ?? []),
    ])
  );

  const mergedCoopWeeks = Array.from(
    new Set([
      ...(local.gameProgress.claimedCoopWeeks ?? []),
      ...(cloudGame.claimedCoopWeeks ?? []),
    ])
  ).sort();

  return {
    ...local,
    themeMode:
      cloudWins && (cloudRaw.themeMode === 'LIGHT' || cloudRaw.themeMode === 'DARK')
        ? cloudRaw.themeMode
        : local.themeMode,
    profile: {
      ...preferredProfile,
      onboardingComplete: local.profile.onboardingComplete || Boolean(cloudProfile.onboardingComplete),
      challengeWins: Math.max(local.profile.challengeWins, cloudProfile.challengeWins ?? 0),
      challengePlayed: Math.max(local.profile.challengePlayed, cloudProfile.challengePlayed ?? 0),
      avatarRecipe: {
        ...preferredProfile.avatarRecipe,
        ...(localPhoto
          ? { customPhotoDataUrl: localPhoto, portraitMode: local.profile.avatarRecipe.portraitMode }
          : {}),
      },
    },
    streak: {
      ...local.streak,
      ...(cloudWins ? cloudStreak : {}),
      xp: Math.max(localXp, cloudXp),
      currentStreak: Math.max(local.streak.currentStreak, cloudStreak.currentStreak ?? 0),
      longestStreak: Math.max(local.streak.longestStreak, cloudStreak.longestStreak ?? 0),
      gamesPlayed: Math.max(local.streak.gamesPlayed, cloudStreak.gamesPlayed ?? 0),
      completedEpochDays: mergedEpochDays,
      completedDateKeys: mergedDateKeys,
      dailyXpHistory: mergedDailyXp,
      dailyPuzzleHistory: mergedDailyPuzzles,
    },
    gameProgress: {
      ...local.gameProgress,
      ...(cloudWins ? cloudGame : {}),
      sparks: Math.max(local.gameProgress.sparks, cloudGame.sparks ?? 0),
      streakFreezes: Math.max(local.gameProgress.streakFreezes, cloudGame.streakFreezes ?? 0),
      taskRecords: mergedTaskRecords,
      restoredPages: mergedRestoredPages,
      claimedDailyQuests: mergedClaimedQuests,
      claimedDailyChestDates: mergedChestDates,
      claimedCoopWeeks: mergedCoopWeeks,
      claimedReferralBonus: Boolean(
        local.gameProgress.claimedReferralBonus || cloudGame.claimedReferralBonus
      ),
      unlockedBadgeIds: mergedUnlockedBadges,
      bestComboEver: Math.max(local.gameProgress.bestComboEver ?? 0, cloudGame.bestComboEver ?? 0),
      totalPerfectRounds: Math.max(
        local.gameProgress.totalPerfectRounds ?? 0,
        cloudGame.totalPerfectRounds ?? 0
      ),
      bossesDefeated: Math.max(
        local.gameProgress.bossesDefeated ?? 0,
        cloudGame.bossesDefeated ?? 0
      ),
    },
    areaProgress: mergedAreas,
    reviewEntries: { ...local.reviewEntries, ...cloudReviews },
  };
}

export async function loadUserCloudProgress(uid: string): Promise<Record<string, unknown> | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as Record<string, unknown>) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveUserCloudProgress(
  user: User,
  state: PersistedAppState
): Promise<void> {
  if (!user.emailVerified) return;
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/account`;

  const userRef = doc(db, 'users', uid);
  const privateRef = doc(db, 'users', uid, 'private', 'account');

  const safeProfile = sanitizeProfileForCloud(state.profile);
  const safeReviews = trimReviewEntriesForCloud(state.reviewEntries);

  const payload = {
    userId: uid,
    nickname: sanitizeNickname(state.profile.nickname),
    country: sanitizeCountry(state.profile.country),
    language: state.profile.language,
    ageMode: state.profile.ageMode,
    themeMode: state.themeMode,
    dailyGoalMinutes: sanitizeGoalMinutes(state.profile.dailyGoalMinutes),
    xp: clampInt(state.streak.xp, 0, 10000000),
    currentStreak: clampInt(state.streak.currentStreak, 0, 50000),
    longestStreak: clampInt(state.streak.longestStreak, 0, 50000),
    sparks: clampInt(state.gameProgress.sparks, 0, 1000000),
    challengeWins: clampInt(state.profile.challengeWins, 0, 100000),
    challengePlayed: clampInt(state.profile.challengePlayed, 0, 100000),
    currentChapterId: (state.gameProgress.currentChapterId || 'ch_1').slice(0, 32),
    currentUnitIndex: clampInt(state.gameProgress.currentUnitIndex, 0, 20),
    inviteCode: (state.profile.inviteCode || 'KNOW-1000').slice(0, 24),
    schemaVersion: 1,
    profileData: safeProfile,
    streakData: state.streak,
    gameProgressData: state.gameProgress,
    areaProgressData: state.areaProgress,
    reviewEntriesData: safeReviews,
  };

  try {
    const existingSnap = await getDoc(userRef);
    if (!existingSnap.exists()) {
      await setDoc(userRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const { userId: _immutableUid, ...updateFields } = payload;
      await updateDoc(userRef, {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }

  // Upsert isolated owner-only PII account metadata
  try {
    const privSnap = await getDoc(privateRef);
    const email = (user.email ?? '').slice(0, 160);
    const displayName = (user.displayName ?? state.profile.nickname ?? 'Explorer').slice(0, 80);
    if (!privSnap.exists()) {
      await setDoc(privateRef, {
        userId: uid,
        email,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(privateRef, {
        email,
        displayName,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, privatePath);
  }
}

export async function syncLeagueStanding(
  user: User,
  state: PersistedAppState,
  weeklyXp: number,
  skillIndex: number,
  leagueTier: number
): Promise<void> {
  if (!user.emailVerified) return;
  const uid = user.uid;
  const path = `leagueEntries/${uid}`;
  const ref = doc(db, 'leagueEntries', uid);

  const isUnder13 = AGE_MODES[effectiveAgeMode(state.profile.ageMode)].isUnder13;
  if (isUnder13) {
    // Strictly never publish under-13 learners to public leagues; clean up if previously published
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await deleteDoc(ref);
      }
    } catch {
      // Ignore cleanup errors for child-safe accounts
    }
    return;
  }

  const weekKey = getIsoWeekKey();
  const baseFields = {
    nickname: sanitizeNickname(state.profile.nickname),
    country: sanitizeCountry(state.profile.country),
    weekKey,
    weeklyXp: clampInt(weeklyXp, 0, 500000),
    skillIndex: clampInt(skillIndex, 60, 160),
    leagueTier: clampInt(leagueTier, 1, 5),
    streakDays: clampInt(state.streak.currentStreak, 0, 50000),
  };

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        userId: uid,
        ...baseFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...baseFields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchWeeklyCohortLeague(weekKey: string = getIsoWeekKey()): Promise<CloudLeagueEntry[]> {
  const path = 'leagueEntries';
  try {
    const q = query(collection(db, 'leagueEntries'), orderBy('weeklyXp', 'desc'), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as CloudLeagueEntry)
      .filter((entry) => entry.weekKey === weekKey);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `DUEL-${suffix}`;
}

export async function createCloudDuelRoom(params: {
  user: User;
  hostName: string;
  worldId: string;
  questionCount: 5 | 8 | 10;
}): Promise<CloudChallengeRoom> {
  const roomCode = generateRoomCode();
  const path = `challenges/${roomCode}`;
  const seed = Math.max(1, Math.floor(Math.random() * 2000000000));
  const timeLimitSeconds = params.questionCount * 35;

  const docData = {
    hostUid: params.user.uid,
    hostName: sanitizeNickname(params.hostName),
    title: `Seeded Duel (${params.questionCount}Q)`,
    mode: 'MIXED' as const,
    worldId: (params.worldId || 'ch_1').slice(0, 32),
    questionCount: params.questionCount,
    timeLimitSeconds,
    seed,
    status: 'WAITING' as const,
    participantUids: [params.user.uid],
    hostFinished: false,
    hostScore: 0,
    hostCorrect: 0,
    hostElapsedMs: 0,
    guestFinished: false,
    guestScore: 0,
    guestCorrect: 0,
    guestElapsedMs: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'challenges', roomCode), docData);
    return {
      roomCode,
      ...docData,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchCloudDuelRoom(roomCode: string): Promise<CloudChallengeRoom | null> {
  const cleanCode = roomCode.trim().toUpperCase();
  if (!isValidDuelRoomCode(cleanCode)) return null;
  const path = `challenges/${cleanCode}`;
  try {
    const snap = await getDoc(doc(db, 'challenges', cleanCode));
    if (!snap.exists()) return null;
    return {
      roomCode: snap.id,
      ...(snap.data() as Omit<CloudChallengeRoom, 'roomCode'>),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function joinCloudDuelRoom(
  roomCode: string,
  user: User,
  guestName: string
): Promise<CloudChallengeRoom> {
  const cleanCode = roomCode.trim().toUpperCase();
  if (!isValidDuelRoomCode(cleanCode)) {
    throw new Error('Invalid duel room code. Use letters, numbers, or dashes (e.g. DUEL-4821).');
  }
  const path = `challenges/${cleanCode}`;
  const roomRef = doc(db, 'challenges', cleanCode);

  const current = await fetchCloudDuelRoom(cleanCode);
  if (!current) {
    throw new Error(`Duel room ${cleanCode} not found.`);
  }
  if (current.hostUid === user.uid || current.guestUid === user.uid) {
    return current;
  }
  if (current.status !== 'WAITING' || current.guestUid) {
    throw new Error(`Duel room ${cleanCode} already has two players.`);
  }

  try {
    await updateDoc(roomRef, {
      guestUid: user.uid,
      guestName: sanitizeNickname(guestName),
      participantUids: [current.hostUid, user.uid],
      status: 'ACTIVE',
      updatedAt: serverTimestamp(),
    });
    return {
      ...current,
      guestUid: user.uid,
      guestName: sanitizeNickname(guestName),
      participantUids: [current.hostUid, user.uid],
      status: 'ACTIVE',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function submitCloudDuelResult(params: {
  roomCode: string;
  uid: string;
  score: number;
  correctCount: number;
  elapsedMs: number;
}): Promise<CloudChallengeRoom | null> {
  const cleanCode = params.roomCode.trim().toUpperCase();
  if (!isValidDuelRoomCode(cleanCode)) return null;
  const path = `challenges/${cleanCode}`;
  const roomRef = doc(db, 'challenges', cleanCode);

  const current = await fetchCloudDuelRoom(cleanCode);
  if (!current || current.status === 'FINISHED') return current;

  const isHost = current.hostUid === params.uid;
  const isGuest = current.guestUid === params.uid;
  if (!isHost && !isGuest) return current;

  const safeScore = clampInt(params.score, 0, 50000);
  const safeCorrect = clampInt(params.correctCount, 0, current.questionCount);
  const safeElapsed = clampInt(params.elapsedMs, 0, 600000);

  if (isHost && current.hostFinished) return current;
  if (isGuest && current.guestFinished) return current;

  const computeWinner = (
    hostScore: number,
    hostElapsed: number,
    guestScore: number,
    guestElapsed: number
  ) => {
    if (hostScore > guestScore || (hostScore === guestScore && hostElapsed <= guestElapsed)) {
      return { winnerUid: current.hostUid, winnerName: current.hostName };
    }
    return {
      winnerUid: current.guestUid || current.hostUid,
      winnerName: current.guestName || 'Challenger',
    };
  };

  try {
    if (isHost) {
      const bothDone = current.guestFinished;
      const updatePayload: Record<string, unknown> = {
        hostScore: safeScore,
        hostCorrect: safeCorrect,
        hostElapsedMs: safeElapsed,
        hostFinished: true,
        updatedAt: serverTimestamp(),
      };
      if (bothDone) {
        const { winnerUid, winnerName } = computeWinner(
          safeScore,
          safeElapsed,
          current.guestScore,
          current.guestElapsedMs
        );
        updatePayload.status = 'FINISHED';
        updatePayload.winnerUid = winnerUid;
        updatePayload.winnerName = winnerName;
      }
      await updateDoc(roomRef, updatePayload);
    } else {
      const bothDone = current.hostFinished;
      const updatePayload: Record<string, unknown> = {
        guestScore: safeScore,
        guestCorrect: safeCorrect,
        guestElapsedMs: safeElapsed,
        guestFinished: true,
        updatedAt: serverTimestamp(),
      };
      if (bothDone) {
        const { winnerUid, winnerName } = computeWinner(
          current.hostScore,
          current.hostElapsedMs,
          safeScore,
          safeElapsed
        );
        updatePayload.status = 'FINISHED';
        updatePayload.winnerUid = winnerUid;
        updatePayload.winnerName = winnerName;
      }
      await updateDoc(roomRef, updatePayload);
    }
    return await fetchCloudDuelRoom(cleanCode);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribeToCloudDuelRoom(
  roomCode: string,
  onRoom: (room: CloudChallengeRoom | null) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const cleanCode = roomCode.trim().toUpperCase();
  if (!isValidDuelRoomCode(cleanCode)) {
    onError?.(new Error('Invalid duel room code format. Use letters, numbers, or dashes.'));
    return () => {};
  }
  const path = `challenges/${cleanCode}`;
  return onSnapshot(
    doc(db, 'challenges', cleanCode),
    (snap) => {
      if (!snap.exists()) {
        onRoom(null);
      } else {
        onRoom({
          roomCode: snap.id,
          ...(snap.data() as Omit<CloudChallengeRoom, 'roomCode'>),
        });
      }
    },
    (err) => {
      if (onError) {
        onError(err);
      } else {
        handleFirestoreError(err, OperationType.GET, path);
      }
    }
  );
}

export async function fetchMyRecentDuels(uid: string): Promise<CloudChallengeRoom[]> {
  const path = 'challenges';
  try {
    const q = query(
      collection(db, 'challenges'),
      where('participantUids', 'array-contains', uid),
      limit(10)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      roomCode: d.id,
      ...(d.data() as Omit<CloudChallengeRoom, 'roomCode'>),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}
