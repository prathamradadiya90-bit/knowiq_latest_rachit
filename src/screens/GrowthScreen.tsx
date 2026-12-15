import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Brain,
  Calculator,
  Compass,
  Flame,
  Gamepad2,
  Layers,
  MessageSquare,
  Play,
  Share2,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  AppLanguage,
  AreaProgress,
  AvatarRecipe,
  COGNITIVE_AREAS,
  CognitiveAreaId,
  GameProgressState,
  StreakState,
} from '../types/knowiq';
import { getCopyDeck } from '../data/i18n';
import { areaLevelFromRating, computeCalibratedIqTelemetry } from '../engine/eloEngine';
import { buildMindCoachInsight, evaluateTrophies, getMindRank } from '../engine/gamification';
import { AvatarPortrait } from '../components/AvatarRenderer';
import { CognitiveRadarChart } from '../components/CognitiveRadarChart';
import { ShareStoryModal } from '../components/ShareStoryModal';
import { TrophyVaultSection } from '../components/TrophyVaultSection';
import { NativeFeedAdCard } from '../components/NativeFeedAdCard';

type WindowFilter = 'Daily' | 'Weekly' | 'Monthly' | 'Annual';

export function formatLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

interface CognitivePillarDef {
  id: string;
  title: string;
  subtitle: string;
  accentHex: string;
  areas: CognitiveAreaId[];
  icon: React.ReactNode;
}

const COGNITIVE_PILLARS: CognitivePillarDef[] = [
  {
    id: 'logic_patterns',
    title: 'Logic & Patterns',
    subtitle: 'Matrices, deduction, rotation & lateral thinking',
    accentHex: '#5C11ED',
    areas: ['fluid', 'logic', 'visual_spatial', 'creativity'],
    icon: <Brain className="w-4 h-4" />,
  },
  {
    id: 'memory_recall',
    title: 'Memory & Recall',
    subtitle: 'Working memory, grid flash & associative pairs',
    accentHex: '#0E9F96',
    areas: ['working_memory', 'short_term', 'long_term'],
    icon: <Layers className="w-4 h-4" />,
  },
  {
    id: 'numbers_speed',
    title: 'Numbers & Speed',
    subtitle: 'Mental arithmetic, sequences & visual scanning',
    accentHex: '#EA580C',
    areas: ['quantitative', 'processing_speed'],
    icon: <Calculator className="w-4 h-4" />,
  },
  {
    id: 'verbal_social',
    title: 'Verbal & Social',
    subtitle: 'Vocabulary, knowledge, kinship & empathy',
    accentHex: '#B455FC',
    areas: ['verbal', 'crystallized', 'family_relations', 'social_iq'],
    icon: <MessageSquare className="w-4 h-4" />,
  },
];

function getAreaDelta(prog?: AreaProgress): number {
  if (!prog || !prog.historyRatings || prog.historyRatings.length < 2) return 0;
  const latest = prog.historyRatings[prog.historyRatings.length - 1];
  const prev = prog.historyRatings[prog.historyRatings.length - 2];
  return Math.round(latest - prev);
}

function ratingToSkillScore(rating: number): number {
  return Math.max(60, Math.round(100 + (rating - 840) * 0.25));
}

export const GrowthScreen: React.FC<{
  language: AppLanguage;
  nickname: string;
  avatarRecipe: AvatarRecipe;
  inviteCode: string;
  chapterTitle: string;
  tasksCompleted?: number;
  streak: StreakState;
  gameProgress?: GameProgressState;
  areaProgress: Record<CognitiveAreaId, AreaProgress>;
  dueReviewCount?: number;
  isChildSafe?: boolean;
  onOpenMonthlyCheck: () => void;
  onStartMistakeReview?: () => void;
  onDrillArea?: (area: CognitiveAreaId, title: string) => void;
}> = ({
  language,
  nickname,
  avatarRecipe,
  inviteCode,
  chapterTitle,
  tasksCompleted,
  streak,
  gameProgress,
  areaProgress,
  dueReviewCount = 0,
  isChildSafe = false,
  onOpenMonthlyCheck,
  onStartMistakeReview,
  onDrillArea,
}) => {
  const copy = getCopyDeck(language);
  const [skillView, setSkillView] = useState<'radar' | 'pillars' | 'all'>('radar');
  const [windowTab, setWindowTab] = useState<WindowFilter>('Daily');
  const [showShareModal, setShowShareModal] = useState(false);

  const fieldsTried = COGNITIVE_AREAS.filter(
    (a) => (areaProgress[a.id]?.totalAttempts ?? 0) > 0
  ).length;

  const iqTelemetry = computeCalibratedIqTelemetry(
    areaProgress,
    streak.completedEpochDays.length
  );
  const practiceIndex = iqTelemetry.skillIndex;
  const calibrationLabel = `${iqTelemetry.masteryBand} · ${iqTelemetry.calibrationSummary}`;
  const mindRank = getMindRank(streak.xp);
  const coachInsight = useMemo(
    () => buildMindCoachInsight(areaProgress, streak, dueReviewCount),
    [areaProgress, streak, dueReviewCount]
  );
  const trophies = useMemo(
    () =>
      evaluateTrophies(
        streak,
        gameProgress ?? {
          currentChapterId: 'ch1',
          currentUnitIndex: 0,
          sparks: 0,
          streakFreezes: 0,
          doubleXpUntilMs: null,
          taskRecords: {},
          restoredPages: [],
        },
        areaProgress
      ),
    [streak, gameProgress, areaProgress]
  );

  // Build 28-day (4x7) consistency heatmap
  const heatmapDays = useMemo(() => {
    const out: { key: string; xp: number; label: string; isToday: boolean }[] = [];
    const now = new Date();
    for (let i = 27; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = formatLocalDateKey(d);
      const xp = streak.dailyXpHistory?.[key] ?? 0;
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      out.push({ key, xp, label, isToday: i === 0 });
    }
    return out;
  }, [streak.dailyXpHistory]);

  const sortedAreas = useMemo(
    () =>
      [...COGNITIVE_AREAS].sort(
        (a, b) => (areaProgress[b.id]?.rating ?? 840) - (areaProgress[a.id]?.rating ?? 840)
      ),
    [areaProgress]
  );
  const topThree = sortedAreas.slice(0, 3);
  const readyForPractice = [...sortedAreas].reverse().slice(0, 3);

  // Aggregate the 4 Cognitive Pillars with real Elo averages, deltas & drill target
  const pillarMetrics = useMemo(() => {
    return COGNITIVE_PILLARS.map((pillar) => {
      const ratings = pillar.areas.map((id) => areaProgress[id]?.rating ?? 840);
      const avgRating = ratings.reduce((s, r) => s + r, 0) / pillar.areas.length;
      const score = ratingToSkillScore(avgRating);
      const level = areaLevelFromRating(avgRating);
      const pct = Math.max(12, Math.min(100, Math.round(((avgRating - 720) / 480) * 100)));
      const totalDelta = pillar.areas.reduce((s, id) => s + getAreaDelta(areaProgress[id]), 0);
      const avgDelta = Math.round(totalDelta / pillar.areas.length);
      const weakestId = [...pillar.areas].sort(
        (a, b) => (areaProgress[a]?.rating ?? 840) - (areaProgress[b]?.rating ?? 840)
      )[0];
      const weakestMeta = COGNITIVE_AREAS.find((a) => a.id === weakestId) ?? COGNITIVE_AREAS[0];
      return {
        pillar,
        score,
        level,
        pct,
        delta: avgDelta,
        weakestId,
        weakestTitle: weakestMeta.shortTitle,
      };
    });
  }, [areaProgress]);

  // Compute genuine time-filtered stats for Daily / Weekly / Monthly / Annual
  const windowStats = useMemo(() => {
    const daysBack =
      windowTab === 'Daily' ? 1 : windowTab === 'Weekly' ? 7 : windowTab === 'Monthly' ? 30 : 365;
    const now = new Date();
    const todayKey = formatLocalDateKey(now);
    const activity = streak.dailyActivityHistory ?? {};
    const xpHist = streak.dailyXpHistory ?? {};

    let totalXp = 0;
    let totalTasks = 0;
    let accSum = 0;
    let accCount = 0;
    let activeDays = 0;

    for (let i = 0; i < daysBack; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = formatLocalDateKey(d);
      const snap = activity[key];
      if (snap) {
        totalXp += snap.xp;
        totalTasks += snap.tasks;
        accSum += snap.accuracySum;
        accCount += snap.accuracyCount;
        if (snap.tasks > 0 || snap.xp > 0) activeDays += 1;
      } else if (key === todayKey && (streak.todayTasksCompleted > 0 || (xpHist[key] ?? 0) > 0)) {
        totalXp += xpHist[key] ?? 0;
        totalTasks += streak.todayTasksCompleted;
        accSum += streak.todayAccuracySum;
        accCount += streak.todayAccuracyCount;
        activeDays += 1;
      } else if ((xpHist[key] ?? 0) > 0) {
        totalXp += xpHist[key];
        activeDays += 1;
      }
    }

    if (windowTab === 'Annual') {
      totalXp = Math.max(totalXp, streak.xp);
      totalTasks = Math.max(totalTasks, streak.gamesPlayed);
    }

    const avgAccLabel = accCount > 0 ? `${Math.round(accSum / accCount)}%` : '—';
    const rangeSubtitle =
      windowTab === 'Daily'
        ? 'Today'
        : windowTab === 'Weekly'
          ? `Last 7 days · ${activeDays} active`
          : windowTab === 'Monthly'
            ? `Last 30 days · ${activeDays} active`
            : `Past 12 months · ${Math.max(activeDays, streak.completedEpochDays.length)} active`;

    return { totalXp, totalTasks, avgAccLabel, rangeSubtitle };
  }, [
    windowTab,
    streak.dailyActivityHistory,
    streak.dailyXpHistory,
    streak.todayTasksCompleted,
    streak.todayAccuracySum,
    streak.todayAccuracyCount,
    streak.xp,
    streak.gamesPlayed,
    streak.completedEpochDays.length,
  ]);

  // Build 7-day Daily XP series ending Today
  const dailyXpSeries = useMemo(() => {
    const out: { key: string; label: string; xp: number; isToday: boolean; completedDay: boolean }[] = [];
    const completedSet = new Set(streak.completedDateKeys ?? []);
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = formatLocalDateKey(d);
      const label = i === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' });
      const val = streak.dailyXpHistory?.[key] ?? 0;
      const middayEpoch = Math.floor(
        new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0).getTime() / 86400000
      );
      const completedDay =
        completedSet.has(key) ||
        streak.completedEpochDays.includes(middayEpoch) ||
        (i === 0 && streak.todayTasksCompleted > 0);
      out.push({ key, label, xp: val, isToday: i === 0, completedDay });
    }
    return out;
  }, [streak.dailyXpHistory, streak.completedDateKeys, streak.completedEpochDays, streak.todayTasksCompleted]);

  const maxDailyXp = Math.max(40, ...dailyXpSeries.map((d) => d.xp));

  return (
    <div className="space-y-4">
      {showShareModal && (
        <ShareStoryModal
          nickname={nickname}
          avatarRecipe={avatarRecipe}
          xp={streak.xp}
          streakDays={streak.currentStreak}
          chapterTitle={chapterTitle}
          inviteCode={inviteCode}
          iqIndex={practiceIndex}
          knowledgeLevel={iqTelemetry.knowledgeLevel}
          tasksCompleted={tasksCompleted}
          calibrationLabel={calibrationLabel}
          topSkill={iqTelemetry.topSkillTitle}
          percentileLabel={iqTelemetry.topPercentileLabel}
          language={language}
          isChildSafe={isChildSafe}
          onClose={() => setShowShareModal(false)}
        />
      )}

      {/* Top Skill Index + 7-Day Calibration Card */}
      <section className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AvatarPortrait recipe={avatarRecipe} size={52} roundedSquare xp={streak.xp} showLevelBadge />
            <div>
              <span className="text-[11px] font-bold text-[#5C11ED] dark:text-[#CEF818] uppercase tracking-wider">
                KnowIQ Skill Index · {iqTelemetry.masteryBand}
              </span>
              <h1 className="text-xl sm:text-2xl font-display font-bold text-[var(--kq-text)] tabular-nums leading-tight">
                {practiceIndex}
                <span className="text-xs font-semibold text-[var(--kq-muted)] ml-2">
                  {iqTelemetry.isCalibrated ? 'Calibrated Profile' : 'Baseline'}
                </span>
              </h1>
              <p className="text-xs font-medium text-[var(--kq-muted)]">
                {copy.strongestLabel}: {iqTelemetry.topSkillTitle} · {iqTelemetry.topPercentileLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenMonthlyCheck}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white text-xs font-bold transition-colors"
            >
              {copy.monthlyCheck}
            </button>
            <button
              onClick={() => setShowShareModal(true)}
              className="min-h-[40px] px-3 rounded-xl border border-[var(--kq-border)] text-xs font-bold text-[var(--kq-text)] hover:bg-[var(--kq-surface-tint)] flex items-center gap-1.5 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" /> {copy.shareBtn}
            </button>
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[var(--kq-text)]">
              Rank {mindRank.tier}: {mindRank.title} · {iqTelemetry.calibrationSummary}
            </span>
            <span className="text-[#5C11ED] dark:text-[#CEF818] tabular-nums">
              {iqTelemetry.calibrationDay}/7 days ({Math.round((iqTelemetry.calibrationDay / 7) * 100)}%)
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#5C11ED] transition-all duration-300"
              style={{ width: `${Math.max(4, Math.round((iqTelemetry.calibrationDay / 7) * 100))}%` }}
            />
          </div>
          <p className="text-[11px] text-[var(--kq-muted)] pt-0.5">{copy.disclaimer}</p>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)]">
            <p className="text-base sm:text-lg font-bold text-[var(--kq-text)] tabular-nums flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-[#FF6B00] shrink-0" />
              {streak.currentStreak}d
            </p>
            <p className="text-[11px] text-[var(--kq-muted)]">{copy.streakLabel}</p>
          </div>
          <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)]">
            <p className="text-base sm:text-lg font-bold text-[var(--kq-text)] tabular-nums flex items-center gap-1.5">
              <Gamepad2 className="w-4 h-4 text-[#5C11ED] dark:text-[#CEF818] shrink-0" />
              {streak.gamesPlayed}
            </p>
            <p className="text-[11px] text-[var(--kq-muted)]">{copy.gamesLabel}</p>
          </div>
          <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)]">
            <p className="text-base sm:text-lg font-bold text-[var(--kq-text)] tabular-nums flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-emerald-500 shrink-0" />
              {fieldsTried}/{COGNITIVE_AREAS.length}
            </p>
            <p className="text-[11px] text-[var(--kq-muted)]">{copy.fieldsLabel}</p>
          </div>
        </div>
      </section>

      {/* Adaptive Mind Coach Prescription Card */}
      <section className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-[#5C11ED]/12 text-[#5C11ED] dark:text-[#CEF818] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="space-y-0.5 min-w-0">
            <p className="text-[11px] font-bold text-[#5C11ED] dark:text-[#CEF818]">
              Adaptive Mind Coach
            </p>
            <h2 className="text-sm sm:text-base font-bold text-[var(--kq-text)] leading-snug">
              {coachInsight.headline}
            </h2>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            if (coachInsight.mode === 'mistake_review' && onStartMistakeReview) {
              onStartMistakeReview();
            } else {
              onDrillArea?.(coachInsight.targetArea, coachInsight.targetAreaTitle);
            }
          }}
          className="min-h-[42px] px-4 rounded-2xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white font-bold text-xs flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap transition-colors"
        >
          <span>{coachInsight.ctaLabel}</span>
          <Play className="w-3.5 h-3.5 fill-current" />
        </button>
      </section>

      {/* 4 Cognitive Pillars (with Tap-to-Drill & Session Deltas) + All 13 Skills Toggle */}
      <section className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[var(--kq-text)]">
              {copy.skillScores}
            </h2>
            <p className="text-xs text-[var(--kq-muted)]">
              Tap any skill to launch a targeted 5-puzzle adaptive drill
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)]">
            <button
              type="button"
              onClick={() => setSkillView('radar')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                skillView === 'radar'
                  ? 'bg-[#5C11ED] text-white'
                  : 'text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
              }`}
            >
              Radar
            </button>
            <button
              type="button"
              onClick={() => setSkillView('pillars')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                skillView === 'pillars'
                  ? 'bg-[#5C11ED] text-white'
                  : 'text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
              }`}
            >
              4 Pillars
            </button>
            <button
              type="button"
              onClick={() => setSkillView('all')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                skillView === 'all'
                  ? 'bg-[#5C11ED] text-white'
                  : 'text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
              }`}
            >
              All 13
            </button>
          </div>
        </div>

        {skillView === 'radar' ? (
          <CognitiveRadarChart areaProgress={areaProgress} onDrillArea={onDrillArea} />
        ) : skillView === 'pillars' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pillarMetrics.map(({ pillar, score, level, pct, delta, weakestId, weakestTitle }) => (
              <div
                key={pillar.id}
                className="p-3.5 sm:p-4 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: pillar.accentHex }}
                      >
                        {pillar.icon}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[var(--kq-text)] truncate">
                          {pillar.title}
                        </h3>
                        <p className="text-[11px] text-[var(--kq-muted)] truncate">
                          {pillar.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-base font-display font-bold text-[var(--kq-text)] tabular-nums leading-none">
                        {score}
                      </p>
                      <span
                        className={`inline-flex items-center text-[10px] font-bold tabular-nums mt-0.5 ${
                          delta > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : delta < 0
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-[var(--kq-muted)]'
                        }`}
                      >
                        {delta > 0 ? (
                          <>
                            <ArrowUpRight className="w-3 h-3" />+{delta}
                          </>
                        ) : delta < 0 ? (
                          <>
                            <ArrowDownRight className="w-3 h-3" />
                            {delta}
                          </>
                        ) : (
                          `Lv.${level}`
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="h-1.5 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: pillar.accentHex }}
                    />
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {pillar.areas.map((areaId) => {
                      const meta = COGNITIVE_AREAS.find((a) => a.id === areaId);
                      const prog = areaProgress[areaId];
                      const subScore = ratingToSkillScore(prog?.rating ?? 840);
                      const subDelta = getAreaDelta(prog);
                      if (!meta) return null;
                      return (
                        <button
                          key={areaId}
                          onClick={() => onDrillArea?.(areaId, meta.title)}
                          className="px-2.5 py-1 rounded-lg bg-[var(--kq-surface)] border border-[var(--kq-border)] hover:border-[#5C11ED] text-[11px] font-bold text-[var(--kq-text)] flex items-center gap-1.5 transition-colors"
                          title={`Drill ${meta.title}`}
                        >
                          <span>{meta.shortTitle}</span>
                          <span className="text-[var(--kq-muted)] tabular-nums">{subScore}</span>
                          {subDelta !== 0 && (
                            <span
                              className={`tabular-nums ${
                                subDelta > 0
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }`}
                            >
                              {subDelta > 0 ? `+${subDelta}` : subDelta}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {onDrillArea && (
                  <button
                    onClick={() =>
                      onDrillArea(
                        weakestId,
                        COGNITIVE_AREAS.find((a) => a.id === weakestId)?.title ?? weakestTitle
                      )
                    }
                    className="w-full min-h-[38px] px-3 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] hover:border-[#5C11ED] text-xs font-bold text-[#5C11ED] dark:text-[#CEF818] flex items-center justify-between transition-colors"
                  >
                    <span>Drill {weakestTitle}</span>
                    <Play className="w-3.5 h-3.5 fill-current" />
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {COGNITIVE_AREAS.map((area) => {
              const p = areaProgress[area.id];
              const rating = p?.rating ?? 840;
              const lvl = areaLevelFromRating(rating);
              const score = ratingToSkillScore(rating);
              const delta = getAreaDelta(p);
              return (
                <button
                  key={area.id}
                  onClick={() => onDrillArea?.(area.id, area.title)}
                  className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] hover:border-[#5C11ED] text-left flex items-center justify-between gap-2 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[var(--kq-text)] truncate">
                      {area.title}
                    </p>
                    <p className="text-[11px] text-[var(--kq-muted)] tabular-nums">
                      Lv.{lvl} · {p?.totalAttempts ?? 0} solved
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right tabular-nums">
                      <p className="text-sm font-bold text-[#5C11ED] dark:text-[#CEF818]">{score}</p>
                      {delta !== 0 && (
                        <p
                          className={`text-[10px] font-bold ${
                            delta > 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {delta > 0 ? `+${delta}` : delta}
                        </p>
                      )}
                    </div>
                    <div className="w-7 h-7 rounded-lg bg-[#5C11ED]/10 text-[#5C11ED] dark:text-[#CEF818] flex items-center justify-center">
                      <Play className="w-3.5 h-3.5 fill-current" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Scroll-Feed Native Ad (between Skill Scores and Activity History) */}
      <NativeFeedAdCard placement="growth_feed" isChildSafe={isChildSafe} />

      {/* Time-Windowed Activity & 7-Day Daily XP Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-6 rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm sm:text-base font-bold text-[var(--kq-text)] flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-[#5C11ED] dark:text-[#CEF818]" /> {copy.dailyXpGraph}
            </h2>
            <span className="text-xs font-bold text-[#5C11ED] dark:text-[#CEF818] tabular-nums">
              {streak.xp} {copy.xpLabel}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5 items-end h-40 pt-3 px-1">
            {dailyXpSeries.map((day) => {
              const pct = Math.max(8, Math.round((day.xp / maxDailyXp) * 100));
              return (
                <div key={day.key} className="flex flex-col items-center justify-end h-full gap-1">
                  <span className="text-[11px] font-bold text-[var(--kq-text)] tabular-nums">
                    {day.xp > 0 ? `+${day.xp}` : '0'}
                  </span>
                  <div className="w-full max-w-[30px] flex-1 flex items-end bg-[var(--kq-surface-tint)] rounded-xl overflow-hidden">
                    <div
                      className={`w-full rounded-xl transition-all duration-300 ${
                        day.completedDay
                          ? 'bg-gradient-to-t from-[#FF6B00] to-[#FFB020]'
                          : day.isToday
                            ? 'bg-gradient-to-t from-[#5C11ED] to-[#B455FC]'
                            : 'bg-[#5C11ED]/65'
                      }`}
                      style={{ height: `${day.xp > 0 ? pct : 6}%` }}
                    />
                  </div>
                  <span
                    className={`text-[11px] font-bold truncate ${
                      day.completedDay
                        ? 'text-[#FF6B00] dark:text-[#CEF818]'
                        : day.isToday
                          ? 'text-[#5C11ED] dark:text-[#CEF818]'
                          : 'text-[var(--kq-muted)]'
                    }`}
                  >
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* 28-Day Habit Consistency Heatmap */}
          <div className="pt-3 border-t border-[var(--kq-border)] space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[var(--kq-text)]">28-Day Mind Consistency</span>
              <span className="text-[var(--kq-muted)] tabular-nums">
                {heatmapDays.filter((d) => d.xp > 0).length}/28 active days
              </span>
            </div>
            <div className="grid grid-cols-14 gap-1">
              {heatmapDays.map((cell) => {
                const intensity =
                  cell.xp >= 80
                    ? 'bg-[#5C11ED] dark:bg-[#CEF818]'
                    : cell.xp >= 35
                      ? 'bg-[#5C11ED]/70 dark:bg-[#CEF818]/70'
                      : cell.xp > 0
                        ? 'bg-[#5C11ED]/35 dark:bg-[#CEF818]/35'
                        : 'bg-[var(--kq-surface-tint)]';
                return (
                  <div
                    key={cell.key}
                    title={`${cell.label}: ${cell.xp} XP`}
                    className={`h-4 rounded-xs ${intensity} ${
                      cell.isToday ? 'ring-1 ring-[#1E0B5C] dark:ring-white' : ''
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </section>

        <section className="lg:col-span-6 space-y-4">
          <div className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-bold text-[var(--kq-text)]">
                {copy.growthOverview}
              </h2>
              <span className="text-xs font-semibold text-[var(--kq-muted)] tabular-nums">
                {windowStats.rangeSubtitle}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)]">
              {(['Daily', 'Weekly', 'Monthly', 'Annual'] as WindowFilter[]).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setWindowTab(tab)}
                  className={`py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                    windowTab === tab
                      ? 'bg-[#5C11ED] text-white'
                      : 'text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-[var(--kq-bg)]">
                <p className="text-base font-bold text-[var(--kq-text)] tabular-nums">
                  {windowStats.totalTasks}
                </p>
                <p className="text-[11px] text-[var(--kq-muted)]">{copy.tasksLabel}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--kq-bg)]">
                <p className="text-base font-bold text-[var(--kq-text)] tabular-nums">
                  {windowStats.totalXp}
                </p>
                <p className="text-[11px] text-[var(--kq-muted)]">{copy.xpLabel}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--kq-bg)]">
                <p className="text-base font-bold text-[var(--kq-text)] tabular-nums">
                  {windowStats.avgAccLabel}
                </p>
                <p className="text-[11px] text-[var(--kq-muted)]">{copy.accuracyLabel}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Top 3 Skills — Medal-Ranked Podium List */}
            <div className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-[var(--kq-text)] flex items-center gap-1.5 uppercase tracking-wider">
                  <Trophy className="w-3.5 h-3.5 text-[#FFB020]" /> {copy.top3Skills}
                </h3>
                <span className="text-[11px] font-semibold text-[var(--kq-muted)]">Strongest</span>
              </div>
              <div className="space-y-2">
                {topThree.map((area, idx) => {
                  const rating = areaProgress[area.id]?.rating ?? 840;
                  const score = ratingToSkillScore(rating);
                  const lvl = areaLevelFromRating(rating);
                  const pct = Math.max(18, Math.min(100, Math.round(((rating - 700) / 480) * 100)));
                  const medalStyle =
                    idx === 0
                      ? 'bg-[#FFB020]/20 text-[#B45309] dark:text-[#FFB020] border-[#FFB020]/40'
                      : idx === 1
                        ? 'bg-slate-400/20 text-slate-700 dark:text-slate-200 border-slate-400/35'
                        : 'bg-amber-700/15 text-amber-800 dark:text-amber-300 border-amber-700/30';
                  return (
                    <button
                      key={area.id}
                      type="button"
                      onClick={() => onDrillArea?.(area.id, area.title)}
                      className="w-full p-2.5 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] hover:border-[#5C11ED] flex items-center gap-2.5 text-left transition-colors"
                    >
                      <span
                        className={`w-7 h-7 rounded-xl border text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums ${medalStyle}`}
                      >
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[var(--kq-text)] truncate">
                            {area.shortTitle}
                          </span>
                          <span className="text-xs font-extrabold text-[var(--kq-text)] tabular-nums shrink-0">
                            {score}
                            <span className="text-[10px] font-semibold text-[var(--kq-muted)] ml-1">
                              Lv.{lvl}
                            </span>
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: idx === 0 ? '#FFB020' : '#5C11ED',
                            }}
                          />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Top 3 Skills Ready for Practice — Engaging Priority Cards */}
            <div className="rounded-3xl bg-gradient-to-br from-[#5C11ED]/[0.07] via-[var(--kq-surface)] to-[var(--kq-surface)] border border-[#5C11ED]/25 p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-[var(--kq-text)] flex items-center gap-1.5 uppercase tracking-wider">
                  <Target className="w-3.5 h-3.5 text-[#5C11ED] dark:text-[#CEF818]" />{' '}
                  {copy.readyForPractice}
                </h3>
                <span className="text-[11px] font-bold text-[#5C11ED] dark:text-[#CEF818]">
                  Top 3 Boosts
                </span>
              </div>
              <div className="space-y-2">
                {readyForPractice.map((area, idx) => {
                  const prog = areaProgress[area.id];
                  const attempts = prog?.totalAttempts ?? 0;
                  const rating = prog?.rating ?? 840;
                  const lvl = areaLevelFromRating(rating);
                  const pct = Math.max(12, Math.min(100, Math.round(((rating - 700) / 480) * 100)));
                  const pillar = COGNITIVE_PILLARS.find((p) => p.areas.includes(area.id));
                  const accent = pillar?.accentHex ?? '#5C11ED';
                  const isPriority = idx === 0;
                  return (
                    <button
                      key={area.id}
                      type="button"
                      onClick={() => onDrillArea?.(area.id, area.title)}
                      className={`group w-full p-2.5 rounded-2xl border text-left flex items-center gap-2.5 transition-all ${
                        isPriority
                          ? 'bg-[var(--kq-surface)] border-[#5C11ED]/45 hover:border-[#5C11ED] shadow-xs'
                          : 'bg-[var(--kq-bg)] border-[var(--kq-border)] hover:border-[#5C11ED]'
                      }`}
                    >
                      <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: accent }}
                      >
                        {pillar?.icon ?? <Zap className="w-4 h-4" />}
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-bold text-[var(--kq-text)] truncate">
                            {area.shortTitle}
                          </span>
                          <span className="text-[10px] font-semibold text-[var(--kq-muted)] tabular-nums shrink-0">
                            {attempts === 0 ? 'New · +XP' : `Lv.${lvl}`}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${pct}%`, backgroundColor: accent }}
                          />
                        </div>
                      </div>

                      <span
                        className={`min-h-[32px] px-2.5 rounded-xl text-[11px] font-bold flex items-center gap-1 shrink-0 transition-colors ${
                          isPriority
                            ? 'bg-[#5C11ED] group-hover:bg-[#3A0AA8] text-white'
                            : 'bg-[#5C11ED]/12 group-hover:bg-[#5C11ED] text-[#5C11ED] dark:text-[#CEF818] group-hover:text-white'
                        }`}
                      >
                        {attempts === 0 ? 'Start' : 'Drill'}
                        <Play className="w-3 h-3 fill-current" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Achievement Trophy Vault (12 Real Unlockable Milestones) */}
      <TrophyVaultSection trophies={trophies} />

      {/* Share Scorecard Banner */}
      <section className="rounded-3xl bg-gradient-to-r from-[#2D186B] to-[#4C24B8] text-white p-4 sm:p-5 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold text-[#CEF818] uppercase tracking-wider">
            {copy.myScorecard}
          </p>
          <p className="text-sm sm:text-base font-bold tabular-nums">
            Skill Index {practiceIndex} · {streak.currentStreak}d Streak · {streak.xp} {copy.xpLabel}
          </p>
        </div>
        <button
          onClick={() => setShowShareModal(true)}
          className="min-h-[42px] px-4 rounded-2xl bg-[#CEF818] hover:bg-[#b8e20e] text-[#1E0B5C] font-bold text-xs sm:text-sm flex items-center gap-1.5 shrink-0 transition-colors"
        >
          <Share2 className="w-4 h-4" /> {copy.shareBtn}
        </button>
      </section>
    </div>
  );
};
