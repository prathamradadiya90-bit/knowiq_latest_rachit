import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Flame,
  Gift,
  Heart,
  Lightbulb,
  Lock,
  Play,
  PlayCircle,
  Shield,
  Sparkles,
  Star,
  Target,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { NativeFeedAdCard } from '../components/NativeFeedAdCard';
import {
  AppLanguage,
  AppThemeMode,
  BlueprintChapter,
  BlueprintTask,
  GameProgressState,
  ResourceTimerState,
  StreakState,
} from '../types/knowiq';
import { CHAPTERS } from '../engine/worldCatalog';
import {
  getChapterStats,
  getOverallProgressPct,
  getUnitStats,
  isGuardianUnlocked,
  isTaskCompleted,
} from '../engine/progression';
import {
  buildDailyShareText,
  formatDailyElapsed,
  getDailyPuzzleNumber,
  getLocalDateKey,
} from '../engine/dailyPuzzle';
import { copyTextSafely } from '../utils/clipboard';
import { QuoMascot } from '../components/QuoMascot';
import { DailyQuestChestModal } from '../components/DailyQuestChestModal';
import { TaskNodeVisual } from '../components/TaskNodeVisual';
import { ThemedPathRenderer, computeThemeNodeCoords } from '../components/ThemedPathRenderer';
import { QUO_COMPANION_LINES, evaluateDailyQuests, getMindRank } from '../engine/gamification';
import { playFeedbackSound } from '../utils/feedbackAudio';
import { formatCountdown } from './SessionScreen';
import { getCopyDeck } from '../data/i18n';

const WEEK_DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function getLocalizedDayInitial(date: Date, language: AppLanguage, fallback: string): string {
  try {
    return new Intl.DateTimeFormat(language, { weekday: 'narrow' }).format(date);
  } catch {
    return fallback;
  }
}

export const WorldMapScreen: React.FC<{
  nickname: string;
  language: AppLanguage;
  themeMode: AppThemeMode;
  streak: StreakState;
  gameProgress: GameProgressState;
  previewTarget?: { chapterId: string; unitIndex: number } | null;
  resources: ResourceTimerState;
  unlimitedHintsActive: boolean;
  unlimitedHeartsActive: boolean;
  doubleXpActive: boolean;
  dueReviewCount: number;
  skillIndex?: number;
  soundEnabled?: boolean;
  isChildSafe?: boolean;
  rewardedAdsRemaining?: number;
  onWatchAdForSparks?: () => Promise<boolean>;
  onWatchAdForHeart?: () => Promise<boolean>;
  onWatchAdForStreakFreeze?: () => Promise<boolean>;
  onSelectChapterUnit: (chapterId: string, unitIndex: number, isPreview?: boolean) => void;
  onExitPreview?: () => void;
  onStartTask: (chapter: BlueprintChapter, task: BlueprintTask, unitTitle: string) => void;
  onStartDailyChallenge: () => void;
  onStartDailySpecial: () => void;
  onStartMistakeReview: () => void;
  onBuyPowerUp: (item: 'double_xp' | 'streak_freeze' | 'heart_refill') => void;
  onClaimDailyQuest?: (questId: string, rewardSparks: number) => void;
  onClaimDailyChest?: (sparks: number, doubleXpMinutes: number) => void;
  onTogglePinWidget: () => void;
}> = ({
  language,
  themeMode,
  streak,
  gameProgress,
  previewTarget = null,
  resources,
  unlimitedHintsActive,
  unlimitedHeartsActive,
  doubleXpActive,
  dueReviewCount,
  skillIndex,
  soundEnabled = true,
  isChildSafe = false,
  rewardedAdsRemaining = 0,
  onWatchAdForSparks,
  onWatchAdForHeart,
  onWatchAdForStreakFreeze,
  onSelectChapterUnit,
  onExitPreview,
  onStartTask,
  onStartDailyChallenge,
  onStartDailySpecial,
  onStartMistakeReview,
  onBuyPowerUp,
  onClaimDailyQuest,
  onClaimDailyChest,
  onTogglePinWidget,
}) => {
  const copy = getCopyDeck(language);
  const [showSwitchModal, setShowSwitchModal] = useState(false);
  const [showChestModal, setShowChestModal] = useState(false);
  const [quoTipIndex, setQuoTipIndex] = useState<number | null>(null);
  const [lockNotice, setLockNotice] = useState<string | null>(null);
  const [copiedDaily, setCopiedDaily] = useState(false);
  const [adBusy, setAdBusy] = useState(false);
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const viewedChapterId = previewTarget?.chapterId ?? gameProgress.currentChapterId;
  const currentChapterIndex = Math.max(
    0,
    CHAPTERS.findIndex((c) => c.spec.id === viewedChapterId)
  );
  const currentChapter = CHAPTERS[currentChapterIndex] ?? CHAPTERS[0];
  const safeUnitIdx = Math.max(
    0,
    Math.min(
      currentChapter.units.length - 1,
      previewTarget?.unitIndex ?? gameProgress.currentUnitIndex
    )
  );
  const currentUnit = currentChapter.units[safeUnitIdx] ?? currentChapter.units[0];
  const isPreviewMode = previewTarget !== null;
  const spec = currentChapter.spec;

  const chapterStats = getChapterStats(currentChapter, gameProgress.taskRecords);
  const unitStats = getUnitStats(currentUnit, gameProgress.taskRecords);
  const overallPct = getOverallProgressPct(CHAPTERS, gameProgress.taskRecords);
  const nextChapter = CHAPTERS[currentChapterIndex + 1] ?? null;
  const prevChapter = CHAPTERS[currentChapterIndex - 1] ?? null;

  // Task 1 of any opened Chapter/Unit is immediately playable; Tasks 2..N unlock sequentially
  const isTaskPlayable = (idx: number): boolean => {
    if (idx <= 0) return true;
    const prevTask = currentUnit.tasks[idx - 1];
    return prevTask ? isTaskCompleted(prevTask.id, gameProgress.taskRecords) : false;
  };

  const nextPlayableIndex = currentUnit.tasks.findIndex(
    (t, idx) => isTaskPlayable(idx) && !isTaskCompleted(t.id, gameProgress.taskRecords)
  );
  const nextPlayableTask =
    nextPlayableIndex >= 0
      ? currentUnit.tasks[nextPlayableIndex]
      : currentUnit.tasks[currentUnit.tasks.length - 1];

  const nowDate = new Date(nowMs);
  const todayJsDay = nowDate.getDay();
  const todayMonIdx = todayJsDay === 0 ? 6 : todayJsDay - 1;
  const completedDateKeySet = new Set(streak.completedDateKeys ?? []);
  const weekDays = WEEK_DAYS.map((fallbackLabel, idx) => {
    const dayDate = new Date(
      nowDate.getFullYear(),
      nowDate.getMonth(),
      nowDate.getDate() + (idx - todayMonIdx)
    );
    const key = getLocalDateKey(dayDate);
    const middayEpoch = Math.floor(
      new Date(dayDate.getFullYear(), dayDate.getMonth(), dayDate.getDate(), 12, 0, 0).getTime() /
        86400000
    );
    const hasLegacyEpoch = streak.completedEpochDays.includes(middayEpoch);
    const isToday = idx === todayMonIdx;
    const isCompleted =
      completedDateKeySet.has(key) ||
      hasLegacyEpoch ||
      (isToday && streak.todayTasksCompleted > 0);
    return {
      key,
      label: getLocalizedDayInitial(dayDate, language, fallbackLabel),
      dayNumber: dayDate.getDate(),
      isToday,
      isCompleted,
    };
  });
  const weekCompletedCount = weekDays.filter((d) => d.isCompleted).length;

  const rowStepPx = 124;
  const totalNodes = currentUnit.tasks.length + 1;
  const svgHeight = (totalNodes - 1) * rowStepPx + 64;
  const nodeCoords = computeThemeNodeCoords(spec.pathTheme, totalNodes, rowStepPx);
  const segmentUnlocked = Array.from({ length: totalNodes - 1 }, (_, i) =>
    i < currentUnit.tasks.length - 1
      ? isTaskPlayable(i + 1)
      : isGuardianUnlocked(currentChapterIndex, CHAPTERS, gameProgress.taskRecords)
  );

  const todayKey = getLocalDateKey(nowDate);
  const todayXp = streak.dailyXpHistory?.[todayKey] ?? 0;
  const todayPuzzleNumber = getDailyPuzzleNumber(todayKey);
  const todayDailyRecord = streak.dailyPuzzleHistory?.[todayKey];
  const dailySolvedToday =
    Boolean(todayDailyRecord) || streak.dailySpecialCompletedDate === todayKey;
  const mindRank = getMindRank(streak.xp);
  const questSummary = evaluateDailyQuests(todayKey, streak, gameProgress);
  const quoExpression = dailySolvedToday
    ? 'CELEBRATE'
    : streak.currentStreak >= 3
      ? 'PROUD'
      : 'WELCOME';

  useEffect(() => {
    if (!showSwitchModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowSwitchModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showSwitchModal]);

  const showLockedToast = (msg: string) => {
    setLockNotice(msg);
    setTimeout(() => setLockNotice(null), 2600);
  };

  return (
    <div className="space-y-4">
      {showChestModal && (
        <DailyQuestChestModal
          reward={{ sparks: 20, doubleXpMinutes: 15 }}
          soundEnabled={soundEnabled}
          onClaim={() => {
            onClaimDailyChest?.(20, 15);
            setShowChestModal(false);
          }}
          onClose={() => setShowChestModal(false)}
        />
      )}
      {isPreviewMode && (
        <div className="rounded-2xl bg-[#1E0B5C] text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-md border border-[#CEF818]/60">
          <p className="text-xs font-bold text-[#CEF818]">
            Exploring {spec.planetName} · {currentUnit.title}
          </p>
          {onExitPreview && (
            <button
              onClick={onExitPreview}
              className="px-3 py-1.5 rounded-xl bg-[#CEF818] text-[#1E0B5C] text-xs font-bold shrink-0"
            >
              Return to Active Unit
            </button>
          )}
        </div>
      )}

      {/* 1. Focused Chapter & Unit Hero Card */}
      <section
        className="rounded-3xl p-4 sm:p-5 text-white shadow-md space-y-3"
        style={{
          background: `linear-gradient(135deg, #2D186B 0%, ${spec.accentColorHex} 145%)`,
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center text-xl shrink-0">
              <span className="emoji-3d">{currentUnit.emoji}</span>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-white/80 truncate">
                {spec.planetName} · Ch.{spec.number}/12 {spec.title} ({chapterStats.pct}%)
              </p>
              <h1 className="text-base sm:text-lg font-bold leading-tight truncate">
                Unit {currentUnit.indexInChapter + 1}/{currentChapter.units.length}: {currentUnit.title}
              </h1>
            </div>
          </div>

          <button
            onClick={() => setShowSwitchModal(true)}
            className="min-h-[38px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold flex items-center gap-1 shrink-0"
          >
            {copy.chaptersBtn} <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold text-white/85 tabular-nums">
            <span>
              {copy.unitProgressLabel}: {unitStats.completed}/{unitStats.total}
            </span>
            <span>{nextPlayableTask.intensityLabel}</span>
          </div>
          <div className="h-2 rounded-full bg-black/25 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#CEF818] transition-all duration-300"
              style={{ width: `${Math.max(4, unitStats.pct)}%` }}
            />
          </div>
        </div>

        <button
          onClick={() => onStartTask(currentChapter, nextPlayableTask, currentUnit.title)}
          className="w-full min-h-[44px] rounded-2xl bg-white text-[#1E0B5C] hover:bg-[#CEF818] font-bold text-sm tracking-wide transition-colors"
        >
          {nextPlayableIndex >= 0
            ? `${copy.continueText} · ${nextPlayableTask.skin}`
            : `${copy.continueText} · Unit ${currentUnit.indexInChapter + 1}`}
        </button>

        <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] font-bold">
          <div className="flex items-center gap-1.5">
            <button
              disabled={safeUnitIdx <= 0}
              onClick={() => onSelectChapterUnit(spec.id, safeUnitIdx - 1)}
              className="min-h-[32px] px-2.5 rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-35 flex items-center gap-1 transition-colors"
              aria-label="Previous Unit"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Unit
            </button>
            <button
              disabled={safeUnitIdx >= currentChapter.units.length - 1}
              onClick={() => onSelectChapterUnit(spec.id, safeUnitIdx + 1)}
              className="min-h-[32px] px-2.5 rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-35 flex items-center gap-1 transition-colors"
              aria-label="Next Unit"
            >
              Unit <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            {prevChapter && (
              <button
                onClick={() => onSelectChapterUnit(prevChapter.spec.id, 0)}
                className="min-h-[32px] px-2.5 rounded-xl bg-white/15 hover:bg-white/25 flex items-center gap-1 transition-colors"
                aria-label="Previous Chapter"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Ch.{prevChapter.spec.number}
              </button>
            )}
            {nextChapter && (
              <button
                onClick={() => onSelectChapterUnit(nextChapter.spec.id, 0)}
                className="min-h-[32px] px-2.5 rounded-xl bg-[#CEF818] text-[#1E0B5C] hover:bg-white flex items-center gap-1 transition-colors"
                aria-label="Next Chapter"
              >
                Ch.{nextChapter.spec.number} <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 2. Global Daily KnowIQ Puzzle Card (NYT Games Style) + Inline Mistake Tune-Up */}
      <section className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                dailySolvedToday
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'bg-[#5C11ED]/12 text-[#5C11ED] dark:text-[#CEF818]'
              }`}
            >
              {dailySolvedToday ? <Check className="w-5 h-5" /> : <Calendar className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#5C11ED] dark:text-[#CEF818] uppercase tracking-wider">
                KnowIQ Daily #{todayPuzzleNumber}
              </p>
              <h2 className="text-sm sm:text-base font-bold text-[var(--kq-text)] truncate">
                {dailySolvedToday
                  ? todayDailyRecord
                    ? `Solved ${todayDailyRecord.correctCount}/${todayDailyRecord.results.length} · ${formatDailyElapsed(todayDailyRecord.elapsedMs)}`
                    : copy.todaysSpecialDone
                  : '5-puzzle global set · Same for everyone today'}
              </h2>
            </div>
          </div>

          {dailySolvedToday ? (
            <div className="flex items-center gap-2 self-start sm:self-center">
              {todayDailyRecord && (
                <div className="flex items-center gap-1">
                  {todayDailyRecord.results.map((res, idx) => (
                    <span
                      key={idx}
                      className={`w-5 h-5 rounded-md inline-block ${
                        res === 'clean'
                          ? 'bg-emerald-500'
                          : res === 'hinted'
                            ? 'bg-amber-400'
                            : 'bg-[var(--kq-surface-tint)] border border-[var(--kq-border)]'
                      }`}
                      title={`Q${idx + 1}: ${res}`}
                    />
                  ))}
                </div>
              )}
              {todayDailyRecord && (
                <button
                  onClick={() => {
                    const txt = buildDailyShareText(
                      todayDailyRecord,
                      streak.currentStreak,
                      skillIndex
                    );
                    void copyTextSafely(txt);
                    setCopiedDaily(true);
                    setTimeout(() => setCopiedDaily(false), 2000);
                  }}
                  className="min-h-[38px] px-3 rounded-xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
                >
                  {copiedDaily ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedDaily ? copy.copiedLabel : 'Copy Grid'}
                </button>
              )}
            </div>
          ) : (
            <button
              onClick={onStartDailySpecial}
              className="min-h-[42px] px-4 rounded-2xl bg-[#CEF818] hover:bg-[#b8e20e] text-[#1E0B5C] text-xs sm:text-sm font-bold shrink-0 self-start sm:self-center transition-colors"
            >
              Play Daily
            </button>
          )}
        </div>

        {dueReviewCount > 0 && (
          <button
            onClick={onStartMistakeReview}
            className="w-full min-h-[40px] px-3.5 rounded-2xl bg-[#5C11ED]/8 border border-[#5C11ED]/25 hover:bg-[#5C11ED]/14 text-xs font-bold text-[#5C11ED] dark:text-[#CEF818] flex items-center justify-between transition-colors"
          >
            <span className="flex items-center gap-2">
              <Target className="w-4 h-4 shrink-0" />
              <span>
                {copy.mistakeTuneUp} · {dueReviewCount} pattern{dueReviewCount === 1 ? '' : 's'} due
              </span>
            </span>
            <ChevronRight className="w-4 h-4 shrink-0" />
          </button>
        )}
      </section>

      {streak.currentStreak >= 2 && streak.todayTasksCompleted === 0 && (
        <section className="rounded-2xl bg-amber-500/10 border border-amber-500/30 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Flame className="w-5 h-5 text-[#FF6B00] fill-[#FF6B00] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--kq-text)]">
                Protect your {streak.currentStreak}-day streak
              </p>
              <p className="text-[11px] text-[var(--kq-muted)] truncate">
                Finish 1 quick stage today to keep your momentum alive.
              </p>
            </div>
          </div>
          <button
            onClick={() => onStartTask(currentChapter, nextPlayableTask, currentUnit.title)}
            className="min-h-[36px] px-3 rounded-xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white text-xs font-bold shrink-0 whitespace-nowrap"
          >
            Play Now
          </button>
        </section>
      )}

      {lockNotice && (
        <div className="rounded-2xl bg-[#1E0B5C] text-[#CEF818] px-4 py-2.5 text-xs font-bold text-center shadow-md">
          {lockNotice}
        </div>
      )}

      {/* 3. Uncluttered Interactive Learning Path */}
      <section className="py-1 flex flex-col items-center">
        <div className="w-full max-w-sm flex items-center justify-between px-2 mb-2">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-[var(--kq-text)] truncate">
              <span className="emoji-3d mr-1">{currentUnit.emoji}</span>
              {currentUnit.title}
            </h2>
            <p className="text-xs text-[var(--kq-muted)] truncate">
              {spec.subtitle} · World {overallPct}%
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              playFeedbackSound('unlock', soundEnabled, 1);
              setQuoTipIndex((prev) =>
                prev === null ? 0 : (prev + 1) % QUO_COMPANION_LINES.length
              );
            }}
            className="rounded-2xl p-1 hover:bg-[var(--kq-surface-tint)] transition-transform active:scale-95 shrink-0"
            title="Tap Quo for a mind-power tip"
            aria-label="Tap Quo companion for a tip"
          >
            <QuoMascot expression={quoExpression} size={44} />
          </button>
        </div>

        {quoTipIndex !== null && (
          <div className="w-full max-w-sm mb-3 px-3.5 py-2 rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] text-xs font-medium text-[var(--kq-text)] flex items-center justify-between gap-2 shadow-xs">
            <span>{QUO_COMPANION_LINES[quoTipIndex]}</span>
            <button
              type="button"
              onClick={() => setQuoTipIndex(null)}
              className="text-[var(--kq-muted)] hover:text-[var(--kq-text)] shrink-0"
              aria-label="Dismiss tip"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="relative w-full max-w-[300px] mx-auto" style={{ height: `${svgHeight + 52}px` }}>
          <ThemedPathRenderer
            pathTheme={spec.pathTheme}
            accentColorHex={spec.accentColorHex}
            themeMode={themeMode}
            coords={nodeCoords}
            segmentUnlocked={segmentUnlocked}
            svgHeight={svgHeight}
            landmarkEmojis={currentUnit.landmarkEmojis}
          />

          {currentUnit.tasks.map((task, idx) => {
            const rec = gameProgress.taskRecords[task.id];
            const stars = rec?.stars ?? 0;
            const completed = isTaskCompleted(task.id, gameProgress.taskRecords);
            const unlocked = isTaskPlayable(idx);
            const isNextActive = unlocked && !completed;
            const coord = nodeCoords[idx] ?? { x: 150, y: 38 + idx * rowStepPx };
            const isBoss = task.type === 'BOSS';
            const isMystery = task.type === 'MYSTERY';

            return (
              <div
                key={task.id}
                className="absolute -translate-x-1/2 -translate-y-6 flex flex-col items-center w-36 sm:w-40"
                style={{ left: `${(coord.x / 300) * 100}%`, top: `${coord.y}px` }}
              >
                <button
                  onClick={() => {
                    if (!unlocked) {
                      showLockedToast(copy.completePrevFirst);
                      return;
                    }
                    onStartTask(currentChapter, task, currentUnit.title);
                  }}
                  className={`relative w-14 h-14 sm:w-15 sm:h-15 rounded-full border-[3px] flex items-center justify-center transition-transform ${
                    !unlocked
                      ? 'bg-[var(--kq-surface-tint)] border-[var(--kq-border)] text-[var(--kq-muted)] cursor-not-allowed'
                      : isNextActive
                        ? 'node-3d border-[#CEF818] ring-4 ring-[#CEF818]/45 text-white hover:scale-105'
                        : 'node-3d border-[#CEF818] text-white hover:scale-105'
                  }`}
                  style={
                    unlocked
                      ? {
                          backgroundColor: completed
                            ? '#12B886'
                            : isBoss
                              ? '#EA580C'
                              : isMystery
                                ? '#7C3AED'
                                : spec.accentColorHex,
                        }
                      : undefined
                  }
                  aria-label={!unlocked ? `${task.skin} (Locked)` : task.skin}
                >
                  <span className={!unlocked ? 'opacity-65' : ''}>
                    <TaskNodeVisual task={task} className="w-6 h-6" />
                  </span>

                  {!unlocked ? (
                    <span
                      className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[var(--kq-surface)] border border-[var(--kq-border)] text-[var(--kq-muted)] flex items-center justify-center shadow-xs"
                      aria-hidden="true"
                    >
                      <Lock className="w-2.5 h-2.5" strokeWidth={2.5} />
                    </span>
                  ) : completed ? (
                    <span
                      className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#CEF818] border-2 border-[#12B886] text-[#1E0B5C] flex items-center justify-center shadow-xs"
                      aria-hidden="true"
                    >
                      <Check className="w-2.5 h-2.5" strokeWidth={3.2} />
                    </span>
                  ) : isNextActive ? (
                    <span
                      className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#CEF818] border-2 border-[#1E0B5C] text-[#1E0B5C] flex items-center justify-center shadow-xs"
                      aria-hidden="true"
                    >
                      <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                    </span>
                  ) : null}
                </button>

                <div
                  className={`mt-1.5 max-w-full px-2.5 py-1 rounded-xl border shadow-xs text-center ${
                    !unlocked
                      ? 'bg-[var(--kq-surface)]/80 border-[var(--kq-border)] opacity-80'
                      : 'bg-[var(--kq-surface)]/95 border-[var(--kq-border)]'
                  }`}
                >
                  <p className="text-xs font-bold text-[var(--kq-text)] leading-tight truncate tabular-nums">
                    {task.skin}
                  </p>
                  {completed && (
                    <div className="flex items-center justify-center gap-0.5 mt-0.5">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-3 h-3 ${
                            s <= stars ? 'text-[#FFB020] fill-[#FFB020]' : 'text-[var(--kq-border)]'
                          }`}
                        />
                      ))}
                      <span className="text-[10px] font-bold text-[var(--kq-muted)] ml-1 tabular-nums">
                        {stars}/3
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Guardian Finale Node */}
          {(() => {
            const gIdx = currentUnit.tasks.length;
            const gRec = gameProgress.taskRecords[currentChapter.guardianTask.id];
            const gStars = gRec?.stars ?? 0;
            const gCompleted = isTaskCompleted(
              currentChapter.guardianTask.id,
              gameProgress.taskRecords
            );
            const guardianUnlocked = isGuardianUnlocked(
              currentChapterIndex,
              CHAPTERS,
              gameProgress.taskRecords
            );
            const gCoord = nodeCoords[gIdx] ?? { x: 150, y: 38 + gIdx * rowStepPx };
            return (
              <div
                className="absolute -translate-x-1/2 -translate-y-6 flex flex-col items-center w-36 sm:w-44"
                style={{ left: `${(gCoord.x / 300) * 100}%`, top: `${gCoord.y}px` }}
              >
                <button
                  onClick={() => {
                    if (!guardianUnlocked) {
                      showLockedToast(
                        `Complete all ${currentChapter.units.length} units in ${spec.title} first (${chapterStats.unitsCompleted}/${currentChapter.units.length} done).`
                      );
                      return;
                    }
                    onStartTask(currentChapter, currentChapter.guardianTask, `${spec.title} Finale`);
                  }}
                  className={`relative w-15 h-15 sm:w-16 sm:h-16 rounded-full border-[3px] flex items-center justify-center text-2xl transition-transform ${
                    guardianUnlocked
                      ? 'node-3d bg-[#1E0B5C] text-[#CEF818] border-[#CEF818] hover:scale-105'
                      : 'bg-[var(--kq-surface-tint)] text-[var(--kq-muted)] border-[var(--kq-border)] cursor-not-allowed'
                  }`}
                  aria-label={
                    guardianUnlocked
                      ? currentChapter.guardianTask.skin
                      : `${currentChapter.guardianTask.skin} (Locked)`
                  }
                >
                  <span
                    className={`emoji-3d ${
                      guardianUnlocked ? '' : 'opacity-60 grayscale-[45%]'
                    }`}
                  >
                    {spec.guideEmoji}
                  </span>

                  {!guardianUnlocked ? (
                    <span
                      className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[var(--kq-surface)] border border-[var(--kq-border)] text-[var(--kq-muted)] flex items-center justify-center shadow-xs"
                      aria-hidden="true"
                    >
                      <Lock className="w-2.5 h-2.5" strokeWidth={2.5} />
                    </span>
                  ) : gCompleted ? (
                    <span
                      className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#CEF818] border-2 border-[#1E0B5C] text-[#1E0B5C] flex items-center justify-center shadow-xs"
                      aria-hidden="true"
                    >
                      <Check className="w-2.5 h-2.5" strokeWidth={3.2} />
                    </span>
                  ) : null}
                </button>
                <div
                  className={`mt-1.5 max-w-full px-2.5 py-1 rounded-xl border text-center ${
                    guardianUnlocked
                      ? 'bg-[#1E0B5C] text-white border-[#CEF818]/70'
                      : 'bg-[var(--kq-surface)]/80 text-[var(--kq-muted)] border-[var(--kq-border)]'
                  }`}
                >
                  <p className="text-[11px] font-bold truncate">{currentChapter.guardianTask.skin}</p>
                  {gCompleted && (
                    <div className="flex items-center justify-center gap-0.5 mt-0.5">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-3 h-3 ${
                            s <= gStars ? 'text-[#FFB020] fill-[#FFB020]' : 'text-white/30'
                          }`}
                        />
                      ))}
                      <span className="text-[10px] font-bold text-[#CEF818] ml-1 tabular-nums">
                        {gStars}/3
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      </section>

      {/* Scroll-Feed Native Ad (strictly below the World Map path fold) */}
      <NativeFeedAdCard placement="home_feed" isChildSafe={isChildSafe} />

      {/* 4. Compact 2-Column Daily Hub (Consolidates Streak, Week, Quests, Resources & Sparks Vault) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Streak + This Week + Daily Quests */}
        <div className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-[#FF6B00] flex items-center justify-center shrink-0">
                <Flame className="w-5 h-5 fill-current" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[var(--kq-text)] tabular-nums">
                  {streak.currentStreak}d {copy.streakLabel} · {weekCompletedCount}/7 {copy.thisWeek.toLowerCase()}
                </h3>
                <p className="text-[11px] text-[var(--kq-muted)] tabular-nums">
                  {todayXp} {copy.xpLabel} today · {streak.xp} total {copy.xpLabel}
                </p>
              </div>
            </div>
            <button
              onClick={onTogglePinWidget}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-colors ${
                streak.widgetPinned
                  ? 'bg-[#5C11ED] text-white border-[#5C11ED]'
                  : 'border-[var(--kq-border)] text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
              }`}
            >
              {streak.widgetPinned ? copy.pinnedLabel : copy.pinWidget}
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {weekDays.map((day) => (
              <div key={day.key} className="flex flex-col items-center gap-1">
                <span
                  className={`text-[11px] font-bold ${
                    day.isCompleted
                      ? 'text-[#FF6B00] dark:text-[#CEF818]'
                      : day.isToday
                        ? 'text-[#5C11ED] dark:text-[#CEF818]'
                        : 'text-[var(--kq-muted)]'
                  }`}
                >
                  {day.label}
                </span>
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold ${
                    day.isCompleted
                      ? 'bg-gradient-to-br from-[#FF8A00] to-[#FF4D00] border-2 border-[#CEF818] text-white shadow-xs'
                      : day.isToday
                        ? 'border-2 border-dashed border-[#5C11ED] dark:border-[#CEF818] bg-[#5C11ED]/10 text-[#5C11ED] dark:text-[#CEF818]'
                        : 'border border-[var(--kq-border)] bg-[var(--kq-bg)] text-[var(--kq-muted)] opacity-75'
                  }`}
                >
                  {day.isCompleted ? (
                    <Flame className="w-4 h-4 fill-white text-white" />
                  ) : (
                    <span className="tabular-nums">{day.dayNumber}</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Mind Rank Ladder Progress */}
          <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[var(--kq-text)] flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-[#FFB020]" />
                Rank {mindRank.tier}: {mindRank.title}
              </span>
              <span className="text-[#5C11ED] dark:text-[#CEF818] tabular-nums">
                {mindRank.nextTitle ? `${mindRank.xpToNext} XP to ${mindRank.nextTitle}` : 'Max Rank'}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${mindRank.progressPct}%`, backgroundColor: mindRank.accentHex }}
              />
            </div>
          </div>

          {/* Minimal Daily Quests + Mystery Chest */}
          <div className="pt-3 border-t border-[var(--kq-border)] space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[var(--kq-text)]">{copy.dailyQuests}</span>
              <span className="text-[#5C11ED] dark:text-[#CEF818] tabular-nums">
                {questSummary.quests.filter((q) => q.completed).length}/3
              </span>
            </div>

            <div className="rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] divide-y divide-[var(--kq-border)]">
              {questSummary.quests.map((q) => {
                const pct = Math.min(100, (q.progress / Math.max(1, q.target)) * 100);
                return (
                  <div key={q.id} className="px-3 py-2.5 flex items-center gap-3">
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                        q.completed
                          ? 'bg-emerald-500 text-white'
                          : 'border-2 border-[var(--kq-border)]'
                      }`}
                    >
                      {q.completed && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[var(--kq-text)] truncate">
                          {q.title}
                        </p>
                        {!q.claimed && !(q.completed && onClaimDailyQuest) && (
                          <span className="text-[11px] font-semibold text-[var(--kq-muted)] tabular-nums shrink-0">
                            {q.progress}/{q.target} · +{q.rewardSparks}
                          </span>
                        )}
                      </div>
                      <div className="h-1 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            q.completed ? 'bg-emerald-500' : 'bg-[#5C11ED]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    {q.claimed ? (
                      <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                        Done
                      </span>
                    ) : q.completed && onClaimDailyQuest ? (
                      <button
                        type="button"
                        onClick={() => onClaimDailyQuest(q.id, q.rewardSparks)}
                        className="min-h-[30px] px-2.5 rounded-lg bg-[#CEF818] hover:bg-[#b8e20e] text-[#1E0B5C] text-[11px] font-bold shrink-0 transition-colors whitespace-nowrap"
                      >
                        +{q.rewardSparks}
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {/* Minimal Daily Mystery Chest CTA */}
            <button
              type="button"
              disabled={!questSummary.chestReady}
              onClick={() => setShowChestModal(true)}
              className={`w-full min-h-[40px] px-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-2 transition-colors ${
                questSummary.chestReady
                  ? 'bg-[#5C11ED] hover:bg-[#3A0AA8] border-[#5C11ED] text-white cursor-pointer'
                  : questSummary.chestOpened
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300 cursor-default'
                    : 'bg-[var(--kq-bg)] border-[var(--kq-border)] text-[var(--kq-muted)] cursor-not-allowed'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Gift className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {questSummary.chestOpened
                    ? 'Mystery Chest Opened'
                    : questSummary.chestReady
                      ? 'Open Mystery Chest'
                      : 'Mystery Chest · +20 Sparks'}
                </span>
              </span>
              {questSummary.chestReady ? (
                <span className="text-[#CEF818] whitespace-nowrap shrink-0">Claim →</span>
              ) : questSummary.chestOpened ? (
                <Check className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <span className="tabular-nums text-[11px] shrink-0">
                  {questSummary.quests.filter((q) => q.completed).length}/3
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Right: Resources, Sparks Vault & Quick Actions */}
        <div className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-5 space-y-3.5 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-bold text-[var(--kq-text)] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#FFB020]" /> {copy.sparksPowerUps}
              </h3>
              <span className="px-2.5 py-1 rounded-xl bg-[var(--kq-surface-tint)] text-xs font-bold text-[#5C11ED] dark:text-[#CEF818] tabular-nums">
                {gameProgress.sparks} Sparks
              </span>
            </div>

            {/* Compact Hearts & Hints Row */}
            <div className="grid grid-cols-2 gap-2">
              <div className="px-3 py-2 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center justify-between gap-1.5">
                <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--kq-text)] tabular-nums">
                  <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 shrink-0" />
                  {unlimitedHeartsActive ? '∞' : `${resources.heartsRemaining}/5`}
                </span>
                <span className="text-[10px] font-semibold text-[var(--kq-muted)] tabular-nums truncate">
                  {unlimitedHeartsActive
                    ? copy.activeLabel
                    : resources.heartsRemaining < 5
                      ? formatCountdown(resources.heartRefillAtMs, nowMs)
                      : copy.fullLabel}
                </span>
              </div>

              <div className="px-3 py-2 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center justify-between gap-1.5">
                <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--kq-text)] tabular-nums">
                  <Lightbulb className="w-3.5 h-3.5 text-[#FFB020] shrink-0" />
                  {unlimitedHintsActive ? '∞' : `${resources.hintsRemaining}/3`}
                </span>
                <span className="text-[10px] font-semibold text-[var(--kq-muted)] tabular-nums truncate">
                  {unlimitedHintsActive
                    ? copy.activeLabel
                    : resources.hintsRemaining < 3
                      ? formatCountdown(resources.hintRefillAtMs, nowMs)
                      : copy.fullLabel}
                </span>
              </div>
            </div>

            {/* 3 Power-Up Buttons */}
            <div className="grid grid-cols-3 gap-2">
              <button
                disabled={gameProgress.sparks < 15 || doubleXpActive}
                onClick={() => onBuyPowerUp('double_xp')}
                className="p-2.5 rounded-2xl border border-[var(--kq-border)] bg-[var(--kq-bg)] hover:border-[#5C11ED] disabled:opacity-50 text-left space-y-1"
              >
                <p className="text-xs font-bold text-[var(--kq-text)] flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 text-[#5C11ED] dark:text-[#CEF818] shrink-0" /> 2× XP
                </p>
                <p className="text-[11px] font-bold text-[#5C11ED] dark:text-[#CEF818] tabular-nums">
                  {doubleXpActive && gameProgress.doubleXpUntilMs
                    ? formatCountdown(gameProgress.doubleXpUntilMs, nowMs)
                    : '15 Sparks'}
                </p>
              </button>

              <button
                disabled={gameProgress.sparks < 20 || gameProgress.streakFreezes >= 2}
                onClick={() => onBuyPowerUp('streak_freeze')}
                className="p-2.5 rounded-2xl border border-[var(--kq-border)] bg-[var(--kq-bg)] hover:border-[#5C11ED] disabled:opacity-50 text-left space-y-1"
              >
                <p className="text-xs font-bold text-[var(--kq-text)] flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5 text-sky-500 shrink-0" /> Freeze ({gameProgress.streakFreezes}/2)
                </p>
                <p className="text-[11px] font-bold text-[#5C11ED] dark:text-[#CEF818] tabular-nums">
                  20 Sparks
                </p>
              </button>

              <button
                disabled={gameProgress.sparks < 10 || resources.heartsRemaining >= 5}
                onClick={() => onBuyPowerUp('heart_refill')}
                className="p-2.5 rounded-2xl border border-[var(--kq-border)] bg-[var(--kq-bg)] hover:border-[#5C11ED] disabled:opacity-50 text-left space-y-1"
              >
                <p className="text-xs font-bold text-[var(--kq-text)] flex items-center gap-1">
                  <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 shrink-0" /> +1 Heart
                </p>
                <p className="text-[11px] font-bold text-[#5C11ED] dark:text-[#CEF818] tabular-nums">
                  10 Sparks
                </p>
              </button>
            </div>

            {/* Opt-In Rewarded Ad Boosts (Hidden in Under-13 Safe Explorer Mode) */}
            {!isChildSafe && (onWatchAdForSparks || onWatchAdForHeart || onWatchAdForStreakFreeze) && (
              <div className="pt-2 border-t border-[var(--kq-border)] space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-[var(--kq-muted)] flex items-center gap-1.5">
                    <PlayCircle className="w-3.5 h-3.5 text-[#5C11ED] dark:text-[#CEF818]" />
                    Free Boosts (Watch Ad)
                  </span>
                  <span className="text-[var(--kq-muted)] tabular-nums">
                    {rewardedAdsRemaining} left today
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {onWatchAdForSparks && (
                    <button
                      type="button"
                      disabled={adBusy || rewardedAdsRemaining <= 0}
                      onClick={async () => {
                        setAdBusy(true);
                        try {
                          await onWatchAdForSparks();
                        } finally {
                          setAdBusy(false);
                        }
                      }}
                      className="min-h-[38px] px-3 rounded-xl bg-[var(--kq-bg)] border border-[#5C11ED]/30 hover:border-[#5C11ED] disabled:opacity-45 text-xs font-bold text-[var(--kq-text)] flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#FFB020] shrink-0" />
                      <span>+10 Sparks</span>
                    </button>
                  )}

                  {!unlimitedHeartsActive && resources.heartsRemaining < 5 && onWatchAdForHeart ? (
                    <button
                      type="button"
                      disabled={adBusy || rewardedAdsRemaining <= 0}
                      onClick={async () => {
                        setAdBusy(true);
                        try {
                          await onWatchAdForHeart();
                        } finally {
                          setAdBusy(false);
                        }
                      }}
                      className="min-h-[38px] px-3 rounded-xl bg-[var(--kq-bg)] border border-rose-500/35 hover:border-rose-500 disabled:opacity-45 text-xs font-bold text-[var(--kq-text)] flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 shrink-0" />
                      <span>+1 Heart</span>
                    </button>
                  ) : onWatchAdForStreakFreeze ? (
                    <button
                      type="button"
                      disabled={adBusy || rewardedAdsRemaining <= 0 || gameProgress.streakFreezes >= 2}
                      onClick={async () => {
                        setAdBusy(true);
                        try {
                          await onWatchAdForStreakFreeze();
                        } finally {
                          setAdBusy(false);
                        }
                      }}
                      className="min-h-[38px] px-3 rounded-xl bg-[var(--kq-bg)] border border-sky-500/35 hover:border-sky-500 disabled:opacity-45 text-xs font-bold text-[var(--kq-text)] flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Shield className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                      <span>Streak Freeze</span>
                    </button>
                  ) : null}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 pt-2 border-t border-[var(--kq-border)]">
            <button
              onClick={onStartDailyChallenge}
              className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white font-bold text-xs transition-colors"
            >
              {copy.dailyBlitz}
            </button>
            {nextChapter && (
              <button
                onClick={() => onSelectChapterUnit(nextChapter.spec.id, 0)}
                className="flex-1 min-h-[40px] px-3 rounded-xl border border-[var(--kq-border)] bg-[var(--kq-bg)] hover:border-[#5C11ED] text-[var(--kq-text)] font-bold text-xs flex items-center justify-center gap-1.5 truncate"
              >
                <span className="truncate">
                  Next: Ch.{nextChapter.spec.number}
                </span>
                <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Chapter & Unit Switch Modal */}
      {showSwitchModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={copy.chaptersBtn}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSwitchModal(false);
          }}
        >
          <div className="w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[var(--kq-text)]">
                  {copy.chaptersBtn}
                </h2>
                <p className="text-xs text-[var(--kq-muted)]">
                  Explore any of the 12 worlds · Tasks unlock sequentially inside each unit
                </p>
              </div>
              <button
                onClick={() => setShowSwitchModal(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[var(--kq-muted)] hover:bg-[var(--kq-surface-tint)]"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              {CHAPTERS.map((ch) => {
                const isSelected = ch.spec.id === currentChapter.spec.id;
                const stats = getChapterStats(ch, gameProgress.taskRecords);

                return (
                  <button
                    key={ch.spec.id}
                    onClick={() => {
                      setShowSwitchModal(false);
                      onSelectChapterUnit(ch.spec.id, 0);
                    }}
                    className={`w-full px-3.5 py-2.5 rounded-2xl border-2 text-left flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'border-[#5C11ED] bg-[#5C11ED] text-white'
                        : 'border-[var(--kq-border)] bg-[var(--kq-bg)] text-[var(--kq-text)] hover:border-[#5C11ED]/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="emoji-3d text-lg shrink-0">{ch.spec.guideEmoji}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">
                          Ch.{ch.spec.number} {ch.spec.title}
                        </p>
                        <p
                          className={`text-xs truncate ${
                            isSelected ? 'text-white/85' : 'text-[var(--kq-muted)]'
                          }`}
                        >
                          {`${ch.spec.planetName} · ${stats.pct}% · ${ch.units.length} units`}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold tabular-nums shrink-0 flex items-center gap-1">
                      {isSelected ? <Check className="w-4 h-4" /> : `${stats.pct}%`}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2 pt-2 border-t border-[var(--kq-border)]">
              <p className="text-xs font-bold text-[var(--kq-muted)]">
                Units in {currentChapter.spec.title} ({currentChapter.units.length} sub-themes)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {currentChapter.units.map((u, idx) => {
                  const active = idx === safeUnitIdx;
                  const uStats = getUnitStats(u, gameProgress.taskRecords);

                  return (
                    <button
                      key={u.id}
                      onClick={() => {
                        setShowSwitchModal(false);
                        onSelectChapterUnit(currentChapter.spec.id, idx);
                      }}
                      className={`px-3 py-2.5 rounded-xl border text-left text-xs font-bold flex items-center justify-between gap-2 transition-colors ${
                        active
                          ? 'border-[#5C11ED] bg-[#5C11ED]/15 text-[#5C11ED] dark:text-[#CEF818]'
                          : 'border-[var(--kq-border)] bg-[var(--kq-bg)] text-[var(--kq-text)] hover:border-[#5C11ED]/60'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="emoji-3d shrink-0">{u.emoji}</span>
                        <span className="truncate">
                          Unit {idx + 1}: {u.title}
                        </span>
                      </span>
                      <span className="tabular-nums text-[11px] shrink-0">{uStats.pct}%</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
