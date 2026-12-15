import { AreaProgress, COGNITIVE_AREAS, CognitiveAreaId, QuestionItem } from '../types/knowiq';

export function levelDefaultRating(difficultyLevel: number): number {
  const lvl = Math.max(1, Math.min(5, difficultyLevel));
  switch (lvl) {
    case 1:
      return 800;
    case 2:
      return 900;
    case 3:
      return 1000;
    case 4:
      return 1100;
    default:
      return 1200;
  }
}

export function areaLevelFromRating(rating: number): number {
  if (rating < 860) return 1;
  if (rating < 960) return 2;
  if (rating < 1060) return 3;
  if (rating < 1160) return 4;
  return 5;
}

export function areaStatusFromLevel(level: number): 'Strong' | 'Developing' | 'Needs practice' {
  if (level >= 4) return 'Strong';
  if (level >= 2) return 'Developing';
  return 'Needs practice';
}

export function expectedSuccess(userRating: number, itemRating: number, optionCountOrIsFour: boolean | number): number {
  const rawP = 1.0 / (1.0 + Math.pow(10, (itemRating - userRating) / 400.0));
  if (optionCountOrIsFour === 5) return 0.2 + 0.8 * rawP;
  if (optionCountOrIsFour === true || optionCountOrIsFour === 4) return 0.25 + 0.75 * rawP;
  return rawP;
}

export function speedPerformanceScore(correct: boolean, timeTakenMs: number): number {
  if (!correct) return 0;
  if (timeTakenMs <= 5000) return 1.0;
  if (timeTakenMs <= 10000) return 0.9;
  if (timeTakenMs <= 16000) return 0.8;
  return 0.65;
}

export function updateAreaElo(
  userRating: number,
  userAreaAttempts: number,
  itemRating: number,
  correct: boolean,
  optionCountOrIsFour: boolean | number,
  area: CognitiveAreaId,
  timeTakenMs: number
): number {
  const expected = expectedSuccess(userRating, itemRating, optionCountOrIsFour);
  const effectiveResult =
    area === 'processing_speed' ? speedPerformanceScore(correct, timeTakenMs) : correct ? 1.0 : 0.0;
  const userK = userAreaAttempts < 30 ? 40.0 : 16.0;
  return Math.max(600, Math.min(1600, userRating + userK * (effectiveResult - expected)));
}

export type SafetyNetAction = 'STEP_UP' | 'HOLD' | 'STEP_DOWN_WORKED_EXAMPLE' | 'STEP_DOWN_TWO_WRONG';

export function evaluateSafetyNet(recentResults: boolean[]): SafetyNetAction {
  if (
    recentResults.length >= 2 &&
    !recentResults[recentResults.length - 1] &&
    !recentResults[recentResults.length - 2]
  ) {
    return 'STEP_DOWN_TWO_WRONG';
  }
  if (recentResults.length < 5) return 'HOLD';
  const window = recentResults.slice(-20);
  const rate = window.filter(Boolean).length / window.length;
  if (rate > 0.85) return 'STEP_UP';
  if (rate < 0.7) return 'STEP_DOWN_WORKED_EXAMPLE';
  return 'HOLD';
}

export function targetItemRating(userRating: number, isFourOptionMcq: boolean): number {
  return userRating - (isFourOptionMcq ? 176 : 241);
}

export function selectBestNextItem(
  pool: QuestionItem[],
  userRating: number,
  safetyNet: SafetyNetAction
): QuestionItem | undefined {
  if (pool.length === 0) return undefined;
  const offset =
    safetyNet === 'STEP_UP'
      ? 60
      : safetyNet === 'STEP_DOWN_WORKED_EXAMPLE'
        ? -110
        : safetyNet === 'STEP_DOWN_TWO_WRONG'
          ? -80
          : 0;
  let best = pool[0];
  let bestDiff = Infinity;
  for (const item of pool) {
    const isFour = item.options.length === 4;
    const ideal = targetItemRating(userRating + offset, isFour);
    const diff = Math.abs(item.itemRating - ideal);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = item;
    }
  }
  return best;
}

export function starsForPerformance(
  correctCount: number,
  totalQuestions: number,
  elapsedMillis: number,
  hintsUsed: number,
  bestCombo: number
): number {
  const total = Math.max(1, totalQuestions);
  const accScore = Math.max(0, Math.min(1, correctCount / total)) * 60;
  const targetMs = total * 12000;
  const safeElapsed = Math.max(1000, elapsedMillis);
  const speedRatio =
    safeElapsed <= targetMs
      ? 1
      : safeElapsed >= targetMs * 3
        ? 0
        : 1 - (safeElapsed - targetMs) / (targetMs * 2);
  const speedScore = correctCount > 0 ? speedRatio * 25 : 0;
  const focusScore = Math.max(0, Math.min(15, 10 + Math.min(5, bestCombo * 1.5) - hintsUsed * 2.5));
  const totalScore = accScore + speedScore + focusScore;
  if (totalScore >= 78) return 3;
  if (totalScore >= 52) return 2;
  return 1;
}

export type MasteryBand = 'Explorer' | 'Builder' | 'Tactician' | 'Strategist' | 'Luminary';

export interface IqCalibrationTelemetry {
  rawIq: number;
  displayedIq: number;
  skillIndex: number;
  masteryBand: MasteryBand;
  calibrationDay: number;
  isExact: boolean;
  isCalibrated: boolean;
  margin: number;
  calibrationSummary: string;
  knowledgeLevel: number;
  topSkillTitle: string;
  topPercentileLabel: string;
}

export function masteryBandFromSkillIndex(skillIndex: number): MasteryBand {
  if (skillIndex >= 135) return 'Luminary';
  if (skillIndex >= 125) return 'Strategist';
  if (skillIndex >= 115) return 'Tactician';
  if (skillIndex >= 105) return 'Builder';
  return 'Explorer';
}

export function computeCalibratedIqTelemetry(
  areaProgress: Record<CognitiveAreaId, AreaProgress>,
  activeDaysCount: number
): IqCalibrationTelemetry {
  const avgRating = Math.round(
    COGNITIVE_AREAS.reduce((sum, a) => sum + (areaProgress[a.id]?.rating ?? 840), 0) /
      COGNITIVE_AREAS.length
  );
  // Ethical non-clinical Skill Index: starts at motivating 100 baseline and grows smoothly with Elo
  const skillIndex = Math.max(85, Math.round(100 + (avgRating - 840) * 0.25));
  const masteryBand = masteryBandFromSkillIndex(skillIndex);
  const calibrationDay = Math.max(0, Math.min(7, activeDaysCount));
  const isCalibrated = calibrationDay >= 7;
  const margin = isCalibrated ? 0 : Math.max(3, Math.round(15 - (calibrationDay / 7) * 12));
  const calibrationSummary = isCalibrated
    ? '7-Day Calibrated Profile'
    : calibrationDay === 0
      ? 'Baseline · Play Day 1 to calibrate'
      : `Calibrating · Day ${calibrationDay}/7`;

  const knowledgeLevel = Math.max(
    1,
    Math.round(((areaProgress.crystallized?.rating ?? 840) - 700) / 10)
  );

  const triedAreas = COGNITIVE_AREAS.filter((a) => (areaProgress[a.id]?.totalAttempts ?? 0) > 0);
  const rankPool = triedAreas.length > 0 ? triedAreas : COGNITIVE_AREAS;
  const sortedAreas = [...rankPool].sort(
    (a, b) => (areaProgress[b.id]?.rating ?? 840) - (areaProgress[a.id]?.rating ?? 840)
  );
  const topArea = sortedAreas[0] ?? COGNITIVE_AREAS[0];
  const topRating = areaProgress[topArea.id]?.rating ?? 840;
  const topPct = Math.max(2, Math.min(48, Math.round(50 - (topRating - 840) * 0.14)));

  return {
    rawIq: skillIndex,
    displayedIq: skillIndex,
    skillIndex,
    masteryBand,
    calibrationDay,
    isExact: isCalibrated,
    isCalibrated,
    margin,
    calibrationSummary,
    knowledgeLevel,
    topSkillTitle: triedAreas.length > 0 ? topArea.shortTitle : 'All Skills',
    topPercentileLabel: triedAreas.length > 0 ? `Top ${topPct}%` : 'Ready to start',
  };
}
