import { CognitiveAreaId, ReviewEntry } from '../types/knowiq';

const INTERVALS = [1, 3, 7, 16, 30];

export function currentEpochDay(): number {
  return Math.floor(Date.now() / 86400000);
}

export function updateReviewEntry(
  existing: ReviewEntry | undefined,
  variantGroup: string,
  area: CognitiveAreaId,
  correct: boolean,
  hintUsed: boolean,
  todayEpochDay: number
): ReviewEntry {
  const recentMissDates = [
    ...(existing?.lastAttemptDates ?? []).filter((d) => todayEpochDay - d <= 14),
    ...(!correct ? [todayEpochDay] : []),
  ];
  const currentIdx = Math.max(0, INTERVALS.indexOf(existing?.intervalDays ?? 1));

  let nextIdx = currentIdx;
  let nextSuccessStreak = existing?.consecutiveSuccesses ?? 0;
  let workedExampleNeeded = false;

  if (correct) {
    nextSuccessStreak += 1;
    nextIdx = hintUsed ? currentIdx : Math.min(INTERVALS.length - 1, currentIdx + 1);
  } else {
    nextSuccessStreak = 0;
    nextIdx = 0;
    workedExampleNeeded = recentMissDates.length >= 2;
  }

  const nextInterval = INTERVALS[nextIdx];
  return {
    variantGroup,
    area,
    intervalDays: nextInterval,
    nextReviewEpochDay: todayEpochDay + nextInterval,
    lastReviewEpochDay: todayEpochDay,
    consecutiveSuccesses: nextSuccessStreak,
    missesLast14Days: recentMissDates.length,
    needsWorkedExample: workedExampleNeeded,
    lastAttemptDates: recentMissDates,
  };
}
