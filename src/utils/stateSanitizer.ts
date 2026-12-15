import { PersistedAppState } from '../cloud/knowiqCloud';
import {
  AGE_MODES,
  AgeModeId,
  AppLanguage,
  AreaProgress,
  AvatarRecipe,
  COGNITIVE_AREAS,
  CognitiveAreaId,
  GenderOption,
  ReviewEntry,
  TaskRecord,
  TextComfortScale,
  ageToAgeMode,
} from '../types/knowiq';
import { VIDEO_LANGUAGES } from '../data/localesAndCountries';
import { CHAPTERS } from '../engine/worldCatalog';

export const MAX_BACKUP_JSON_BYTES = 2 * 1024 * 1024;
const SAFE_AVATAR_DATA_URL_RE =
  /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const MAX_AVATAR_DATA_URL_LEN = 512 * 1024;
const DUEL_ROOM_CODE_RE = /^[A-Z0-9_-]{3,24}$/;
const INVITE_CODE_RE = /^[A-Z0-9_-]{4,24}$/;
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,120}\.[^\s@]{2,24}$/;
const VALID_LANGUAGES = new Set<string>(VIDEO_LANGUAGES.map((l) => l.code));
const VALID_GENDERS = new Set<GenderOption>(['Female', 'Male', 'Other']);
const VALID_AGE_MODES = new Set<string>(Object.keys(AGE_MODES));
const VALID_TEXT_SCALES = new Set<TextComfortScale>(['compact', 'standard', 'comfortable']);
const VALID_CHAPTER_IDS = new Set<string>(CHAPTERS.map((c) => c.spec.id));
const VALID_DAILY_GOALS = new Set<number>([2, 5, 10, 15, 25]);
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function isSafeAvatarDataUrl(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= MAX_AVATAR_DATA_URL_LEN &&
    SAFE_AVATAR_DATA_URL_RE.test(value)
  );
}

export function isValidDuelRoomCode(code: string): boolean {
  return DUEL_ROOM_CODE_RE.test(code.trim().toUpperCase());
}

export function isValidInviteCode(code: string): boolean {
  return INVITE_CODE_RE.test(code.trim().toUpperCase());
}

export function sanitizeOptionalEmail(value: unknown): string {
  if (typeof value !== 'string') return '';
  const cleaned = value.trim().toLowerCase().slice(0, 160);
  return EMAIL_RE.test(cleaned) ? cleaned : '';
}

const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const CODE_DIGITS = '23456789';

/**
 * Generates a short, easy-to-share 6-character alphanumeric referral code
 * combining uppercase letters and numbers (e.g. AB47CD), omitting visually
 * ambiguous characters (0/O/1/I).
 */
export function generateShortInviteCode(): string {
  const pick = (pool: string) => pool[Math.floor(Math.random() * pool.length)];
  return `${pick(CODE_LETTERS)}${pick(CODE_LETTERS)}${pick(CODE_DIGITS)}${pick(CODE_DIGITS)}${pick(CODE_LETTERS)}${pick(CODE_LETTERS)}`;
}

export function stripPrototypePollution(value: unknown, depth = 0): unknown {
  if (depth > 12 || value === null || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 2000).map((item) => stripPrototypePollution(item, depth + 1));
  }
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (UNSAFE_KEYS.has(k)) continue;
    clean[k] = stripPrototypePollution(v, depth + 1);
  }
  return clean;
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  return Math.round(clampNumber(value, min, max, fallback));
}

function asNullableMs(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return null;
  return Math.floor(value);
}

function asCleanString(value: unknown, maxLen: number, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : fallback;
}

function sanitizeStringArray(value: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, maxLen);
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
    if (out.length >= maxItems) break;
  }
  return out;
}

function sanitizeNumberArray(value: unknown, maxItems: number, min: number, max: number): number[] {
  if (!Array.isArray(value)) return [];
  const out: number[] = [];
  for (const item of value) {
    if (typeof item !== 'number' || !Number.isFinite(item)) continue;
    out.push(Math.max(min, Math.min(max, Math.round(item))));
    if (out.length >= maxItems) break;
  }
  return out;
}

export function sanitizePersistedState(
  rawCandidate: unknown,
  base: PersistedAppState
): PersistedAppState {
  const safe = stripPrototypePollution(rawCandidate);
  if (!safe || typeof safe !== 'object' || Array.isArray(safe)) {
    return base;
  }
  const cand = safe as Partial<PersistedAppState>;
  const rawProfile =
    cand.profile && typeof cand.profile === 'object' ? cand.profile : ({} as Partial<PersistedAppState['profile']>);
  const rawAvatar: Partial<AvatarRecipe> =
    rawProfile.avatarRecipe && typeof rawProfile.avatarRecipe === 'object'
      ? (rawProfile.avatarRecipe as Partial<AvatarRecipe>)
      : {};
  const rawStreak =
    cand.streak && typeof cand.streak === 'object' ? cand.streak : ({} as Partial<PersistedAppState['streak']>);
  const rawGame =
    cand.gameProgress && typeof cand.gameProgress === 'object'
      ? cand.gameProgress
      : ({} as Partial<PersistedAppState['gameProgress']>);
  const rawResources =
    cand.resources && typeof cand.resources === 'object'
      ? cand.resources
      : ({} as Partial<PersistedAppState['resources']>);
  const rawInvites =
    cand.inviteRewards && typeof cand.inviteRewards === 'object'
      ? cand.inviteRewards
      : ({} as Partial<PersistedAppState['inviteRewards']>);

  const age = clampInt(rawProfile.age, 3, 99, base.profile.age);
  const rawAgeMode: AgeModeId =
    typeof rawProfile.ageMode === 'string' && VALID_AGE_MODES.has(rawProfile.ageMode)
      ? (rawProfile.ageMode as AgeModeId)
      : ageToAgeMode(age);
  const ageMode: AgeModeId = rawAgeMode === 'unknown' ? 'adult' : rawAgeMode;
  const email = sanitizeOptionalEmail(rawProfile.email);
  const language: AppLanguage =
    typeof rawProfile.language === 'string' && VALID_LANGUAGES.has(rawProfile.language)
      ? (rawProfile.language as AppLanguage)
      : base.profile.language;
  const gender: GenderOption =
    typeof rawProfile.gender === 'string' && VALID_GENDERS.has(rawProfile.gender as GenderOption)
      ? (rawProfile.gender as GenderOption)
      : base.profile.gender;
  const textScale: TextComfortScale =
    typeof rawProfile.textScale === 'string' &&
    VALID_TEXT_SCALES.has(rawProfile.textScale as TextComfortScale)
      ? (rawProfile.textScale as TextComfortScale)
      : base.profile.textScale ?? 'standard';
  const dailyGoalMinutes =
    typeof rawProfile.dailyGoalMinutes === 'number' && VALID_DAILY_GOALS.has(rawProfile.dailyGoalMinutes)
      ? rawProfile.dailyGoalMinutes
      : base.profile.dailyGoalMinutes;

  const safePhotoUrl = isSafeAvatarDataUrl(rawAvatar.customPhotoDataUrl)
    ? rawAvatar.customPhotoDataUrl
    : undefined;
  const rawPortraitMode = rawAvatar.portraitMode;
  const portraitMode =
    rawPortraitMode === 'custom_photo' && safePhotoUrl
      ? 'custom_photo'
      : rawPortraitMode === 'vector'
        ? 'vector'
        : '3d_preset';

  const rawInviteCode =
    typeof rawProfile.inviteCode === 'string' ? rawProfile.inviteCode.trim().toUpperCase() : '';
  const inviteCode = INVITE_CODE_RE.test(rawInviteCode) ? rawInviteCode : base.profile.inviteCode;

  const rawReferred =
    typeof rawProfile.referredByCode === 'string'
      ? rawProfile.referredByCode.trim().toUpperCase()
      : '';
  const referredByCode = INVITE_CODE_RE.test(rawReferred) ? rawReferred : '';

  const dailyXpHistory: Record<string, number> = {};
  if (rawStreak.dailyXpHistory && typeof rawStreak.dailyXpHistory === 'object') {
    for (const [k, v] of Object.entries(rawStreak.dailyXpHistory).slice(0, 400)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === 'number' && Number.isFinite(v)) {
        dailyXpHistory[k] = clampInt(v, 0, 100000, 0);
      }
    }
  }

  const dailyActivityHistory: NonNullable<PersistedAppState['streak']['dailyActivityHistory']> = {};
  if (rawStreak.dailyActivityHistory && typeof rawStreak.dailyActivityHistory === 'object') {
    for (const [k, v] of Object.entries(rawStreak.dailyActivityHistory).slice(0, 400)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && v && typeof v === 'object') {
        const rec = v as unknown as Record<string, unknown>;
        dailyActivityHistory[k] = {
          xp: clampInt(rec.xp, 0, 100000, 0),
          tasks: clampInt(rec.tasks, 0, 1000, 0),
          accuracySum: clampInt(rec.accuracySum, 0, 100000, 0),
          accuracyCount: clampInt(rec.accuracyCount, 0, 1000, 0),
        };
      }
    }
  }

  const dailyPuzzleHistory: NonNullable<PersistedAppState['streak']['dailyPuzzleHistory']> = {};
  if (rawStreak.dailyPuzzleHistory && typeof rawStreak.dailyPuzzleHistory === 'object') {
    for (const [k, v] of Object.entries(rawStreak.dailyPuzzleHistory).slice(0, 400)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && v && typeof v === 'object') {
        const rec = v as unknown as Record<string, unknown>;
        const results = Array.isArray(rec.results)
          ? rec.results
              .slice(0, 10)
              .map((r) => (r === 'clean' || r === 'hinted' || r === 'missed' ? r : 'missed'))
          : [];
        dailyPuzzleHistory[k] = {
          dateKey: k,
          puzzleNumber: clampInt(rec.puzzleNumber, 1, 100000, 1),
          results,
          correctCount: clampInt(rec.correctCount, 0, 10, 0),
          elapsedMs: clampInt(rec.elapsedMs, 0, 3600000, 0),
        };
      }
    }
  }

  const taskRecords: Record<string, TaskRecord> = {};
  if (rawGame.taskRecords && typeof rawGame.taskRecords === 'object') {
    for (const [taskId, val] of Object.entries(rawGame.taskRecords).slice(0, 2000)) {
      if (!val || typeof val !== 'object') continue;
      const rec = val as unknown as Record<string, unknown>;
      taskRecords[taskId.slice(0, 64)] = {
        taskId: taskId.slice(0, 64),
        stars: clampInt(rec.stars, 0, 3, 0),
        bestAccuracyPct: clampInt(rec.bestAccuracyPct, 0, 100, 0),
        playCount: clampInt(rec.playCount, 0, 100000, 0),
      };
    }
  }

  const claimedDailyQuests: Record<string, string[]> = {};
  if (rawGame.claimedDailyQuests && typeof rawGame.claimedDailyQuests === 'object') {
    for (const [k, v] of Object.entries(rawGame.claimedDailyQuests).slice(0, 120)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k)) {
        claimedDailyQuests[k] = sanitizeStringArray(v, 10, 40);
      }
    }
  }

  const currentChapterId =
    typeof rawGame.currentChapterId === 'string' && VALID_CHAPTER_IDS.has(rawGame.currentChapterId)
      ? rawGame.currentChapterId
      : base.gameProgress.currentChapterId;
  const matchedChapter = CHAPTERS.find((c) => c.spec.id === currentChapterId) ?? CHAPTERS[0];
  const currentUnitIndex = clampInt(
    rawGame.currentUnitIndex,
    0,
    Math.max(0, matchedChapter.units.length - 1),
    0
  );

  const areaProgress = { ...base.areaProgress };
  if (cand.areaProgress && typeof cand.areaProgress === 'object') {
    const rawAreas = cand.areaProgress as Partial<Record<CognitiveAreaId, AreaProgress>>;
    for (const meta of COGNITIVE_AREAS) {
      const a = rawAreas[meta.id];
      if (!a || typeof a !== 'object') continue;
      const rating = clampNumber(a.rating, 400, 1800, 840);
      const historyRatings = sanitizeNumberArray(a.historyRatings, 60, 400, 1800);
      const recentResults = Array.isArray(a.recentResults)
        ? a.recentResults.slice(-20).map((r) => Boolean(r))
        : [];
      areaProgress[meta.id] = {
        area: meta.id,
        rating,
        totalAttempts: clampInt(a.totalAttempts, 0, 100000, 0),
        recentResults,
        historyRatings: historyRatings.length > 0 ? historyRatings : [rating],
        starterLevel: clampInt(a.starterLevel, 1, 10, 1),
      };
    }
  }

  const reviewEntries: Record<string, ReviewEntry> = {};
  const validAreaSet = new Set<string>(COGNITIVE_AREAS.map((a) => a.id));
  if (cand.reviewEntries && typeof cand.reviewEntries === 'object') {
    for (const [key, val] of Object.entries(cand.reviewEntries).slice(0, 300)) {
      if (!val || typeof val !== 'object') continue;
      const rec = val as unknown as Record<string, unknown>;
      const area =
        typeof rec.area === 'string' && validAreaSet.has(rec.area)
          ? (rec.area as CognitiveAreaId)
          : 'fluid';
      const safeKey = key.slice(0, 64);
      reviewEntries[safeKey] = {
        variantGroup: asCleanString(rec.variantGroup, 64, safeKey),
        area,
        lastReviewEpochDay: clampInt(rec.lastReviewEpochDay, 0, 100000, 0),
        nextReviewEpochDay: clampInt(rec.nextReviewEpochDay, 0, 100000, 0),
        intervalDays: clampInt(rec.intervalDays, 1, 365, 1),
        consecutiveSuccesses: clampInt(rec.consecutiveSuccesses, 0, 1000, 0),
        missesLast14Days: clampInt(rec.missesLast14Days, 0, 1000, 0),
        needsWorkedExample: Boolean(rec.needsWorkedExample),
        lastAttemptDates: sanitizeNumberArray(rec.lastAttemptDates, 30, 0, 100000),
      };
    }
  }

  return {
    themeMode: cand.themeMode === 'DARK' ? 'DARK' : 'LIGHT',
    profile: {
      ...base.profile,
      nickname: asCleanString(rawProfile.nickname, 32, base.profile.nickname),
      gender,
      age,
      country: asCleanString(rawProfile.country, 48, base.profile.country),
      email,
      ageMode,
      language,
      avatarRecipe: {
        ...base.profile.avatarRecipe,
        baseId: asCleanString(rawAvatar.baseId, 24, base.profile.avatarRecipe.baseId),
        skinToneId: asCleanString(rawAvatar.skinToneId, 24, base.profile.avatarRecipe.skinToneId),
        faceShape: asCleanString(rawAvatar.faceShape, 24, base.profile.avatarRecipe.faceShape),
        eyeShape: asCleanString(rawAvatar.eyeShape, 24, base.profile.avatarRecipe.eyeShape),
        eyeColorId: asCleanString(rawAvatar.eyeColorId, 24, base.profile.avatarRecipe.eyeColorId),
        hairStyle: asCleanString(rawAvatar.hairStyle, 24, base.profile.avatarRecipe.hairStyle),
        hairColorId: asCleanString(rawAvatar.hairColorId, 24, base.profile.avatarRecipe.hairColorId),
        outfitTop: asCleanString(rawAvatar.outfitTop, 24, base.profile.avatarRecipe.outfitTop),
        outfitColorId: asCleanString(
          rawAvatar.outfitColorId,
          24,
          base.profile.avatarRecipe.outfitColorId
        ),
        accessory: asCleanString(rawAvatar.accessory, 24, base.profile.avatarRecipe.accessory),
        petType: asCleanString(rawAvatar.petType, 24, base.profile.avatarRecipe.petType),
        petColorId: asCleanString(rawAvatar.petColorId, 24, base.profile.avatarRecipe.petColorId),
        backgroundId: asCleanString(
          rawAvatar.backgroundId,
          32,
          base.profile.avatarRecipe.backgroundId
        ),
        frameId: asCleanString(rawAvatar.frameId, 32, base.profile.avatarRecipe.frameId),
        portraitMode,
        portraitPresetId: asCleanString(
          rawAvatar.portraitPresetId,
          40,
          base.profile.avatarRecipe.portraitPresetId ?? 'male_scholar'
        ),
        customPhotoDataUrl: safePhotoUrl,
      },
      dailyGoalMinutes,
      streakRemindersEnabled:
        typeof rawProfile.streakRemindersEnabled === 'boolean'
          ? rawProfile.streakRemindersEnabled
          : base.profile.streakRemindersEnabled,
      onboardingComplete: Boolean(rawProfile.onboardingComplete),
      starterCheckComplete: Boolean(rawProfile.starterCheckComplete),
      inviteCode,
      referredByCode,
      challengeWins: clampInt(rawProfile.challengeWins, 0, 100000, 0),
      challengePlayed: clampInt(rawProfile.challengePlayed, 0, 100000, 0),
      soundEnabled:
        typeof rawProfile.soundEnabled === 'boolean' ? rawProfile.soundEnabled : true,
      textScale,
      reducedMotion: Boolean(rawProfile.reducedMotion),
      highContrast: Boolean(rawProfile.highContrast),
    },
    streak: {
      currentStreak: clampInt(rawStreak.currentStreak, 0, 50000, 0),
      longestStreak: clampInt(rawStreak.longestStreak, 0, 50000, 0),
      completedEpochDays: sanitizeNumberArray(rawStreak.completedEpochDays, 500, 0, 100000),
      completedDateKeys: sanitizeStringArray(rawStreak.completedDateKeys, 500, 12),
      lastActiveDateKey:
        typeof rawStreak.lastActiveDateKey === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(rawStreak.lastActiveDateKey)
          ? rawStreak.lastActiveDateKey
          : base.streak.lastActiveDateKey,
      xp: clampInt(rawStreak.xp, 0, 10000000, 0),
      dailyXpHistory,
      dailyActivityHistory,
      dailySpecialCompletedDate:
        typeof rawStreak.dailySpecialCompletedDate === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(rawStreak.dailySpecialCompletedDate)
          ? rawStreak.dailySpecialCompletedDate
          : undefined,
      dailyPuzzleHistory,
      gamesPlayed: clampInt(rawStreak.gamesPlayed, 0, 100000, 0),
      todayTasksCompleted: clampInt(rawStreak.todayTasksCompleted, 0, 1000, 0),
      todayAccuracySum: clampInt(rawStreak.todayAccuracySum, 0, 100000, 0),
      todayAccuracyCount: clampInt(rawStreak.todayAccuracyCount, 0, 1000, 0),
      widgetPinned: Boolean(rawStreak.widgetPinned),
    },
    gameProgress: {
      currentChapterId,
      currentUnitIndex,
      sparks: clampInt(rawGame.sparks, 0, 1000000, base.gameProgress.sparks),
      streakFreezes: clampInt(rawGame.streakFreezes, 0, 5, 0),
      doubleXpUntilMs: asNullableMs(rawGame.doubleXpUntilMs),
      taskRecords,
      restoredPages: sanitizeStringArray(rawGame.restoredPages, 50, 40),
      claimedDailyQuests,
      claimedDailyChestDates: sanitizeStringArray(rawGame.claimedDailyChestDates, 400, 12),
      claimedCoopWeeks: sanitizeStringArray(rawGame.claimedCoopWeeks, 200, 12),
      claimedReferralBonus: Boolean(rawGame.claimedReferralBonus),
      unlockedBadgeIds: sanitizeStringArray(rawGame.unlockedBadgeIds, 64, 48),
      bestComboEver: clampInt(rawGame.bestComboEver, 0, 1000, 0),
      totalPerfectRounds: clampInt(rawGame.totalPerfectRounds, 0, 100000, 0),
      bossesDefeated: clampInt(rawGame.bossesDefeated, 0, 100000, 0),
    },
    resources: {
      hintsRemaining: clampInt(rawResources.hintsRemaining, 0, 3, 3),
      hintRefillAtMs: asNullableMs(rawResources.hintRefillAtMs),
      heartsRemaining: clampInt(rawResources.heartsRemaining, 0, 5, 5),
      heartRefillAtMs: asNullableMs(rawResources.heartRefillAtMs),
    },
    inviteRewards: {
      invitedFriendsTimestamps: sanitizeNumberArray(
        rawInvites.invitedFriendsTimestamps,
        200,
        0,
        Number.MAX_SAFE_INTEGER
      ),
      unlimitedHintsUntilMs: asNullableMs(rawInvites.unlimitedHintsUntilMs),
      unlimitedHeartsUntilMs: asNullableMs(rawInvites.unlimitedHeartsUntilMs),
    },
    areaProgress,
    reviewEntries,
  };
}
