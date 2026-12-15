import { describe, expect, it } from 'vitest';
import {
  generateArithmeticChallenge,
  generateForArea,
  generateMatrix,
  generateNumberSeries,
  generateRotation,
} from './generators';
import {
  generateBalanceScale,
  generateCategorySort,
  generateLogicDeduction,
  generateRoverPath,
} from './interactiveGenerators';
import { computeCalibratedIqTelemetry, updateAreaElo } from './eloEngine';
import { buildGlobalDailyPuzzle, getDailyPuzzleNumber } from './dailyPuzzle';
import { updateReviewEntry } from './revisionScheduler';
import { parseAppPathname } from '../hooks/useAppRouter';
import {
  buildMindCoachInsight,
  evaluateDailyQuests,
  evaluateTrophies,
  getMindRank,
} from './gamification';
import {
  COGNITIVE_AREAS,
  CognitiveAreaId,
  AreaProgress,
  GameProgressState,
  StreakState,
} from '../types/knowiq';

function canonicalPolyominoKey(cells: [number, number][]): string {
  const minX = Math.min(...cells.map(([x]) => x));
  const minY = Math.min(...cells.map(([, y]) => y));
  return cells
    .map(([x, y]) => `${x - minX},${y - minY}`)
    .sort()
    .join('|');
}

describe('KnowIQ Cognitive Puzzle Generators', () => {
  it('generates rotation puzzles with 5 strictly distinct polyomino options across seeds', () => {
    for (let seed = 101; seed <= 140; seed++) {
      const difficulty = ((seed % 5) + 1);
      const q = generateRotation(seed, difficulty, 'en');
      expect(q.visualPayload?.kind).toBe('PolyominoRotation');
      if (q.visualPayload?.kind === 'PolyominoRotation') {
        expect(q.visualPayload.optionShapes.length).toBe(5);
        const keys = q.visualPayload.optionShapes.map(canonicalPolyominoKey);
        expect(new Set(keys).size).toBe(5);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(5);
      }
    }
  });

  it('generates exact integer arithmetic questions with 5 unique options', () => {
    for (let seed = 201; seed <= 240; seed++) {
      const difficulty = ((seed % 5) + 1);
      const q = generateArithmeticChallenge(seed, difficulty, 'en');
      expect(q.options.length).toBe(5);
      expect(new Set(q.options).size).toBe(5);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(5);
      for (const opt of q.options) {
        expect(Number.isInteger(Number(opt))).toBe(true);
      }
    }
  });

  it('generates valid 3x3 pattern matrices with missing bottom-right cell and 5 options', () => {
    for (let seed = 301; seed <= 330; seed++) {
      const q = generateMatrix(seed, ((seed % 5) + 1), 'en');
      expect(q.visualPayload?.kind).toBe('MatrixGrid');
      if (q.visualPayload?.kind === 'MatrixGrid') {
        expect(q.visualPayload.cells.length).toBe(9);
        expect(q.visualPayload.cells[8]).toBeNull();
      }
      expect(q.optionVisualCells?.length).toBe(5);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(5);
    }
  });

  it('generates number series with 5 unique numeric options', () => {
    for (let seed = 401; seed <= 430; seed++) {
      const q = generateNumberSeries(seed, ((seed % 5) + 1), undefined, 'en');
      expect(q.options.length).toBe(5);
      expect(new Set(q.options).size).toBe(5);
    }
  });

  it('generates solvable balance scale puzzles with exact achievable chip subsets', () => {
    const canSumTo = (chips: number[], target: number, maxCount: number): boolean => {
      const dfs = (idx: number, sum: number, used: number): boolean => {
        if (sum === target && used > 0) return true;
        if (idx >= chips.length || used >= maxCount || sum > target) return false;
        return dfs(idx + 1, sum + chips[idx], used + 1) || dfs(idx + 1, sum, used);
      };
      return dfs(0, 0, 0);
    };

    for (let seed = 501; seed <= 540; seed++) {
      const q = generateBalanceScale(seed, (seed % 5) + 1, 'en');
      expect(q.type).toBe('BALANCE_SCALE');
      expect(q.visualPayload?.kind).toBe('BalanceScale');
      if (q.visualPayload?.kind === 'BalanceScale') {
        const needed = q.visualPayload.leftTargetWeight - q.visualPayload.rightBaseWeight;
        expect(needed).toBeGreaterThan(0);
        expect(canSumTo(q.visualPayload.weightChips, needed, q.visualPayload.maxChips)).toBe(true);
      }
    }
  });

  it('generates valid 3x3 logic deduction puzzles with bijection solutions and 3 clues', () => {
    for (let seed = 601; seed <= 640; seed++) {
      const q = generateLogicDeduction(seed, (seed % 5) + 1, 'en');
      expect(q.type).toBe('LOGIC_DEDUCTION');
      expect(q.visualPayload?.kind).toBe('LogicDeduction');
      if (q.visualPayload?.kind === 'LogicDeduction') {
        expect(q.visualPayload.rowLabels.length).toBe(3);
        expect(q.visualPayload.colLabels.length).toBe(3);
        expect(q.visualPayload.clues.length).toBe(3);
        expect([...q.visualPayload.solutionRowToCol].sort()).toEqual([0, 1, 2]);
      }
    }
  });

  it('generates valid spatial rover path puzzles within bounds and clear of craters', () => {
    for (let seed = 701; seed <= 740; seed++) {
      const q = generateRoverPath(seed, (seed % 5) + 1, 'en');
      expect(q.type).toBe('PATH_TRACE');
      expect(q.visualPayload?.kind).toBe('PathTrace');
      if (q.visualPayload?.kind === 'PathTrace') {
        const { gridSize, startIndex, targetIndex, pathIndices, blockedIndices } = q.visualPayload;
        const maxCells = gridSize * gridSize;
        expect(targetIndex).toBeGreaterThanOrEqual(0);
        expect(targetIndex).toBeLessThan(maxCells);
        expect(targetIndex).not.toBe(startIndex);
        expect(pathIndices[0]).toBe(startIndex);
        expect(pathIndices[pathIndices.length - 1]).toBe(targetIndex);
        const pathSet = new Set(pathIndices);
        for (const crater of blockedIndices) {
          expect(pathSet.has(crater)).toBe(false);
        }
      }
    }
  });

  it('generates valid 4-of-8 semantic group sort puzzles and routes new mechanics via generateForArea', () => {
    for (let seed = 801; seed <= 830; seed++) {
      const q = generateCategorySort(seed, (seed % 5) + 1, undefined, 'en');
      expect(q.type).toBe('GROUP_SORT');
      expect(q.visualPayload?.kind).toBe('GroupSort');
      if (q.visualPayload?.kind === 'GroupSort') {
        expect(q.visualPayload.tiles.length).toBe(8);
        expect(new Set(q.visualPayload.tiles).size).toBe(8);
        expect(q.visualPayload.correctIndices.length).toBe(4);
      }
    }

    expect(generateForArea('quantitative', 300, 3, 'en')?.type).toBe('BALANCE_SCALE');
    expect(generateForArea('visual_spatial', 300, 3, 'en')?.type).toBe('PATH_TRACE');
    expect(generateForArea('logic', 300, 3, 'en')?.type).toBe('LOGIC_DEDUCTION');
    expect(generateForArea('verbal', 300, 3, 'en')?.type).toBe('GROUP_SORT');
  });
});

describe('KnowIQ Adaptive Elo & Telemetry Engine', () => {
  it('increases rating on correct answers and decreases on incorrect answers', () => {
    const up = updateAreaElo(900, 5, 920, true, 4, 'fluid', 6500);
    const down = updateAreaElo(900, 5, 920, false, 4, 'fluid', 6500);
    expect(up).toBeGreaterThan(900);
    expect(down).toBeLessThan(900);
  });

  it('rewards solving harder items more than easier items', () => {
    const easyGain = updateAreaElo(900, 10, 750, true, 4, 'logic', 5000) - 900;
    const hardGain = updateAreaElo(900, 10, 1150, true, 4, 'logic', 5000) - 900;
    expect(hardGain).toBeGreaterThan(easyGain);
  });

  it('computes bounded non-clinical Skill Index across all 13 areas', () => {
    const areas = {} as Record<CognitiveAreaId, AreaProgress>;
    for (const meta of COGNITIVE_AREAS) {
      areas[meta.id] = {
        area: meta.id,
        rating: 980,
        totalAttempts: 6,
        recentResults: [true, true, false, true, true, true],
        historyRatings: [840, 910, 980],
        starterLevel: 2,
      };
    }
    const telemetry = computeCalibratedIqTelemetry(areas, 7);
    expect(telemetry.skillIndex).toBeGreaterThanOrEqual(75);
    expect(telemetry.skillIndex).toBeLessThanOrEqual(150);
    expect(telemetry.masteryBand.length).toBeGreaterThan(0);
  });
});

describe('KnowIQ Global Daily Puzzle & Spaced Repetition', () => {
  it('builds identical 5-question Global Daily Puzzle for the same date key', () => {
    const a = buildGlobalDailyPuzzle('2026-06-15', 'en');
    const b = buildGlobalDailyPuzzle('2026-06-15', 'en');
    expect(a.puzzleNumber).toBe(b.puzzleNumber);
    expect(a.questions.length).toBe(5);
    expect(a.questions.map((q) => q.stem)).toEqual(b.questions.map((q) => q.stem));
    expect(a.questions.map((q) => q.correctIndex)).toEqual(b.questions.map((q) => q.correctIndex));

    const nextDayNum = getDailyPuzzleNumber('2026-06-16');
    expect(nextDayNum).toBe(a.puzzleNumber + 1);
  });

  it('expands review intervals on clean successes and resets on misses', () => {
    const missed = updateReviewEntry(undefined, 'vg_1', 'fluid', false, false, 100);
    expect(missed.intervalDays).toBe(1);
    expect(missed.missesLast14Days).toBe(1);

    const pass1 = updateReviewEntry(missed, 'vg_1', 'fluid', true, false, 101);
    const pass2 = updateReviewEntry(pass1, 'vg_1', 'fluid', true, false, 102);
    expect(pass2.intervalDays).toBeGreaterThan(pass1.intervalDays);
    expect(pass2.consecutiveSuccesses).toBe(2);
  });
});

describe('KnowIQ URL Router', () => {
  it('parses public, tab, daily, and duel deep links accurately', () => {
    expect(parseAppPathname('/').tab).toBe('home');
    expect(parseAppPathname('/growth').tab).toBe('growth');
    expect(parseAppPathname('/friends').tab).toBe('friends');
    expect(parseAppPathname('/me').tab).toBe('me');
    expect(parseAppPathname('/science').infoPage).toBe('science');
    expect(parseAppPathname('/privacy').infoPage).toBe('privacy');
    expect(parseAppPathname('/terms').infoPage).toBe('terms');

    const daily = parseAppPathname('/daily/42');
    expect(daily.openDaily).toBe(true);
    expect(daily.dailyNumber).toBe(42);

    const duel = parseAppPathname('/duel/duel-ab12');
    expect(duel.tab).toBe('friends');
    expect(duel.duelCode).toBe('DUEL-AB12');

    const invitePath = parseAppPathname('/invite/know-4242');
    expect(invitePath.tab).toBe('home');
    expect(invitePath.inviteCode).toBe('KNOW-4242');

    const inviteQuery = parseAppPathname('/growth', '?ref=know-8888');
    expect(inviteQuery.tab).toBe('growth');
    expect(inviteQuery.inviteCode).toBe('KNOW-8888');
  });
});

describe('KnowIQ Gamification, Quests, Trophies & Mind Coach', () => {
  const baseStreak = (overrides: Partial<StreakState> = {}): StreakState => ({
    currentStreak: 0,
    longestStreak: 0,
    xp: 0,
    gamesPlayed: 0,
    completedEpochDays: [],
    completedDateKeys: [],
    dailyXpHistory: {},
    dailyPuzzleHistory: {},
    todayTasksCompleted: 0,
    todayAccuracySum: 0,
    todayAccuracyCount: 0,
    widgetPinned: false,
    ...overrides,
  });

  const baseGame = (overrides: Partial<GameProgressState> = {}): GameProgressState => ({
    sparks: 0,
    streakFreezes: 1,
    currentChapterId: 'ch_1',
    currentUnitIndex: 0,
    taskRecords: {},
    restoredPages: [],
    doubleXpUntilMs: null,
    claimedDailyQuests: {},
    claimedDailyChestDates: [],
    unlockedBadgeIds: [],
    bestComboEver: 0,
    totalPerfectRounds: 0,
    bossesDefeated: 0,
    ...overrides,
  });

  const makeAreas = (defaultRating = 840, defaultAttempts = 0): Record<CognitiveAreaId, AreaProgress> => {
    const out = {} as Record<CognitiveAreaId, AreaProgress>;
    for (const meta of COGNITIVE_AREAS) {
      out[meta.id] = {
        area: meta.id,
        rating: defaultRating,
        totalAttempts: defaultAttempts,
        recentResults: [],
        historyRatings: [defaultRating],
        starterLevel: 1,
      };
    }
    return out;
  };

  it('computes 7-tier Mind Rank ladder accurately from Spark Novice to Grandmaster Sage', () => {
    const start = getMindRank(0);
    expect(start.tier).toBe(1);
    expect(start.title).toBe('Spark Novice');
    expect(start.nextTitle).toBe('Pattern Scout');
    expect(start.xpToNext).toBe(120);

    const mid = getMindRank(650);
    expect(mid.tier).toBe(4);
    expect(mid.title).toBe('Mind Architect');
    expect(mid.progressPct).toBeGreaterThan(0);
    expect(mid.progressPct).toBeLessThan(100);

    const top = getMindRank(2700);
    expect(top.tier).toBe(7);
    expect(top.title).toBe('Grandmaster Sage');
    expect(top.nextTitle).toBeNull();
    expect(top.progressPct).toBe(100);
    expect(top.xpToNext).toBe(0);
  });

  it('evaluates 3 Daily Quests and unlocks Mystery Chest once all are completed until opened', () => {
    const today = '2026-06-15';
    const initial = evaluateDailyQuests(today, baseStreak(), baseGame());
    expect(initial.quests.length).toBe(3);
    expect(initial.allCompleted).toBe(false);
    expect(initial.chestReady).toBe(false);

    const completedStreak = baseStreak({
      todayTasksCompleted: 2,
      todayAccuracySum: 180,
      todayAccuracyCount: 2,
      dailyXpHistory: { [today]: 55 },
    });
    const ready = evaluateDailyQuests(today, completedStreak, baseGame());
    expect(ready.allCompleted).toBe(true);
    expect(ready.chestReady).toBe(true);
    expect(ready.chestOpened).toBe(false);

    const opened = evaluateDailyQuests(
      today,
      completedStreak,
      baseGame({ claimedDailyChestDates: [today] })
    );
    expect(opened.chestReady).toBe(false);
    expect(opened.chestOpened).toBe(true);
  });

  it('evaluates 12 trophies and unlocks milestones as players hit combos, bosses, and chests', () => {
    const areas = makeAreas(860, 0);
    const unlockedList = evaluateTrophies(
      baseStreak({ gamesPlayed: 2, currentStreak: 3, longestStreak: 3 }),
      baseGame({
        bestComboEver: 5,
        totalPerfectRounds: 1,
        bossesDefeated: 1,
        claimedDailyChestDates: ['2026-06-15'],
      }),
      areas
    );
    expect(unlockedList.length).toBe(12);
    const byId = Object.fromEntries(unlockedList.map((t) => [t.id, t]));
    expect(byId.first_spark.unlocked).toBe(true);
    expect(byId.combo_ignition.unlocked).toBe(true);
    expect(byId.overdrive_5.unlocked).toBe(true);
    expect(byId.flawless_round.unlocked).toBe(true);
    expect(byId.boss_slayer.unlocked).toBe(true);
    expect(byId.chest_hunter.unlocked).toBe(true);
    expect(byId.streak_3.unlocked).toBe(true);
    expect(byId.polymath_13.unlocked).toBe(false);
  });

  it('produces targeted Mind Coach prescriptions for spaced review, untouched skills, and skill gaps', () => {
    const areas = makeAreas(860, 4);
    const reviewCoach = buildMindCoachInsight(areas, baseStreak({ gamesPlayed: 5 }), 4);
    expect(reviewCoach.mode).toBe('mistake_review');

    areas.logic.totalAttempts = 0;
    const expandCoach = buildMindCoachInsight(areas, baseStreak({ gamesPlayed: 3 }), 0);
    expect(expandCoach.mode).toBe('drill');
    expect(expandCoach.targetArea).toBe('logic');

    areas.logic.totalAttempts = 4;
    areas.fluid.rating = 980;
    areas.working_memory.rating = 810;
    const balanceCoach = buildMindCoachInsight(areas, baseStreak({ gamesPlayed: 6 }), 0);
    expect(balanceCoach.mode).toBe('drill');
    expect(balanceCoach.targetArea).toBe('working_memory');
  });
});

