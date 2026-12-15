import {
  AppLanguage,
  DailyPuzzleCellResult,
  DailyPuzzleRecord,
  QuestionItem,
} from '../types/knowiq';
import {
  generateArithmeticChallenge,
  generateMatrix,
  generateMemoryGrid,
  generateNumberSeries,
  generateRotation,
} from './generators';
import {
  generateBalanceScale,
  generateCategorySort,
  generateLogicDeduction,
  generateRoverPath,
} from './interactiveGenerators';
import { HINDI_ITEMS, WRITTEN_ITEMS, shuffleMcqOptions } from './seedBank';
import { SeededRng } from './seededRng';

// Fixed global epoch so Daily KnowIQ #N matches for every user on the same calendar date
const DAILY_EPOCH_UTC_MS = Date.UTC(2026, 0, 1);

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyPuzzleNumber(dateKey: string = getLocalDateKey()): number {
  const [y, m, d] = dateKey.split('-').map((n) => parseInt(n, 10));
  if (!y || !m || !d) return 1;
  const targetMs = Date.UTC(y, m - 1, d);
  const diffDays = Math.floor((targetMs - DAILY_EPOCH_UTC_MS) / 86400000);
  return Math.max(1, diffDays + 1);
}

export function dateKeyToSeed(dateKey: string): number {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash) % 900000 + 10000;
}

export function buildGlobalDailyPuzzle(
  dateKey: string = getLocalDateKey(),
  language: AppLanguage = 'en'
): {
  puzzleNumber: number;
  dateKey: string;
  questions: QuestionItem[];
  beatLabels: string[];
} {
  const puzzleNumber = getDailyPuzzleNumber(dateKey);
  const baseSeed = dateKeyToSeed(dateKey);
  const rng = new SeededRng(baseSeed);

  // 5 balanced daily puzzles rotating classic + tactile mechanics deterministically by puzzleNumber
  const q1 = generateMatrix(baseSeed + 11, 2 + (puzzleNumber % 2), language);
  const q2 =
    puzzleNumber % 3 === 0
      ? generateBalanceScale(baseSeed + 29, 2 + (puzzleNumber % 3), language)
      : puzzleNumber % 3 === 1
        ? generateNumberSeries(baseSeed + 29, 2 + (puzzleNumber % 3), undefined, language)
        : generateArithmeticChallenge(baseSeed + 29, 2 + (puzzleNumber % 3), language);
  const q3 =
    puzzleNumber % 2 === 0
      ? generateRoverPath(baseSeed + 47, 2 + (puzzleNumber % 2), language)
      : generateRotation(baseSeed + 47, 2 + (puzzleNumber % 2), language);
  const q4 =
    puzzleNumber % 2 === 0
      ? generateMemoryGrid(baseSeed + 61, 1 + (puzzleNumber % 2), language)
      : generateLogicDeduction(baseSeed + 61, 2 + (puzzleNumber % 3), language);

  let q5: QuestionItem;
  if (puzzleNumber % 2 === 0 && language !== 'hi') {
    q5 = generateCategorySort(baseSeed + 83, 2 + (puzzleNumber % 2), undefined, language);
  } else {
    const reasoningPool =
      language === 'hi'
        ? [...HINDI_ITEMS, ...WRITTEN_ITEMS.filter((w) => w.area === 'logic' || w.area === 'verbal')]
        : WRITTEN_ITEMS.filter(
            (w) =>
              w.area === 'logic' ||
              w.area === 'verbal' ||
              w.area === 'creativity' ||
              w.area === 'crystallized'
          );
    const pickedReasoning = rng.pick(reasoningPool);
    q5 = shuffleMcqOptions(pickedReasoning, baseSeed + 83);
  }

  const questions: QuestionItem[] = [q1, q2, q3, q4, q5].map((item, idx) => ({
    ...item,
    id: `daily_${dateKey}_${idx}`,
  }));

  const beatLabels = [
    'Pattern',
    puzzleNumber % 3 === 0 ? 'Balance' : 'Numbers',
    puzzleNumber % 2 === 0 ? 'Rover' : 'Spatial',
    puzzleNumber % 2 === 0 ? 'Memory' : 'Deduce',
    puzzleNumber % 2 === 0 && language !== 'hi' ? 'Connect' : 'Logic',
  ];

  return {
    puzzleNumber,
    dateKey,
    questions,
    beatLabels,
  };
}

export function cellResultToEmoji(res: DailyPuzzleCellResult): string {
  if (res === 'clean') return '🟩';
  if (res === 'hinted') return '🟨';
  return '⬜';
}

export function formatDailyElapsed(ms: number): string {
  const sec = Math.max(1, Math.round(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
}

export function buildDailyShareText(
  record: DailyPuzzleRecord,
  streakDays: number,
  skillIndex?: number
): string {
  const grid = record.results.map(cellResultToEmoji).join('');
  const timeStr = formatDailyElapsed(record.elapsedMs);
  const meta = [
    skillIndex !== undefined ? `Skill Index ${skillIndex}` : null,
    streakDays > 0 ? `${streakDays}d streak` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return [
    `KnowIQ Daily #${record.puzzleNumber} · ${record.correctCount}/${record.results.length}`,
    `${grid} · ${timeStr}`,
    meta || 'Daily cognitive puzzle',
  ].join('\n');
}
