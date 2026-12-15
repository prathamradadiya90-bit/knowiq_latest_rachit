import {
  AreaProgress,
  COGNITIVE_AREAS,
  CognitiveAreaId,
  GameProgressState,
  StreakState,
} from '../types/knowiq';

export interface MindRankInfo {
  tier: number;
  title: string;
  minXp: number;
  nextMinXp: number | null;
  nextTitle: string | null;
  progressPct: number;
  xpToNext: number;
  accentHex: string;
}

const MIND_RANK_TIERS: { title: string; minXp: number; accentHex: string }[] = [
  { title: 'Spark Novice', minXp: 0, accentHex: '#6366F1' },
  { title: 'Pattern Scout', minXp: 120, accentHex: '#5C11ED' },
  { title: 'Logic Ranger', minXp: 300, accentHex: '#0E9F96' },
  { title: 'Mind Architect', minXp: 600, accentHex: '#EA580C' },
  { title: 'Neural Tactician', minXp: 1050, accentHex: '#9333EA' },
  { title: 'Apex Polymath', minXp: 1700, accentHex: '#D97706' },
  { title: 'Grandmaster Sage', minXp: 2600, accentHex: '#10B981' },
];

export function getMindRank(xp: number): MindRankInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  let idx = 0;
  for (let i = MIND_RANK_TIERS.length - 1; i >= 0; i--) {
    if (safeXp >= MIND_RANK_TIERS[i].minXp) {
      idx = i;
      break;
    }
  }
  const current = MIND_RANK_TIERS[idx];
  const next = MIND_RANK_TIERS[idx + 1] ?? null;
  if (!next) {
    return {
      tier: idx + 1,
      title: current.title,
      minXp: current.minXp,
      nextMinXp: null,
      nextTitle: null,
      progressPct: 100,
      xpToNext: 0,
      accentHex: current.accentHex,
    };
  }
  const span = Math.max(1, next.minXp - current.minXp);
  const progressPct = Math.max(4, Math.min(100, Math.round(((safeXp - current.minXp) / span) * 100)));
  return {
    tier: idx + 1,
    title: current.title,
    minXp: current.minXp,
    nextMinXp: next.minXp,
    nextTitle: next.title,
    progressPct,
    xpToNext: Math.max(0, next.minXp - safeXp),
    accentHex: current.accentHex,
  };
}

export interface DailyQuestItem {
  id: 'quest_first_run' | 'quest_xp_burst' | 'quest_sharp_mind';
  title: string;
  subtitle: string;
  progress: number;
  target: number;
  rewardSparks: number;
  completed: boolean;
  claimed: boolean;
}

export function evaluateDailyQuests(
  todayKey: string,
  streak: StreakState,
  gameProgress: GameProgressState
): {
  quests: DailyQuestItem[];
  claimedCount: number;
  allCompleted: boolean;
  chestReady: boolean;
  chestOpened: boolean;
} {
  const todayXp = streak.dailyXpHistory?.[todayKey] ?? 0;
  const todayTasks = streak.todayTasksCompleted ?? 0;
  const todayAvgAcc =
    streak.todayAccuracyCount > 0
      ? Math.round(streak.todayAccuracySum / streak.todayAccuracyCount)
      : 0;
  const claimedIds = new Set(gameProgress.claimedDailyQuests?.[todayKey] ?? []);
  const chestOpened = (gameProgress.claimedDailyChestDates ?? []).includes(todayKey);

  const quests: DailyQuestItem[] = [
    {
      id: 'quest_first_run',
      title: 'Warm-Up Mission',
      subtitle: 'Complete 1 puzzle round today',
      progress: Math.min(1, todayTasks),
      target: 1,
      rewardSparks: 6,
      completed: todayTasks >= 1,
      claimed: claimedIds.has('quest_first_run'),
    },
    {
      id: 'quest_xp_burst',
      title: 'Mind Power Surge',
      subtitle: 'Earn 40 XP today',
      progress: Math.min(40, todayXp),
      target: 40,
      rewardSparks: 8,
      completed: todayXp >= 40,
      claimed: claimedIds.has('quest_xp_burst'),
    },
    {
      id: 'quest_sharp_mind',
      title: 'Sharp Precision',
      subtitle: 'Finish 2 rounds or hold 80%+ today',
      progress: todayTasks >= 2 ? 1 : todayTasks >= 1 && todayAvgAcc >= 80 ? 1 : 0,
      target: 1,
      rewardSparks: 10,
      completed: todayTasks >= 2 || (todayTasks >= 1 && todayAvgAcc >= 80),
      claimed: claimedIds.has('quest_sharp_mind'),
    },
  ];

  const allCompleted = quests.every((q) => q.completed);
  const claimedCount = quests.filter((q) => q.claimed).length;

  return {
    quests,
    claimedCount,
    allCompleted,
    chestReady: allCompleted && !chestOpened,
    chestOpened,
  };
}

export type TrophyTier = 'bronze' | 'silver' | 'gold' | 'mythic';

export interface TrophyProgress {
  id: string;
  title: string;
  description: string;
  tier: TrophyTier;
  unlocked: boolean;
  progress: number;
  target: number;
  rewardSparks: number;
}

export function evaluateTrophies(
  streak: StreakState,
  gameProgress: GameProgressState,
  areaProgress: Record<CognitiveAreaId, AreaProgress>
): TrophyProgress[] {
  const fieldsTried = COGNITIVE_AREAS.filter(
    (a) => (areaProgress[a.id]?.totalAttempts ?? 0) > 0
  ).length;
  const completedTasks = Object.values(gameProgress.taskRecords).filter(
    (r) => r.playCount > 0
  ).length;
  const threeStarTasks = Object.values(gameProgress.taskRecords).filter(
    (r) => r.stars >= 3
  ).length;
  const dailyCount = Object.keys(streak.dailyPuzzleHistory ?? {}).length;
  const bestCombo = gameProgress.bestComboEver ?? 0;
  const perfectRounds = gameProgress.totalPerfectRounds ?? 0;
  const bossesDefeated = gameProgress.bossesDefeated ?? 0;
  const chestsOpened = (gameProgress.claimedDailyChestDates ?? []).length;
  const persistedUnlocked = new Set(gameProgress.unlockedBadgeIds ?? []);

  const raw: Omit<TrophyProgress, 'unlocked'>[] = [
    {
      id: 'first_spark',
      title: 'First Spark',
      description: 'Complete your first mind training round',
      tier: 'bronze',
      progress: Math.min(1, streak.gamesPlayed),
      target: 1,
      rewardSparks: 5,
    },
    {
      id: 'combo_ignition',
      title: 'Flow Ignition',
      description: 'Trigger a 3× answer streak inside a round',
      tier: 'bronze',
      progress: Math.min(3, bestCombo),
      target: 3,
      rewardSparks: 6,
    },
    {
      id: 'daily_challenger',
      title: 'Global Daily Solver',
      description: 'Solve a Global Daily 5-puzzle set',
      tier: 'bronze',
      progress: Math.min(1, dailyCount),
      target: 1,
      rewardSparks: 8,
    },
    {
      id: 'streak_3',
      title: '3-Day Momentum',
      description: 'Build a 3-day consecutive training streak',
      tier: 'bronze',
      progress: Math.min(3, Math.max(streak.currentStreak, streak.longestStreak)),
      target: 3,
      rewardSparks: 8,
    },
    {
      id: 'flawless_round',
      title: 'Flawless Run',
      description: 'Score 100% accuracy on any round',
      tier: 'silver',
      progress: Math.min(1, perfectRounds),
      target: 1,
      rewardSparks: 10,
    },
    {
      id: 'overdrive_5',
      title: 'Overdrive Master',
      description: 'Hit a 5× combo in a single session',
      tier: 'silver',
      progress: Math.min(5, bestCombo),
      target: 5,
      rewardSparks: 10,
    },
    {
      id: 'chest_hunter',
      title: 'Treasure Seeker',
      description: 'Unlock and open a Daily Quest Mystery Chest',
      tier: 'silver',
      progress: Math.min(1, chestsOpened),
      target: 1,
      rewardSparks: 10,
    },
    {
      id: 'renaissance_6',
      title: 'Renaissance Mind',
      description: 'Train 6 different cognitive areas',
      tier: 'silver',
      progress: Math.min(6, fieldsTried),
      target: 6,
      rewardSparks: 12,
    },
    {
      id: 'boss_slayer',
      title: 'Guardian Challenger',
      description: 'Defeat a Boss or Chapter Guardian stage',
      tier: 'gold',
      progress: Math.min(1, bossesDefeated),
      target: 1,
      rewardSparks: 15,
    },
    {
      id: 'star_collector',
      title: 'Three-Star Ace',
      description: 'Earn 3/3 stars on 5 world stages',
      tier: 'gold',
      progress: Math.min(5, threeStarTasks),
      target: 5,
      rewardSparks: 15,
    },
    {
      id: 'streak_7',
      title: '7-Day Unstoppable',
      description: 'Reach a 7-day learning streak',
      tier: 'gold',
      progress: Math.min(7, Math.max(streak.currentStreak, streak.longestStreak)),
      target: 7,
      rewardSparks: 20,
    },
    {
      id: 'polymath_13',
      title: 'Apex Polymath',
      description: 'Explore all 13 cognitive skills & 10+ stages',
      tier: 'mythic',
      progress: Math.min(13, fieldsTried) + Math.min(10, completedTasks),
      target: 23,
      rewardSparks: 30,
    },
  ];

  return raw.map((item) => ({
    ...item,
    unlocked: persistedUnlocked.has(item.id) || item.progress >= item.target,
  }));
}

export interface MindCoachInsight {
  headline: string;
  body: string;
  ctaLabel: string;
  targetArea: CognitiveAreaId;
  targetAreaTitle: string;
  mode: 'drill' | 'mistake_review';
}

export function buildMindCoachInsight(
  areaProgress: Record<CognitiveAreaId, AreaProgress>,
  streak: StreakState,
  dueReviewCount: number
): MindCoachInsight {
  const sorted = [...COGNITIVE_AREAS].sort(
    (a, b) => (areaProgress[a.id]?.rating ?? 840) - (areaProgress[b.id]?.rating ?? 840)
  );
  const strongest = sorted[sorted.length - 1];
  const weakest = sorted[0];
  const untouched = COGNITIVE_AREAS.find((a) => (areaProgress[a.id]?.totalAttempts ?? 0) === 0);

  if (dueReviewCount >= 3) {
    return {
      headline: `Lock in ${dueReviewCount} memory patterns with a quick tune-up.`,
      body: `One sharp 2-minute review turns past misses into lasting speed.`,
      ctaLabel: 'Start Tune-Up',
      targetArea: weakest.id,
      targetAreaTitle: weakest.title,
      mode: 'mistake_review',
    };
  }

  if (untouched && streak.gamesPlayed >= 1) {
    return {
      headline: `Unlock ${untouched.shortTitle} to round out your radar.`,
      body: `One 5-puzzle run calibrates this skill and boosts your Skill Index.`,
      ctaLabel: `Train ${untouched.shortTitle}`,
      targetArea: untouched.id,
      targetAreaTitle: untouched.title,
      mode: 'drill',
    };
  }

  const gap = Math.round(
    (areaProgress[strongest.id]?.rating ?? 840) - (areaProgress[weakest.id]?.rating ?? 840)
  );
  if (gap >= 35) {
    return {
      headline: `Boost ${weakest.shortTitle} to close your +${gap} skill gap.`,
      body: `Lifting your lowest pillar is the fastest way to climb your Skill Index.`,
      ctaLabel: `Drill ${weakest.shortTitle}`,
      targetArea: weakest.id,
      targetAreaTitle: weakest.title,
      mode: 'drill',
    };
  }

  return {
    headline: `Sharpen ${weakest.shortTitle} to push into the next band.`,
    body: `Your profile is balanced — step up difficulty to trigger Overdrive XP.`,
    ctaLabel: `Play ${weakest.shortTitle}`,
    targetArea: weakest.id,
    targetAreaTitle: weakest.title,
    mode: 'drill',
  };
}

export const QUO_COMPANION_LINES: string[] = [
  '3 clean solves in a row activates Overdrive (1.5× Bonus XP)!',
  'Fast accuracy builds stronger neural shortcuts than rushing.',
  'Complete all 3 Daily Quests to crack open today’s Mystery Chest!',
  'Stuck on a deduction grid? Cross out impossible cells first with ✕.',
  'Even 2 minutes a day compounds your memory and pattern speed.',
  'Defeat a Boss stage to unlock bonus Sparks and your Guardian trophy!',
];
