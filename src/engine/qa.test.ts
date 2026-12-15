import { describe, expect, it } from 'vitest';
import {
  AGE_MODES,
  AppLanguage,
  AreaProgress,
  COGNITIVE_AREAS,
  CognitiveAreaId,
  DEFAULT_ADULT_AGE,
  effectiveAgeMode,
  resolveDefaultAgeProfile,
} from '../types/knowiq';
import { CHAPTERS } from './worldCatalog';
import { generateForArea } from './generators';
import { buildSessionQuestions } from './seedBank';
import { resolveTaskIcon } from '../components/TaskNodeVisual';
import { AVATAR_3D_PRESETS } from '../components/AvatarRenderer';
import {
  generateShortInviteCode,
  isSafeAvatarDataUrl,
  isValidDuelRoomCode,
  isValidInviteCode,
  sanitizeOptionalEmail,
  sanitizePersistedState,
  stripPrototypePollution,
} from '../utils/stateSanitizer';
import { parseAppPathname } from '../hooks/useAppRouter';
import { buildMindCoachInsight } from './gamification';
import { mergeLocalAndCloudState, PersistedAppState } from '../cloud/knowiqCloud';
import { isChapterCompleted, isUnitCompleted } from './progression';
import { getAdConfig, GOOGLE_TEST_ADMOB_IDS } from '../ads/adConfig';
import {
  areAdsAllowed,
  canShowAppOpenAd,
  canShowPostSessionInterstitial,
  canWatchRewardedAd,
  createEmptyAdLedger,
  getRemainingRewardedAdsToday,
} from '../ads/adManager';

function makeBaseState(): PersistedAppState {
  const areaProgress = {} as Record<CognitiveAreaId, AreaProgress>;
  for (const area of COGNITIVE_AREAS) {
    areaProgress[area.id] = {
      area: area.id,
      rating: 840,
      totalAttempts: 0,
      recentResults: [],
      historyRatings: [840],
      starterLevel: 1,
    };
  }
  return {
    profile: {
      nickname: 'Explorer',
      gender: 'Male',
      age: 24,
      country: 'India',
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
      onboardingComplete: true,
      starterCheckComplete: true,
      inviteCode: 'KNOW-1234',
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
      lastActiveDateKey: '2026-06-15',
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
      claimedDailyQuests: {},
      claimedDailyChestDates: [],
      claimedCoopWeeks: [],
      unlockedBadgeIds: [],
      bestComboEver: 0,
      totalPerfectRounds: 0,
      bossesDefeated: 0,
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
    areaProgress,
    reviewEntries: {},
  };
}

describe('QA Stress Tests — All 13 Cognitive Areas, 12 Worlds & Multi-Language Generation', () => {
  const sampleLanguages: AppLanguage[] = ['en', 'hi', 'gu', 'es', 'ar'];

  it('generates valid puzzles across all 13 cognitive areas x 5 difficulties x 5 languages without NaN or broken bounds', () => {
    for (const area of COGNITIVE_AREAS) {
      for (let difficulty = 1; difficulty <= 5; difficulty++) {
        for (const lang of sampleLanguages) {
          for (let offset = 0; offset < 3; offset++) {
            const seed = 1000 + difficulty * 97 + offset * 31;
            const q = generateForArea(area.id, seed, difficulty, lang);
            if (!q) continue; // Some areas use curated seed bank rather than procedural generator
            expect(q.stem.trim().length).toBeGreaterThan(0);
            expect(q.stem).not.toContain('NaN');
            expect(q.stem).not.toContain('undefined');
            expect(q.hints.length).toBeGreaterThan(0);
            expect(q.explanationSteps.length).toBeGreaterThan(0);
            expect(Number.isFinite(q.itemRating)).toBe(true);

            if (q.options.length > 0 && q.correctIndex >= 0) {
              expect(q.options.length).toBeGreaterThanOrEqual(4);
              expect(q.correctIndex).toBeLessThan(q.options.length);
              for (const opt of q.options) {
                expect(opt).not.toContain('NaN');
                expect(opt).not.toContain('undefined');
              }
            }
          }
        }
      }
    }
  });

  it('builds complete playable sessions for every chapter and task across all 12 worlds', () => {
    const base = makeBaseState();
    for (const chapter of CHAPTERS) {
      expect(chapter.units.length).toBeGreaterThanOrEqual(2);
      expect(resolveTaskIcon(chapter.guardianTask)).toBeTruthy();

      for (const unit of chapter.units) {
        expect(unit.tasks.length).toBeGreaterThanOrEqual(4);
        for (const task of unit.tasks) {
          expect(task.id.length).toBeGreaterThan(0);
          expect(task.skin.trim().length).toBeGreaterThan(0);
          expect(resolveTaskIcon(task)).toBeTruthy();
        }
      }

      const firstTask = chapter.units[0].tasks[0];
      const session = buildSessionQuestions({
        count: firstTask.questionCount13Plus,
        seed: 4242 + chapter.spec.number,
        ageMode: 'adult',
        language: 'en',
        focusArea: firstTask.focusArea,
        areaProgress: base.areaProgress,
      });
      expect(session.questions.length).toBe(firstTask.questionCount13Plus);
      expect(session.beatLabels.length).toBe(firstTask.questionCount13Plus);
      for (const q of session.questions) {
        expect(q.id.length).toBeGreaterThan(0);
        expect(q.stem.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('evaluates unit and chapter completion progression accurately', () => {
    const ch = CHAPTERS[0];
    const records: PersistedAppState['gameProgress']['taskRecords'] = {};
    expect(isUnitCompleted(ch.units[0], records)).toBe(false);
    expect(isChapterCompleted(ch, records)).toBe(false);

    for (const t of ch.units[0].tasks) {
      records[t.id] = { taskId: t.id, stars: 3, bestAccuracyPct: 100, playCount: 1 };
    }
    expect(isUnitCompleted(ch.units[0], records)).toBe(true);
    expect(isChapterCompleted(ch, records)).toBe(false);

    for (const u of ch.units) {
      for (const t of u.tasks) {
        records[t.id] = { taskId: t.id, stars: 2, bestAccuracyPct: 80, playCount: 1 };
      }
    }
    records[ch.guardianTask.id] = {
      taskId: ch.guardianTask.id,
      stars: 3,
      bestAccuracyPct: 100,
      playCount: 1,
    };
    expect(isChapterCompleted(ch, records)).toBe(true);
  });
});

describe('Security PoC Verification — State Sanitizer, Avatar URL Guard & Duel Room Validation', () => {
  it('blocks SVG data URLs, javascript URIs, remote URLs, and oversized payloads in avatar photos', () => {
    const validPng =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    expect(isSafeAvatarDataUrl(validPng)).toBe(true);
    expect(isSafeAvatarDataUrl('data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+')).toBe(false);
    expect(isSafeAvatarDataUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeAvatarDataUrl('https://evil.example/tracker.png')).toBe(false);
    expect(isSafeAvatarDataUrl(`data:image/jpeg;base64,${'A'.repeat(600_000)}`)).toBe(false);
  });

  it('rejects path traversal and malformed characters in duel room codes', () => {
    expect(isValidDuelRoomCode('DUEL-4821')).toBe(true);
    expect(isValidDuelRoomCode('duel_ab12')).toBe(true);
    expect(isValidDuelRoomCode('../users/victim')).toBe(false);
    expect(isValidDuelRoomCode('DUEL/1234')).toBe(false);
    expect(isValidDuelRoomCode('AB')).toBe(false);
    expect(isValidDuelRoomCode('DUEL @@@')).toBe(false);
  });

  it('strips prototype pollution keys and clamps corrupted backup JSON payloads', () => {
    const hostileJson =
      '{"__proto__":{"polluted":true},"constructor":{"prototype":{"hacked":true}},"profile":{"nickname":"  <script>x</script>  ","age":999,"language":"invalid_lang","avatarRecipe":{"portraitMode":"custom_photo","customPhotoDataUrl":"data:image/svg+xml;base64,PHN2Zz48L3N2Zz4="}},"streak":{"xp":-500,"currentStreak":9999999},"gameProgress":{"sparks":999999999,"currentChapterId":"nonexistent_ch"},"resources":{"heartsRemaining":99,"hintsRemaining":-4}}';
    const parsed: unknown = JSON.parse(hostileJson);
    const cleaned = stripPrototypePollution(parsed) as Record<string, unknown>;
    expect(Object.prototype.hasOwnProperty.call(cleaned, '__proto__')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(cleaned, 'constructor')).toBe(false);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(({} as Record<string, unknown>).hacked).toBeUndefined();

    const base = makeBaseState();
    const sanitized = sanitizePersistedState(parsed, base);
    expect(sanitized.profile.age).toBe(99);
    expect(sanitized.profile.language).toBe('en');
    expect(sanitized.profile.avatarRecipe.customPhotoDataUrl).toBeUndefined();
    expect(sanitized.profile.avatarRecipe.portraitMode).toBe('3d_preset');
    expect(sanitized.streak.xp).toBe(0);
    expect(sanitized.streak.currentStreak).toBe(50000);
    expect(sanitized.gameProgress.sparks).toBe(1000000);
    expect(sanitized.gameProgress.currentChapterId).toBe(CHAPTERS[0].spec.id);
    expect(sanitized.resources.heartsRemaining).toBe(5);
    expect(sanitized.resources.hintsRemaining).toBe(0);
  });

  it('merges local and cloud progress monotonically without losing XP, badges, chests, or custom photo', () => {
    const local = makeBaseState();
    local.streak.xp = 420;
    local.gameProgress.sparks = 85;
    local.gameProgress.unlockedBadgeIds = ['first_spark', 'combo_ignition'];
    local.gameProgress.claimedDailyChestDates = ['2026-06-15'];
    local.gameProgress.claimedCoopWeeks = ['2026-W25'];
    local.profile.avatarRecipe.portraitMode = 'custom_photo';
    local.profile.avatarRecipe.customPhotoDataUrl =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

    const remote = makeBaseState();
    remote.streak.xp = 310;
    remote.gameProgress.sparks = 110;
    remote.gameProgress.unlockedBadgeIds = ['first_spark', 'boss_slayer'];
    remote.gameProgress.claimedDailyChestDates = ['2026-06-14'];
    remote.gameProgress.claimedCoopWeeks = ['2026-W24'];

    const merged = mergeLocalAndCloudState(local, {
      themeMode: remote.themeMode,
      profileData: remote.profile,
      streakData: remote.streak,
      gameProgressData: remote.gameProgress,
      areaProgressData: remote.areaProgress,
      reviewEntriesData: remote.reviewEntries,
    });
    expect(merged.streak.xp).toBe(420);
    expect(merged.gameProgress.sparks).toBe(110);
    expect(merged.gameProgress.unlockedBadgeIds).toEqual(
      expect.arrayContaining(['first_spark', 'combo_ignition', 'boss_slayer'])
    );
    expect(merged.gameProgress.claimedDailyChestDates).toEqual(
      expect.arrayContaining(['2026-06-14', '2026-06-15'])
    );
    expect(merged.gameProgress.claimedCoopWeeks).toEqual(
      expect.arrayContaining(['2026-W24', '2026-W25'])
    );
    expect(merged.profile.avatarRecipe.customPhotoDataUrl).toBe(
      local.profile.avatarRecipe.customPhotoDataUrl
    );
  });

  it('generates and parses short alphanumeric referral codes and keeps Mind Coach concise', () => {
    for (let i = 0; i < 20; i++) {
      const code = generateShortInviteCode();
      expect(code).toMatch(/^[A-Z]{2}[2-9]{2}[A-Z]{2}$/);
      expect(isValidInviteCode(code)).toBe(true);
      expect(parseAppPathname(`/invite/${code}`).inviteCode).toBe(code);
      expect(parseAppPathname('/', `?ref=${code.toLowerCase()}`).inviteCode).toBe(code);
    }

    expect(isValidInviteCode('AB47CD')).toBe(true);
    expect(isValidInviteCode('KNOW-1234')).toBe(true);
    expect(isValidInviteCode('bad code!')).toBe(false);

    const base = makeBaseState();
    const reviewCoach = buildMindCoachInsight(base.areaProgress, base.streak, 5);
    expect(reviewCoach.mode).toBe('mistake_review');
    expect(reviewCoach.headline.length).toBeLessThan(80);

    base.streak.gamesPlayed = 2;
    const expandCoach = buildMindCoachInsight(base.areaProgress, base.streak, 0);
    expect(expandCoach.mode).toBe('drill');
    expect(expandCoach.headline.length).toBeLessThan(80);
  });
});

describe('Play Store Advertising Policy — COPPA Gate, Frequency Caps & Rewarded Quotas', () => {
  it('defaults to official Google AdMob test unit IDs across all 5 Play Store formats', () => {
    const cfg = getAdConfig();
    expect(cfg.enabled).toBe(true);
    expect(cfg.isTestMode).toBe(true);
    expect(cfg.admobRewardedUnitId).toBe(GOOGLE_TEST_ADMOB_IDS.rewarded);
    expect(cfg.admobInterstitialUnitId).toBe(GOOGLE_TEST_ADMOB_IDS.interstitial);
    expect(cfg.admobNativeUnitId).toBe(GOOGLE_TEST_ADMOB_IDS.nativeAdvanced);
    expect(cfg.admobAppOpenUnitId).toBe(GOOGLE_TEST_ADMOB_IDS.appOpen);
    expect(cfg.admobBannerUnitId).toBe(GOOGLE_TEST_ADMOB_IDS.adaptiveBanner);
  });

  it('defaults users without email or explicit child age to 18+ Adult while keeping explicit Under-13 safe', () => {
    expect(AGE_MODES.unknown.isAdult).toBe(true);
    expect(AGE_MODES.unknown.isUnder13).toBe(false);
    expect(effectiveAgeMode('unknown')).toBe('adult');

    const guestDefault = resolveDefaultAgeProfile();
    expect(guestDefault.age).toBe(DEFAULT_ADULT_AGE);
    expect(guestDefault.ageMode).toBe('adult');
    expect(guestDefault.hasEmail).toBe(false);

    const emailDefault = resolveDefaultAgeProfile('player@example.com');
    expect(emailDefault.age).toBe(18);
    expect(emailDefault.ageMode).toBe('adult');
    expect(emailDefault.hasEmail).toBe(true);

    const explicitChild = resolveDefaultAgeProfile('', 10);
    expect(explicitChild.age).toBe(10);
    expect(explicitChild.ageMode).toBe('explorer');

    expect(sanitizeOptionalEmail('  USER@Example.COM ')).toBe('user@example.com');
    expect(sanitizeOptionalEmail('not-an-email')).toBe('');
  });

  it('enforces App Open 4-hour cooldown, 2/day cap, Day-1 protection, and COPPA gate', () => {
    const cfg = getAdConfig();
    const baseTime = 1_700_000_000_000;
    const ledger = createEmptyAdLedger('2026-06-15');

    expect(
      canShowAppOpenAd({ isChildSafe: true, totalSessionsCompleted: 10, nowMs: baseTime }, ledger, cfg)
    ).toBe(false);

    expect(
      canShowAppOpenAd({ isChildSafe: false, totalSessionsCompleted: 1, nowMs: baseTime }, ledger, cfg)
    ).toBe(false);

    expect(
      canShowAppOpenAd({ isChildSafe: false, totalSessionsCompleted: 3, nowMs: baseTime }, ledger, cfg)
    ).toBe(true);

    // Blocked within 4 hours
    expect(
      canShowAppOpenAd(
        { isChildSafe: false, totalSessionsCompleted: 5, nowMs: baseTime + 60 * 60 * 1000 },
        { ...ledger, appOpenCount: 1, lastAppOpenAtMs: baseTime },
        cfg
      )
    ).toBe(false);

    // Allowed after 4 hours
    expect(
      canShowAppOpenAd(
        {
          isChildSafe: false,
          totalSessionsCompleted: 5,
          nowMs: baseTime + cfg.appOpenCooldownMs + 1_000,
        },
        { ...ledger, appOpenCount: 1, lastAppOpenAtMs: baseTime },
        cfg
      )
    ).toBe(true);

    // Blocked at 2/day cap
    expect(
      canShowAppOpenAd(
        {
          isChildSafe: false,
          totalSessionsCompleted: 10,
          nowMs: baseTime + cfg.appOpenCooldownMs * 3,
        },
        { ...ledger, appOpenCount: cfg.appOpenMaxPerDay, lastAppOpenAtMs: baseTime },
        cfg
      )
    ).toBe(false);
  });

  it('strictly blocks all ads for Under-13 Safe Explorer Mode (COPPA) and ad-free states', () => {
    const cfg = getAdConfig();
    const ledger = createEmptyAdLedger('2026-06-15');
    ledger.sessionsSinceInterstitial = 3;

    expect(areAdsAllowed({ isChildSafe: true }, cfg)).toBe(false);
    expect(areAdsAllowed({ isChildSafe: false, adFree: true }, cfg)).toBe(false);
    expect(areAdsAllowed({ isChildSafe: false }, cfg)).toBe(true);

    expect(canWatchRewardedAd({ isChildSafe: true }, ledger, cfg)).toBe(false);
    expect(
      canShowPostSessionInterstitial(
        { isChildSafe: true, totalSessionsCompleted: 10, nowMs: 1_000_000 },
        ledger,
        cfg
      )
    ).toBe(false);
  });

  it('enforces Day-1 protection, session interval, cooldown, and daily cap on post-session interstitials', () => {
    const cfg = getAdConfig();
    const baseTime = 1_700_000_000_000;
    const freshLedger = createEmptyAdLedger('2026-06-15');

    // Day-1 protection: never show before minimum completed sessions (2)
    expect(
      canShowPostSessionInterstitial(
        { isChildSafe: false, totalSessionsCompleted: 1, nowMs: baseTime },
        { ...freshLedger, sessionsSinceInterstitial: 5 },
        cfg
      )
    ).toBe(false);

    // Session interval: 1st session since last interstitial is skipped (interval = 2)
    expect(
      canShowPostSessionInterstitial(
        { isChildSafe: false, totalSessionsCompleted: 4, nowMs: baseTime },
        { ...freshLedger, sessionsSinceInterstitial: 0 },
        cfg
      )
    ).toBe(false);

    // 2nd session since last interstitial is eligible
    expect(
      canShowPostSessionInterstitial(
        { isChildSafe: false, totalSessionsCompleted: 4, nowMs: baseTime },
        { ...freshLedger, sessionsSinceInterstitial: 1 },
        cfg
      )
    ).toBe(true);

    // Cooldown: blocked within 3 minutes of previous interstitial
    expect(
      canShowPostSessionInterstitial(
        { isChildSafe: false, totalSessionsCompleted: 6, nowMs: baseTime + 60_000 },
        {
          ...freshLedger,
          interstitialCount: 1,
          lastInterstitialAtMs: baseTime,
          sessionsSinceInterstitial: 2,
        },
        cfg
      )
    ).toBe(false);

    // Eligible once cooldown has elapsed
    expect(
      canShowPostSessionInterstitial(
        {
          isChildSafe: false,
          totalSessionsCompleted: 6,
          nowMs: baseTime + cfg.interstitialCooldownMs + 1_000,
        },
        {
          ...freshLedger,
          interstitialCount: 1,
          lastInterstitialAtMs: baseTime,
          sessionsSinceInterstitial: 1,
        },
        cfg
      )
    ).toBe(true);

    // Daily cap: blocked once 6 interstitials have been shown today
    expect(
      canShowPostSessionInterstitial(
        {
          isChildSafe: false,
          totalSessionsCompleted: 20,
          nowMs: baseTime + cfg.interstitialCooldownMs * 10,
        },
        {
          ...freshLedger,
          interstitialCount: cfg.interstitialMaxPerDay,
          lastInterstitialAtMs: baseTime,
          sessionsSinceInterstitial: 3,
        },
        cfg
      )
    ).toBe(false);
  });

  it('enforces the 5-per-day rewarded video quota cleanly', () => {
    const cfg = getAdConfig();
    const ledger = createEmptyAdLedger('2026-06-15');

    expect(getRemainingRewardedAdsToday(ledger, cfg)).toBe(5);
    expect(canWatchRewardedAd({ isChildSafe: false }, ledger, cfg)).toBe(true);

    const fourWatched = { ...ledger, rewardedCount: 4 };
    expect(getRemainingRewardedAdsToday(fourWatched, cfg)).toBe(1);
    expect(canWatchRewardedAd({ isChildSafe: false }, fourWatched, cfg)).toBe(true);

    const maxWatched = { ...ledger, rewardedCount: 5 };
    expect(getRemainingRewardedAdsToday(maxWatched, cfg)).toBe(0);
    expect(canWatchRewardedAd({ isChildSafe: false }, maxWatched, cfg)).toBe(false);
  });

  it('provides exactly 9 Men, 9 Women, and 9 Other distinct 3D avatars (27 total)', () => {
    const men = AVATAR_3D_PRESETS.filter((p) => p.genderHint === 'Male');
    const women = AVATAR_3D_PRESETS.filter((p) => p.genderHint === 'Female');
    const other = AVATAR_3D_PRESETS.filter((p) => p.genderHint === 'Other');

    expect(men).toHaveLength(9);
    expect(women).toHaveLength(9);
    expect(other).toHaveLength(9);
    expect(AVATAR_3D_PRESETS).toHaveLength(27);

    const uniqueIds = new Set(AVATAR_3D_PRESETS.map((p) => p.id));
    const uniqueSrcs = new Set(AVATAR_3D_PRESETS.map((p) => p.src));
    expect(uniqueIds.size).toBe(27);
    expect(uniqueSrcs.size).toBe(27);
  });
});
