import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Flame,
  Gift,
  Heart,
  Keyboard,
  Lightbulb,
  PlayCircle,
  RotateCcw,
  Share2,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  Timer,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  ActiveSessionConfig,
  AppLanguage,
  AvatarRecipe,
  COGNITIVE_AREAS,
  CompetitionParticipant,
  DailyPuzzleCellResult,
  QuestionItem,
  ResourceTimerState,
} from '../types/knowiq';
import { getCopyDeck } from '../data/i18n';
import { QuoMascot, QuoSpeechBubble } from '../components/QuoMascot';
import { QuestionAnswerState, QuestionInteractiveArea } from '../components/QuestionVisuals';
import { ShareStoryModal } from '../components/ShareStoryModal';
import { FireworksCanvas } from '../components/FireworksCanvas';
import { starsForPerformance } from '../engine/eloEngine';
import { buildDailyShareText, getLocalDateKey } from '../engine/dailyPuzzle';
import { playFeedbackSound } from '../utils/feedbackAudio';
import { copyTextSafely } from '../utils/clipboard';

export interface QuestionAttemptOutcome {
  item: QuestionItem;
  correct: boolean;
  timeTakenMs: number;
  hintsUsed: number;
  userAnswerText: string;
  correctAnswerText: string;
}

export interface SessionCompletionPayload {
  config: ActiveSessionConfig;
  outcomes: QuestionAttemptOutcome[];
  correctCount: number;
  starsEarned: number;
  xpEarned: number;
  sparksEarned: number;
  specialRewardLabel?: string;
  unlockedDoubleXp?: boolean;
  elapsedMs: number;
  bestCombo: number;
  wonCompetition?: boolean;
  bossDefeated?: boolean;
  overdriveHits?: number;
}

const EMPTY_ANSWER: QuestionAnswerState = {
  selectedMcqIndex: null,
  selectedGridIndices: [],
  selectedOrderList: [],
  selectedPairs: {},
  selectedBalanceChips: [],
  logicGridMarks: {},
  selectedPathTarget: null,
  selectedGroupIndices: [],
};

const APP_TIPS_BY_AREA: Record<string, string> = {
  verbal: 'Check relationships and word roots before picking option A–E.',
  fluid: 'Scan rows left-to-right, then columns top-to-bottom.',
  working_memory: 'Group sequence items into pairs before reversing.',
  processing_speed: 'Scan row-by-row for accuracy + Speed Bonus XP.',
  visual_spatial: 'Track one corner landmark when rotating shapes.',
  quantitative: 'Check differences and break multi-step arithmetic into chunks.',
  crystallized: 'Eliminate impossible options first before using a Hint.',
  short_term: 'Picture highlighted tiles as a shape or letter during the flash.',
  long_term: 'Lock clear matches first so remaining pairs fall into place.',
  logic: 'Test your rule against every clue, not just the first two.',
  creativity: 'Step past the obvious assumption and check literal twists.',
  family_relations: 'Trace one generation up or down at a time.',
  social_iq: 'Choose empathy, clarity, and shared goals over rushed reactions.',
};

export function formatCountdown(targetMs: number | null, nowMs: number): string {
  if (!targetMs || targetMs <= nowMs) return 'Ready';
  const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
}

export function formatDurationShort(ms: number): string {
  const sec = Math.max(1, Math.round(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export const SessionScreen: React.FC<{
  config: ActiveSessionConfig;
  language: AppLanguage;
  nickname: string;
  avatarRecipe: AvatarRecipe;
  streakDays: number;
  inviteCode: string;
  iqIndex?: number;
  knowledgeLevel?: number;
  tasksCompleted?: number;
  calibrationLabel?: string;
  topSkill?: string;
  percentileLabel?: string;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  isChildSafe?: boolean;
  reducedMotion?: boolean;
  resources: ResourceTimerState;
  unlimitedHintsActive: boolean;
  unlimitedHeartsActive: boolean;
  doubleXpActive: boolean;
  rewardedAdsRemaining?: number;
  onConsumeHint: () => boolean;
  onConsumeHeart: () => void;
  onWatchAdForHeart?: () => Promise<boolean>;
  onWatchAdForHint?: () => Promise<boolean>;
  onWatchAdDoubleRewards?: () => Promise<boolean>;
  onFinish: (payload: SessionCompletionPayload) => void;
  onRetryMissed?: (missedItems: QuestionItem[], summary: SessionCompletionPayload) => void;
  onExit: () => void;
}> = ({
  config,
  language,
  nickname,
  avatarRecipe,
  streakDays,
  inviteCode,
  iqIndex,
  knowledgeLevel,
  tasksCompleted,
  calibrationLabel,
  topSkill,
  percentileLabel,
  soundEnabled = true,
  onToggleSound,
  isChildSafe = false,
  reducedMotion = false,
  resources,
  unlimitedHintsActive,
  unlimitedHeartsActive,
  doubleXpActive,
  rewardedAdsRemaining = 0,
  onConsumeHint,
  onConsumeHeart,
  onWatchAdForHeart,
  onWatchAdForHint,
  onWatchAdDoubleRewards,
  onFinish,
  onRetryMissed,
  onExit,
}) => {
  const copy = getCopyDeck(language);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<QuestionAnswerState>(EMPTY_ANSWER);
  const [hintsShown, setHintsShown] = useState(0);
  const [totalHints, setTotalHints] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [overdriveHits, setOverdriveHits] = useState(0);
  const [consecutiveMisses, setConsecutiveMisses] = useState(0);
  const [floatingPopup, setFloatingPopup] = useState<{ id: number; text: string; tone: 'emerald' | 'overdrive' } | null>(null);
  const [bossShakeKey, setBossShakeKey] = useState(0);
  const [memoryFlashVisible, setMemoryFlashVisible] = useState(false);
  const [memoryFlashProgress, setMemoryFlashProgress] = useState(100);
  const [memoryPeeksRemaining, setMemoryPeeksRemaining] = useState(1);
  const [hintEmptyNotice, setHintEmptyNotice] = useState(false);
  const [nowMs, setNowMs] = useState(Date.now());
  const [showShareModal, setShowShareModal] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [copiedDailyGrid, setCopiedDailyGrid] = useState(false);
  const [adBusy, setAdBusy] = useState(false);
  const [doubledRewardsViaAd, setDoubledRewardsViaAd] = useState(false);

  const [feedback, setFeedback] = useState<{
    correct: boolean;
    title: string;
    correctAnswerText: string;
    steps: string[];
    skillBoostLabel?: string;
  } | null>(null);

  const [outcomes, setOutcomes] = useState<QuestionAttemptOutcome[]>([]);
  const [summary, setSummary] = useState<SessionCompletionPayload | null>(null);
  const [competitors, setCompetitors] = useState<CompetitionParticipant[]>(
    () => config.competitionRoom?.participants ?? []
  );

  const sessionStartRef = useRef(Date.now());
  const qStartRef = useRef(Date.now());
  const flashIntervalRef = useRef<number | null>(null);
  const question = config.questions[index];
  const isCompetition = config.mode === 'COMPETITION';
  const isBossStage = config.taskType === 'BOSS' || config.taskType === 'GUARDIAN';
  const bossTotalShields = isBossStage ? Math.max(3, Math.ceil(config.questions.length * 0.7)) : 0;
  const bossHitsLanded = outcomes.filter((o) => o.correct).length;
  const bossShieldsLeft = Math.max(0, bossTotalShields - bossHitsLanded);
  const isOverdrive = combo >= 3;
  const isSpecialTask =
    config.taskType === 'MYSTERY' || config.taskType === 'BOSS' || config.taskType === 'GUARDIAN';

  const clearFlashTimers = useCallback(() => {
    if (flashIntervalRef.current !== null) {
      window.clearInterval(flashIntervalRef.current);
      flashIntervalRef.current = null;
    }
  }, []);

  const startMemoryFlash = useCallback(
    (durationMs: number) => {
      clearFlashTimers();
      setMemoryFlashVisible(true);
      setMemoryFlashProgress(100);
      const started = Date.now();
      flashIntervalRef.current = window.setInterval(() => {
        const elapsed = Date.now() - started;
        const pct = Math.max(0, 100 - (elapsed / durationMs) * 100);
        setMemoryFlashProgress(pct);
        if (elapsed >= durationMs) {
          clearFlashTimers();
          setMemoryFlashVisible(false);
          setMemoryFlashProgress(0);
        }
      }, 50);
    },
    [clearFlashTimers]
  );

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setAnswer(EMPTY_ANSWER);
    setHintsShown(0);
    setHintEmptyNotice(false);
    setFeedback(null);
    setMemoryPeeksRemaining(1);
    qStartRef.current = Date.now();
    if (question?.type === 'MEMORY_GRID' && question.visualPayload?.kind === 'MemoryGrid') {
      startMemoryFlash(question.visualPayload.flashMillis);
    } else {
      clearFlashTimers();
      setMemoryFlashVisible(false);
    }
    return () => clearFlashTimers();
  }, [index, question, startMemoryFlash, clearFlashTimers]);

  const outOfHearts = !isCompetition && !unlimitedHeartsActive && resources.heartsRemaining <= 0;

  const canCheck = (() => {
    if (!question || feedback || outOfHearts) return false;
    if (question.type === 'BALANCE_SCALE' && question.visualPayload?.kind === 'BalanceScale') {
      return answer.selectedBalanceChips.length > 0;
    }
    if (question.type === 'LOGIC_DEDUCTION' && question.visualPayload?.kind === 'LogicDeduction') {
      const yesCount = Object.values(answer.logicGridMarks).filter((v) => v === 'yes').length;
      return yesCount === question.visualPayload.rowLabels.length;
    }
    if (question.type === 'PATH_TRACE' && question.visualPayload?.kind === 'PathTrace') {
      return answer.selectedPathTarget !== null;
    }
    if (question.type === 'GROUP_SORT' && question.visualPayload?.kind === 'GroupSort') {
      return answer.selectedGroupIndices.length === question.visualPayload.pickCount;
    }
    if (question.type === 'MEMORY_GRID' || question.type === 'SYMBOL_SEARCH') {
      return !memoryFlashVisible && answer.selectedGridIndices.length > 0;
    }
    if (question.type === 'ORDER_SEQUENCE' && question.visualPayload?.kind === 'Sequence') {
      return answer.selectedOrderList.length === question.visualPayload.expectedOrder.length;
    }
    if (question.type === 'PAIRS_MATCH' && question.visualPayload?.kind === 'Pairs') {
      return Object.keys(answer.selectedPairs).length === question.visualPayload.leftItems.length;
    }
    return answer.selectedMcqIndex !== null;
  })();

  const handleUseHint = useCallback(() => {
    if (!question || feedback || hintsShown >= question.hints.length) return;
    const ok = onConsumeHint();
    if (!ok) {
      setHintEmptyNotice(true);
      return;
    }
    setHintEmptyNotice(false);
    setHintsShown((h) => h + 1);
    setTotalHints((t) => t + 1);
  }, [question, feedback, hintsShown, onConsumeHint]);

  const handleCheck = useCallback(() => {
    if (!question || !canCheck) return;
    const elapsed = Date.now() - qStartRef.current;
    let correct = false;
    let userAnswerText = '';
    let correctAnswerText = '';

    const payload = question.visualPayload;
    if (question.type === 'BALANCE_SCALE' && payload?.kind === 'BalanceScale') {
      const addedWeight = answer.selectedBalanceChips.reduce(
        (sum, idx) => sum + (payload.weightChips[idx] ?? 0),
        0
      );
      const rightTotal = payload.rightBaseWeight + addedWeight;
      correct = rightTotal === payload.leftTargetWeight;
      userAnswerText = `${rightTotal} (${payload.rightBaseWeight} + ${addedWeight})`;
      correctAnswerText = `${payload.leftTargetWeight}`;
    } else if (question.type === 'LOGIC_DEDUCTION' && payload?.kind === 'LogicDeduction') {
      const yesEntries = Object.entries(answer.logicGridMarks).filter(([, v]) => v === 'yes');
      correct =
        yesEntries.length === payload.rowLabels.length &&
        payload.solutionRowToCol.every(
          (colIdx, rowIdx) => answer.logicGridMarks[`${rowIdx}_${colIdx}`] === 'yes'
        );
      userAnswerText = yesEntries
        .map(([k]) => {
          const [r, c] = k.split('_').map(Number);
          return `${payload.rowLabels[r]}→${payload.colLabels[c]}`;
        })
        .join(', ');
      correctAnswerText = payload.solutionRowToCol
        .map((c, r) => `${payload.rowLabels[r]}→${payload.colLabels[c]}`)
        .join(', ');
    } else if (question.type === 'PATH_TRACE' && payload?.kind === 'PathTrace') {
      correct = answer.selectedPathTarget === payload.targetIndex;
      const uRow =
        answer.selectedPathTarget !== null
          ? Math.floor(answer.selectedPathTarget / payload.gridSize) + 1
          : 0;
      const uCol =
        answer.selectedPathTarget !== null ? (answer.selectedPathTarget % payload.gridSize) + 1 : 0;
      const tRow = Math.floor(payload.targetIndex / payload.gridSize) + 1;
      const tCol = (payload.targetIndex % payload.gridSize) + 1;
      userAnswerText = `R${uRow}, C${uCol}`;
      correctAnswerText = `Row ${tRow}, Col ${tCol}`;
    } else if (question.type === 'GROUP_SORT' && payload?.kind === 'GroupSort') {
      const sortedUser = [...answer.selectedGroupIndices].sort((a, b) => a - b).join(',');
      const sortedExpected = [...payload.correctIndices].sort((a, b) => a - b).join(',');
      correct = sortedUser === sortedExpected;
      userAnswerText = answer.selectedGroupIndices.map((i) => payload.tiles[i]).join(', ');
      correctAnswerText = `${payload.groupTitle} (${payload.correctIndices.map((i) => payload.tiles[i]).join(' · ')})`;
    } else if (question.type === 'MEMORY_GRID' && payload?.kind === 'MemoryGrid') {
      const sortedUser = [...answer.selectedGridIndices].sort((a, b) => a - b).join(',');
      const sortedExpected = [...payload.highlightedCells].sort((a, b) => a - b).join(',');
      correct = sortedUser === sortedExpected;
      userAnswerText = sortedUser || 'none';
      correctAnswerText = payload.highlightedCells.map((i) => `#${i + 1}`).join(', ');
    } else if (question.type === 'SYMBOL_SEARCH' && payload?.kind === 'SymbolSearch') {
      const sortedUser = [...answer.selectedGridIndices].sort((a, b) => a - b).join(',');
      const sortedExpected = [...payload.targetIndices].sort((a, b) => a - b).join(',');
      correct = sortedUser === sortedExpected;
      userAnswerText = sortedUser || 'none';
      correctAnswerText = `${payload.targetIndices.length} × ${payload.targetSymbol}`;
    } else if (question.type === 'ORDER_SEQUENCE' && payload?.kind === 'Sequence') {
      correct = answer.selectedOrderList.join(',') === payload.expectedOrder.join(',');
      userAnswerText = answer.selectedOrderList.join(' → ');
      correctAnswerText = payload.expectedOrder.join(' → ');
    } else if (question.type === 'PAIRS_MATCH' && payload?.kind === 'Pairs') {
      correct = Object.entries(payload.correctPairs).every(
        ([k, v]) => answer.selectedPairs[Number(k)] === v
      );
      userAnswerText = Object.entries(answer.selectedPairs)
        .map(([k, v]) => `${payload.leftItems[Number(k)]}→${payload.rightItems[v]}`)
        .join(', ');
      correctAnswerText = Object.entries(payload.correctPairs)
        .map(([k, v]) => `${payload.leftItems[Number(k)]}→${payload.rightItems[v]}`)
        .join(', ');
    } else {
      correct = answer.selectedMcqIndex === question.correctIndex;
      userAnswerText =
        answer.selectedMcqIndex !== null ? question.options[answer.selectedMcqIndex] ?? '' : '';
      correctAnswerText = question.options[question.correctIndex] ?? '';
    }

    if (!correct && !isCompetition) {
      onConsumeHeart();
    }

    const nextCombo = correct ? combo + 1 : 0;
    const enteredOverdrive = correct && nextCombo >= 3;
    setCombo(nextCombo);
    setBestCombo((b) => Math.max(b, nextCombo));
    if (enteredOverdrive) {
      setOverdriveHits((h) => h + 1);
    }
    setConsecutiveMisses((m) => (correct ? 0 : m + 1));

    const areaShort =
      COGNITIVE_AREAS.find((a) => a.id === question.area)?.shortTitle ?? question.area;
    const estSkillGain = correct ? 8 + question.difficultyLevel * 2 + (enteredOverdrive ? 3 : 0) : 0;
    const estXpPop = correct ? (enteredOverdrive ? 8 : 5) : 0;

    if (correct) {
      if (isBossStage) {
        setBossShakeKey((k) => k + 1);
        playFeedbackSound('bossHit', soundEnabled, nextCombo);
      } else if (nextCombo === 3) {
        playFeedbackSound('fever', soundEnabled, nextCombo);
      } else {
        playFeedbackSound('correct', soundEnabled, nextCombo);
      }
      const popText = isBossStage
        ? `Shield Cracked! +${estXpPop} XP · ${areaShort} +${estSkillGain}`
        : enteredOverdrive
          ? `Overdrive ${nextCombo}× · +${estXpPop} XP`
          : `+${estXpPop} XP · ${areaShort} +${estSkillGain}`;
      const popId = Date.now();
      setFloatingPopup({ id: popId, text: popText, tone: enteredOverdrive || isBossStage ? 'overdrive' : 'emerald' });
      window.setTimeout(() => {
        setFloatingPopup((cur) => (cur?.id === popId ? null : cur));
      }, 1200);
    } else {
      playFeedbackSound('wrong', soundEnabled, nextCombo);
    }

    if (isCompetition) {
      setCompetitors((prev) =>
        prev.map((p, idx) => {
          if (p.isSelf) {
            const speedBonus = correct ? Math.max(10, Math.round(45 - elapsed / 400)) : 0;
            return {
              ...p,
              answeredCount: index + 1,
              correctCount: p.correctCount + (correct ? 1 : 0),
              score: p.score + (correct ? 100 + speedBonus : 0),
              finished: index + 1 >= config.questions.length,
              elapsedMs: Date.now() - sessionStartRef.current,
            };
          }
          const hit = (index + idx * 3 + p.name.length) % 5 !== 0;
          const peerSpeed = hit ? 15 + ((idx * 7 + index * 5) % 25) : 0;
          return {
            ...p,
            answeredCount: index + 1,
            correctCount: p.correctCount + (hit ? 1 : 0),
            score: p.score + (hit ? 100 + peerSpeed : 0),
            finished: index + 1 >= config.questions.length,
          };
        })
      );
    }

    setOutcomes((prev) => [
      ...prev,
      {
        item: question,
        correct,
        timeTakenMs: elapsed,
        hintsUsed: hintsShown,
        userAnswerText,
        correctAnswerText,
      },
    ]);

    setFeedback({
      correct,
      title: correct ? copy.rightAnswerTitle : copy.wrongAnswerTitle,
      correctAnswerText,
      steps: question.explanationSteps,
      skillBoostLabel: correct
        ? `${areaShort} +${estSkillGain} · +${estXpPop} XP${enteredOverdrive ? ' (Overdrive)' : ''}`
        : undefined,
    });
  }, [
    question,
    canCheck,
    answer,
    isCompetition,
    isBossStage,
    onConsumeHeart,
    combo,
    soundEnabled,
    index,
    config.questions.length,
    hintsShown,
    copy.rightAnswerTitle,
    copy.wrongAnswerTitle,
  ]);

  const handleNext = useCallback(() => {
    if (index < config.questions.length - 1) {
      setIndex((i) => i + 1);
    } else {
      const elapsedMs = Date.now() - sessionStartRef.current;
      const correctCount = outcomes.filter((o) => o.correct).length;
      const stars = starsForPerformance(
        correctCount,
        config.questions.length,
        elapsedMs,
        totalHints,
        bestCombo
      );

      const avgSec = elapsedMs / Math.max(1, config.questions.length) / 1000;
      const speedBonusXp = avgSec <= 12 && correctCount >= 3 ? 10 : avgSec <= 18 ? 5 : 0;
      const specialBonusXp = isSpecialTask ? 10 : 0;
      const overdriveBonusXp = overdriveHits * 3;
      const baseXp = 15 + correctCount * 5 + speedBonusXp + specialBonusXp + overdriveBonusXp;
      const xpEarned = doubleXpActive ? baseXp * 2 : baseXp;
      const bossDefeated = isBossStage && correctCount >= bossTotalShields;

      const sparksEarned =
        stars +
        (config.taskType === 'MYSTERY' ? 8 : config.taskType === 'BOSS' ? 6 : 2) +
        (config.taskType === 'GUARDIAN' ? 12 : 0);

      const unlockedDoubleXp = config.taskType === 'MYSTERY' || config.taskType === 'GUARDIAN';
      const specialRewardLabel =
        config.taskType === 'MYSTERY'
          ? 'Mystery Chest: +8 Sparks & 15m 2× XP Boost'
          : config.taskType === 'GUARDIAN'
            ? bossDefeated
              ? 'Guardian Defeated: +12 Sparks & 15m 2× XP Boost'
              : 'Chapter Crown Attempt: +12 Sparks'
            : config.taskType === 'BOSS'
              ? bossDefeated
                ? 'Boss Shield Shattered: +6 Bonus Sparks'
                : 'Boss Bonus: +6 Sparks'
              : overdriveBonusXp > 0
                ? `Mind Overdrive Bonus: +${overdriveBonusXp} XP`
                : speedBonusXp >= 10
                  ? 'Fast Pace Bonus: +10 XP'
                  : undefined;

      const ranked = [...competitors].sort((a, b) => b.score - a.score);
      const wonCompetition = isCompetition && ranked[0]?.isSelf === true;

      playFeedbackSound('celebrate', soundEnabled);

      setSummary({
        config,
        outcomes,
        correctCount,
        starsEarned: stars,
        xpEarned,
        sparksEarned,
        specialRewardLabel,
        unlockedDoubleXp,
        elapsedMs,
        bestCombo,
        wonCompetition,
        bossDefeated,
        overdriveHits,
      });
    }
  }, [
    index,
    config,
    outcomes,
    totalHints,
    bestCombo,
    overdriveHits,
    isSpecialTask,
    isBossStage,
    bossTotalShields,
    doubleXpActive,
    competitors,
    isCompetition,
    soundEnabled,
  ]);

  const requestExit = useCallback(() => {
    if (index === 0 && outcomes.length === 0 && !feedback) {
      onExit();
    } else {
      setShowExitConfirm(true);
    }
  }, [index, outcomes.length, feedback, onExit]);

  // Desktop keyboard shortcuts (1-5 / A-E select, Enter check/continue, H hint, Escape exit modal)
  useEffect(() => {
    if (summary || showShareModal) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        e.preventDefault();
        if (showExitConfirm) setShowExitConfirm(false);
        else requestExit();
        return;
      }

      if (showExitConfirm || outOfHearts || !question) return;

      if (e.key === 'Enter') {
        e.preventDefault();
        if (feedback) handleNext();
        else if (canCheck) handleCheck();
        return;
      }

      if ((e.key === 'h' || e.key === 'H') && !feedback) {
        e.preventDefault();
        handleUseHint();
        return;
      }

      if (
        question.type === 'ORDER_SEQUENCE' &&
        question.visualPayload?.kind === 'Sequence' &&
        !feedback
      ) {
        if (e.key === 'Backspace') {
          e.preventDefault();
          setAnswer((prev) => ({
            ...prev,
            selectedOrderList: prev.selectedOrderList.slice(0, -1),
          }));
          return;
        }
        const seqItems = question.visualPayload.itemsToOrder;
        if (seqItems.includes(e.key)) {
          e.preventDefault();
          setAnswer((prev) =>
            prev.selectedOrderList.includes(e.key)
              ? prev
              : { ...prev, selectedOrderList: [...prev.selectedOrderList, e.key] }
          );
          return;
        }
      }

      const isSinglePick =
        question.type === 'MULTIPLE_CHOICE' ||
        question.type === 'ODD_ONE_OUT' ||
        question.type === 'PICTURE_MATCH' ||
        question.type === 'PATTERN_MATRIX' ||
        question.type === 'ROTATION_CHOICE';

      if (isSinglePick && !feedback) {
        const keyLower = e.key.toLowerCase();
        const numIdx = ['1', '2', '3', '4', '5'].indexOf(keyLower);
        const alphaIdx = ['a', 'b', 'c', 'd', 'e'].indexOf(keyLower);
        const picked = numIdx >= 0 ? numIdx : alphaIdx;
        const maxOpts = question.optionVisualCells?.length ?? question.options.length;
        if (picked >= 0 && picked < maxOpts) {
          e.preventDefault();
          setAnswer((prev) => ({ ...prev, selectedMcqIndex: picked }));
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    summary,
    showShareModal,
    showExitConfirm,
    outOfHearts,
    question,
    feedback,
    canCheck,
    handleCheck,
    handleNext,
    handleUseHint,
    requestExit,
  ]);

  const rankedCompetitors = useMemo(
    () => [...competitors].sort((a, b) => b.score - a.score),
    [competitors]
  );

  if (!question && !summary) return null;

  if (summary) {
    const totalQ = Math.max(1, config.questions.length);
    const accPct = Math.round((summary.correctCount / totalQ) * 100);
    const timeLabel = formatDurationShort(summary.elapsedMs);
    const avgPaceSec = Math.max(1, Math.round(summary.elapsedMs / totalQ / 1000));
    const missedAreas = Array.from(
      new Set(summary.outcomes.filter((o) => !o.correct).map((o) => o.item.area))
    );
    const adaptiveHint =
      accPct >= 80
        ? 'Great pace & accuracy — next task unlocked! Keep your streak going.'
        : missedAreas.length > 0
          ? `Adaptive Focus: Practice ${COGNITIVE_AREAS.find((a) => a.id === missedAreas[0])?.shortTitle ?? missedAreas[0]} in Mistake Tune-Up.`
          : 'Steady run — replay for 3/3 stars anytime or advance forward!';

    return (
      <div className="min-h-[100dvh] bg-[var(--kq-bg)] flex items-center justify-center p-3 sm:p-4 relative">
        <FireworksCanvas active={!reducedMotion} />
        {showShareModal && (
          <ShareStoryModal
            nickname={nickname}
            avatarRecipe={avatarRecipe}
            xp={summary.xpEarned}
            streakDays={streakDays}
            chapterTitle={config.worldTitle ?? 'KnowIQ Path'}
            inviteCode={inviteCode}
            accuracyPct={accPct}
            bestCombo={summary.bestCombo}
            starsEarned={summary.starsEarned}
            sessionTimeLabel={timeLabel}
            iqIndex={iqIndex}
            knowledgeLevel={knowledgeLevel}
            tasksCompleted={tasksCompleted}
            calibrationLabel={calibrationLabel}
            topSkill={topSkill}
            percentileLabel={percentileLabel}
            language={language}
            isChildSafe={isChildSafe}
            headline={`${config.title}`}
            onClose={() => setShowShareModal(false)}
          />
        )}

        <div className="w-full max-w-xl rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-6 shadow-lg space-y-4 text-center relative z-10">
          <div className="flex justify-center">
            <QuoMascot expression="CELEBRATE" size={72} />
          </div>

          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--kq-text)]">
              {isCompetition
                ? summary.wonCompetition
                  ? 'Practice Duel Winner!'
                  : 'Practice Duel Complete!'
                : `${config.title} Complete!`}
            </h2>
            {doubleXpActive && (
              <p className="text-xs font-bold text-[#5C11ED] dark:text-[#CEF818] mt-1">
                2× XP Boost Applied
              </p>
            )}
            {isCompetition && (
              <p className="text-xs text-[var(--kq-muted)] mt-1">
                Room {config.competitionRoom?.code} · You + {Math.max(1, competitors.length - 1)} AI Rivals
              </p>
            )}
          </div>

          {!isCompetition && (
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`w-7 h-7 sm:w-8 sm:h-8 ${
                    s <= summary.starsEarned
                      ? 'text-[#FFB020] fill-[#FFB020]'
                      : 'text-[var(--kq-border)]'
                  }`}
                />
              ))}
              <span className="text-sm font-bold text-[var(--kq-text)] ml-1 tabular-nums">
                {summary.starsEarned}/3
              </span>
            </div>
          )}

          {summary.specialRewardLabel && (
            <div className="px-3.5 py-2 rounded-2xl bg-[#CEF818]/25 border border-[#CEF818] text-xs font-bold text-[var(--kq-text)]">
              {summary.specialRewardLabel}
            </div>
          )}

          {config.dailyPuzzleNumber !== undefined && (() => {
            const dailyResults: DailyPuzzleCellResult[] = summary.outcomes.map((o) =>
              o.correct ? (o.hintsUsed > 0 ? 'hinted' : 'clean') : 'missed'
            );
            const shareText = buildDailyShareText(
              {
                dateKey: getLocalDateKey(),
                puzzleNumber: config.dailyPuzzleNumber,
                results: dailyResults,
                correctCount: summary.correctCount,
                elapsedMs: summary.elapsedMs,
              },
              Math.max(1, streakDays),
              iqIndex
            );
            return (
              <div className="rounded-2xl bg-[#5C11ED]/8 border border-[#5C11ED]/25 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#5C11ED] dark:text-[#CEF818]">
                    KnowIQ Daily #{config.dailyPuzzleNumber} · Spoiler-Free Grid
                  </span>
                  <button
                    onClick={() => {
                      void copyTextSafely(shareText);
                      setCopiedDailyGrid(true);
                      setTimeout(() => setCopiedDailyGrid(false), 2000);
                    }}
                    className="px-2.5 py-1 rounded-xl bg-[#5C11ED] text-white text-xs font-bold flex items-center gap-1"
                  >
                    {copiedDailyGrid ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedDailyGrid ? copy.copiedLabel : copy.copyLabel}
                  </button>
                </div>
                <div className="flex items-center justify-center gap-2">
                  {dailyResults.map((res, idx) => (
                    <div key={idx} className="flex flex-col items-center gap-1">
                      <div
                        className={`w-9 h-9 rounded-xl border-2 flex items-center justify-center text-xs font-bold ${
                          res === 'clean'
                            ? 'bg-emerald-500 border-emerald-400 text-white'
                            : res === 'hinted'
                              ? 'bg-amber-400 border-amber-300 text-[#1E0B5C]'
                              : 'bg-[var(--kq-surface-tint)] border-[var(--kq-border)] text-[var(--kq-muted)]'
                        }`}
                      >
                        {idx + 1}
                      </div>
                      <span className="text-[10px] font-semibold text-[var(--kq-muted)]">
                        {config.beatLabels[idx] ?? `Q${idx + 1}`}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-center gap-3 text-[10px] font-semibold text-[var(--kq-muted)]">
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" /> Clean
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-amber-400 inline-block" /> With Hint
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[var(--kq-surface-tint)] border border-[var(--kq-border)] inline-block" /> Missed
                  </span>
                </div>
              </div>
            );
          })()}

          <div className="rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] p-3.5 text-left space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--kq-muted)]">
              <span>{copy.basicSessionReport}</span>
              <span className="tabular-nums text-[#5C11ED] dark:text-[#CEF818]">
                +{summary.xpEarned} {copy.xpLabel} · +{summary.sparksEarned} Sparks
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="p-2 rounded-xl bg-[var(--kq-surface-tint)]">
                <p className="text-sm font-bold text-[var(--kq-text)] tabular-nums">{accPct}%</p>
                <p className="text-[10px] text-[var(--kq-muted)]">{copy.accuracyLabel}</p>
              </div>
              <div className="p-2 rounded-xl bg-[var(--kq-surface-tint)]">
                <p className="text-sm font-bold text-[var(--kq-text)] tabular-nums">
                  {summary.correctCount}/{totalQ}
                </p>
                <p className="text-[10px] text-[var(--kq-muted)]">{copy.rightAnswerTitle}</p>
              </div>
              <div className="p-2 rounded-xl bg-[var(--kq-surface-tint)]">
                <p className="text-sm font-bold text-[var(--kq-text)] tabular-nums">{timeLabel}</p>
                <p className="text-[10px] text-[var(--kq-muted)]">{avgPaceSec}s/Q</p>
              </div>
              <div className="p-2 rounded-xl bg-[var(--kq-surface-tint)]">
                <p className="text-sm font-bold text-[var(--kq-text)] tabular-nums">
                  {summary.bestCombo}x
                </p>
                <p className="text-[10px] text-[var(--kq-muted)]">Combo</p>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] flex items-start gap-2 text-xs text-[var(--kq-text)]">
              <Sparkles className="w-4 h-4 text-[#5C11ED] dark:text-[#CEF818] shrink-0 mt-0.5" />
              <span>{adaptiveHint}</span>
            </div>

            {iqIndex !== undefined && (
              <div className="flex items-center justify-between text-[11px] font-bold text-[var(--kq-muted)] px-1">
                <span>
                  Skill Index {iqIndex} {calibrationLabel ? `· ${calibrationLabel}` : ''}
                </span>
                {topSkill && (
                  <span className="text-[#5C11ED] dark:text-[#CEF818]">
                    {topSkill} {percentileLabel ? `(${percentileLabel})` : ''}
                  </span>
                )}
              </div>
            )}
          </div>

          {isCompetition && rankedCompetitors.length > 0 && (
            <div className="rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] p-3.5 text-left space-y-2">
              <p className="text-xs font-bold text-[var(--kq-muted)] flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-[#FFB020]" /> Leaderboard
              </p>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {rankedCompetitors.map((p, rank) => (
                  <div
                    key={p.id}
                    className={`px-3 py-2 rounded-xl flex items-center justify-between text-xs font-bold ${
                      p.isSelf
                        ? 'bg-[#5C11ED] text-white'
                        : 'bg-[var(--kq-surface)] text-[var(--kq-text)]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="tabular-nums w-5">#{rank + 1}</span>
                      {rank === 0 && <Crown className="w-4 h-4 text-[#CEF818] shrink-0" />}
                      <span className="truncate">
                        {p.name}
                        {!p.isSelf && (
                          <span className="text-[10px] font-semibold opacity-70 ml-1.5">(AI)</span>
                        )}
                      </span>
                    </span>
                    <span className="tabular-nums shrink-0">
                      {p.correctCount}/{config.questions.length} · {p.score}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(() => {
            const missedItems = summary.outcomes.filter((o) => !o.correct).map((o) => o.item);
            const canRetryMissed = Boolean(onRetryMissed && !isCompetition && missedItems.length > 0);
            const canDoubleViaAd =
              !isChildSafe &&
              !doubledRewardsViaAd &&
              rewardedAdsRemaining > 0 &&
              Boolean(onWatchAdDoubleRewards);
            const bonusSparks = summary.sparksEarned;
            const bonusXp = Math.max(5, Math.round(summary.xpEarned * 0.5));
            return (
              <div className="space-y-2.5">
                {canDoubleViaAd && (
                  <button
                    type="button"
                    disabled={adBusy}
                    onClick={async () => {
                      if (!onWatchAdDoubleRewards) return;
                      setAdBusy(true);
                      try {
                        const ok = await onWatchAdDoubleRewards();
                        if (ok) {
                          setDoubledRewardsViaAd(true);
                          setSummary((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  sparksEarned: prev.sparksEarned * 2,
                                  xpEarned: prev.xpEarned + bonusXp,
                                }
                              : prev
                          );
                        }
                      } finally {
                        setAdBusy(false);
                      }
                    }}
                    className="w-full min-h-[46px] px-4 rounded-2xl bg-[#CEF818] hover:bg-[#b8e20e] disabled:opacity-50 text-[#1E0B5C] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <PlayCircle className="w-4 h-4 shrink-0" />
                    <span>
                      Watch Ad · Get +{bonusSparks} Sparks &amp; +{bonusXp} {copy.xpLabel}
                    </span>
                  </button>
                )}

                {doubledRewardsViaAd && (
                  <div className="px-3.5 py-2 rounded-2xl bg-emerald-500/12 border border-emerald-500/30 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>2× Sparks &amp; Bonus XP Applied!</span>
                  </div>
                )}

                {canRetryMissed && (
                  <button
                    onClick={() => onRetryMissed?.(missedItems, summary)}
                    className="w-full min-h-[44px] rounded-2xl border-2 border-[#5C11ED]/35 bg-[#5C11ED]/8 hover:bg-[#5C11ED]/15 text-[#5C11ED] dark:text-[#CEF818] font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" /> Retry Missed ({missedItems.length}{' '}
                    {missedItems.length === 1 ? 'Puzzle' : 'Puzzles'})
                  </button>
                )}
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    onClick={() => setShowShareModal(true)}
                    className="flex-1 min-h-[46px] rounded-2xl border border-[var(--kq-border)] bg-[var(--kq-bg)] hover:bg-[var(--kq-surface-tint)] text-[var(--kq-text)] font-bold text-sm flex items-center justify-center gap-2"
                  >
                    <Share2 className="w-4 h-4 text-[#5C11ED] dark:text-[#CEF818]" /> {copy.shareReportOnline}
                  </button>
                  <button
                    onClick={() => onFinish(summary)}
                    className="flex-1 min-h-[46px] rounded-2xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white font-bold text-sm"
                  >
                    {copy.collectContinue}
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    );
  }

  const qElapsedSec = Math.max(0, Math.floor((nowMs - qStartRef.current) / 1000));
  const activeTip =
    config.taskTip ?? APP_TIPS_BY_AREA[question.area] ?? 'Focus on accuracy first to unlock 3/3 stars.';
  const showSafetyNetGuide = consecutiveMisses >= 2 && !feedback && question.hints.length > 0;

  return (
    <div className="min-h-[100dvh] bg-[var(--kq-bg)] flex flex-col">
      {/* Exit Confirmation Modal */}
      {showExitConfirm && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Leave this session?"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowExitConfirm(false);
          }}
        >
          <div className="w-full max-w-sm rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 shadow-2xl space-y-4">
            <div className="space-y-1.5">
              <h3 className="text-base sm:text-lg font-bold text-[var(--kq-text)]">
                Leave this session?
              </h3>
              <p className="text-xs sm:text-sm text-[var(--kq-muted)] leading-relaxed">
                You are on puzzle {index + 1} of {config.questions.length}. Leaving now won&apos;t save XP or stars for this round.
              </p>
            </div>
            <div className="flex gap-2.5">
              <button
                onClick={() => setShowExitConfirm(false)}
                className="flex-1 min-h-[44px] rounded-xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white font-bold text-sm"
              >
                Keep Playing
              </button>
              <button
                onClick={onExit}
                className="flex-1 min-h-[44px] rounded-xl border border-[var(--kq-border)] text-[var(--kq-muted)] hover:text-[var(--kq-text)] font-bold text-sm"
              >
                Leave
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Bar */}
      <header className="border-b border-[var(--kq-border)] bg-[var(--kq-surface)] px-3 sm:px-4 py-2.5">
        <div className="max-w-3xl mx-auto flex items-center gap-2 sm:gap-3">
          <button
            onClick={requestExit}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[var(--kq-muted)] hover:bg-[var(--kq-surface-tint)]"
            aria-label="Exit session"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Segmented Live Beat Progress Strip */}
          <div
            className="flex-1 flex items-center gap-1"
            role="progressbar"
            aria-valuenow={index + (feedback ? 1 : 0)}
            aria-valuemin={0}
            aria-valuemax={config.questions.length}
          >
            {config.questions.map((_, i) => {
              const outcome = outcomes[i];
              const isCurrent = i === index && !outcome;
              return (
                <div
                  key={i}
                  className={`h-2.5 flex-1 rounded-full transition-all duration-300 ${
                    outcome
                      ? outcome.correct
                        ? outcome.hintsUsed > 0
                          ? 'bg-amber-400'
                          : 'bg-emerald-500'
                        : 'bg-rose-400'
                      : isCurrent
                        ? 'bg-[#5C11ED] dark:bg-[#CEF818] scale-y-110'
                        : 'bg-[var(--kq-surface-tint)]'
                  }`}
                />
              );
            })}
          </div>

          {!isChildSafe && !feedback && (
            <span
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-[var(--kq-surface-tint)] text-[11px] font-bold text-[var(--kq-muted)] tabular-nums shrink-0"
              title="Current puzzle pace"
            >
              <Timer className="w-3 h-3" />
              {qElapsedSec}s
            </span>
          )}

          {onToggleSound && (
            <button
              onClick={onToggleSound}
              className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center text-[var(--kq-muted)] hover:bg-[var(--kq-surface-tint)] shrink-0"
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              title={soundEnabled ? 'Sound On' : 'Sound Off'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          )}

          {doubleXpActive && (
            <span className="px-2 py-1 rounded-lg bg-[#CEF818] text-[#1E0B5C] text-[11px] font-bold flex items-center gap-0.5 shrink-0">
              <Zap className="w-3 h-3 fill-current" /> 2×
            </span>
          )}

          {!isCompetition && (
            <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-[var(--kq-surface-tint)] text-xs font-bold text-rose-500 tabular-nums shrink-0">
              <Heart className="w-3.5 h-3.5 fill-rose-500" />
              <span>{unlimitedHeartsActive ? '∞' : resources.heartsRemaining}</span>
            </div>
          )}

          <span className="text-xs font-bold text-[var(--kq-muted)] tabular-nums shrink-0">
            {index + 1}/{config.questions.length}
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-3 sm:px-4 py-3.5 sm:py-5 space-y-3.5">
        {/* Top Tip + Mind-Power Flow Gauge */}
        <div
          className={`rounded-2xl border px-3.5 py-2 flex items-center justify-between gap-2 text-xs transition-colors ${
            isOverdrive
              ? 'bg-[#5C11ED]/10 border-[#5C11ED]/45 dark:border-[#CEF818]/50'
              : 'bg-[var(--kq-surface)] border-[var(--kq-border)]'
          }`}
        >
          <p className="font-medium text-[var(--kq-muted)] truncate flex items-center gap-1.5">
            {isOverdrive ? (
              <Flame className="w-3.5 h-3.5 text-[#FF6B00] fill-[#FF6B00] shrink-0" />
            ) : (
              <Lightbulb className="w-3.5 h-3.5 text-[#FFB020] shrink-0" />
            )}
            <span className="truncate">
              {isOverdrive
                ? `Mind Overdrive Active (${combo}× streak · bonus XP on every solve!)`
                : activeTip}
            </span>
          </p>

          <div className="flex items-center gap-2 shrink-0">
            {isSpecialTask && !isOverdrive && (
              <span className="text-[11px] font-bold text-[#5C11ED] dark:text-[#CEF818] flex items-center gap-1 whitespace-nowrap">
                <Gift className="w-3.5 h-3.5" /> Bonus Stage
              </span>
            )}
            <div className="flex items-center gap-1" title="Solve 3 in a row to trigger Mind Overdrive">
              {[1, 2, 3].map((step) => (
                <span
                  key={step}
                  className={`h-2 w-4 rounded-full transition-all duration-200 ${
                    combo >= step
                      ? isOverdrive
                        ? 'bg-[#FF6B00] dark:bg-[#CEF818]'
                        : 'bg-[#5C11ED]'
                      : 'bg-[var(--kq-surface-tint)]'
                  }`}
                />
              ))}
              <span className="text-[11px] font-bold text-[var(--kq-text)] tabular-nums ml-1 whitespace-nowrap">
                {isOverdrive ? `${combo}×` : `${combo}/3`}
              </span>
            </div>
          </div>
        </div>

        {/* Boss / Guardian Encounter Shield Bar */}
        {isBossStage && (
          <div
            key={bossShakeKey}
            className={`rounded-2xl bg-[#1E0B5C] text-white px-4 py-2.5 flex items-center justify-between gap-3 border border-[#CEF818]/40 ${
              bossShakeKey > 0 ? 'animate-kq-boss-hit' : ''
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Shield className="w-4 h-4 text-[#CEF818] shrink-0" />
              <span className="text-xs font-bold truncate">
                {config.taskType === 'GUARDIAN' ? 'Chapter Guardian Shield' : 'Boss Stage Shield'}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1">
                {Array.from({ length: bossTotalShields }, (_, i) => {
                  const intact = i < bossShieldsLeft;
                  return (
                    <span
                      key={i}
                      className={`h-2.5 w-5 rounded-sm transition-colors duration-200 ${
                        intact ? 'bg-amber-400' : 'bg-white/20'
                      }`}
                    />
                  );
                })}
              </div>
              <span className="text-[11px] font-bold text-[#CEF818] tabular-nums whitespace-nowrap">
                {bossShieldsLeft === 0 ? 'Shattered!' : `${bossShieldsLeft}/${bossTotalShields}`}
              </span>
            </div>
          </div>
        )}

        {isCompetition && rankedCompetitors.length > 0 && (
          <div className="rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-2.5 flex items-center justify-between gap-3 overflow-x-auto">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#5C11ED] dark:text-[#CEF818] shrink-0">
              <Users className="w-4 h-4" />
              <span>AI Duel ({rankedCompetitors.length}/10):</span>
            </div>
            <div className="flex items-center gap-1.5">
              {rankedCompetitors.slice(0, 5).map((p, i) => (
                <span
                  key={p.id}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap tabular-nums ${
                    p.isSelf
                      ? 'bg-[#5C11ED] text-white'
                      : 'bg-[var(--kq-surface-tint)] text-[var(--kq-text)]'
                  }`}
                >
                  #{i + 1} {p.name}: {p.score}
                </span>
              ))}
            </div>
          </div>
        )}

        {outOfHearts ? (
          <div className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-6 text-center space-y-4">
            <div className="flex justify-center">
              <QuoMascot expression="REST" size={80} />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--kq-text)]">0 / 5 Hearts Remaining</h2>
            <p className="text-xs sm:text-sm text-[var(--kq-muted)]">
              Refills in{' '}
              <span className="font-bold text-[var(--kq-text)] tabular-nums">
                {formatCountdown(resources.heartRefillAtMs, nowMs)}
              </span>{' '}
              (5h cycle), or refill +1 Heart with Sparks on Home.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
              {!isChildSafe && rewardedAdsRemaining > 0 && onWatchAdForHeart && (
                <button
                  type="button"
                  disabled={adBusy}
                  onClick={async () => {
                    setAdBusy(true);
                    try {
                      await onWatchAdForHeart();
                    } finally {
                      setAdBusy(false);
                    }
                  }}
                  className="w-full sm:w-auto min-h-[46px] px-5 py-2.5 rounded-2xl bg-[#CEF818] hover:bg-[#b8e20e] disabled:opacity-50 text-[#1E0B5C] font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <PlayCircle className="w-4 h-4 shrink-0" />
                  <span>Watch Ad · Restore +1 Heart</span>
                </button>
              )}
              <button
                onClick={onExit}
                className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-2xl bg-[#5C11ED] text-white font-bold text-sm"
              >
                {copy.backToHome}
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-6 shadow-sm space-y-4 relative">
            {floatingPopup && (
              <div
                key={floatingPopup.id}
                aria-live="polite"
                className={`pointer-events-none absolute top-3 right-4 z-20 px-3 py-1 rounded-xl font-bold text-xs shadow-md animate-kq-pop-up ${
                  floatingPopup.tone === 'overdrive'
                    ? 'bg-[#CEF818] text-[#1E0B5C]'
                    : 'bg-emerald-500 text-white'
                }`}
              >
                {floatingPopup.text}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--kq-muted)]">
              <span className="capitalize">
                {question.area.replace('_', ' ')} · {config.beatLabels[index] ?? 'Practice'}
              </span>
              <span className="tabular-nums">Lv.{question.difficultyLevel}</span>
            </div>

            {showSafetyNetGuide && (
              <div className="p-3 rounded-2xl bg-[#5C11ED]/8 border border-[#5C11ED]/25 flex items-start gap-2 text-xs text-[var(--kq-text)]">
                <ShieldCheck className="w-4 h-4 text-[#5C11ED] dark:text-[#CEF818] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-[#5C11ED] dark:text-[#CEF818]">Safety Net Guide: </span>
                  <span>{question.hints[0]}</span>
                </div>
              </div>
            )}

            <h1 className="text-base sm:text-lg md:text-[1.15rem] font-bold text-[var(--kq-text)] leading-snug whitespace-pre-line">
              {question.stem}
            </h1>

            <QuestionInteractiveArea
              question={question}
              answerState={answer}
              onChange={setAnswer}
              disabled={Boolean(feedback)}
              memoryFlashVisible={memoryFlashVisible}
              memoryFlashProgress={memoryFlashProgress}
              memoryPeeksRemaining={memoryPeeksRemaining}
              onReplayMemoryFlash={() => {
                if (
                  question.visualPayload?.kind === 'MemoryGrid' &&
                  memoryPeeksRemaining > 0
                ) {
                  setMemoryPeeksRemaining((p) => Math.max(0, p - 1));
                  startMemoryFlash(question.visualPayload.flashMillis);
                }
              }}
            />

            {hintEmptyNotice && (
              <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[var(--kq-text)]">
                <span>
                  0/3 {copy.hintLabel} ·{' '}
                  <span className="tabular-nums">{formatCountdown(resources.hintRefillAtMs, nowMs)}</span>
                </span>
                {!isChildSafe && rewardedAdsRemaining > 0 && onWatchAdForHint && (
                  <button
                    type="button"
                    disabled={adBusy}
                    onClick={async () => {
                      setAdBusy(true);
                      try {
                        const ok = await onWatchAdForHint();
                        if (ok) {
                          setHintEmptyNotice(false);
                          setHintsShown((h) => Math.min(question.hints.length, h + 1));
                          setTotalHints((t) => t + 1);
                        }
                      } finally {
                        setAdBusy(false);
                      }
                    }}
                    className="min-h-[34px] px-3 rounded-xl bg-[#5C11ED] hover:bg-[#3A0AA8] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <PlayCircle className="w-3.5 h-3.5 text-[#CEF818]" />
                    <span>Watch Ad · +1 Hint</span>
                  </button>
                )}
              </div>
            )}

            {hintsShown > 0 && !feedback && (
              <div className="p-3 rounded-2xl bg-[#FFF3DC] dark:bg-[#3F3524] text-xs sm:text-sm font-semibold text-[#1E0B5C] dark:text-[#FFF3DC] space-y-1">
                {question.hints.slice(0, hintsShown).map((h, i) => (
                  <p key={i}>
                    {copy.hintLabel} {i + 1}: {h}
                  </p>
                ))}
              </div>
            )}

            {feedback && (
              <div
                className={`p-3.5 sm:p-4 rounded-2xl border space-y-2.5 ${
                  feedback.correct
                    ? 'bg-emerald-500/10 border-emerald-500/40'
                    : 'bg-amber-500/10 border-amber-500/30'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <QuoSpeechBubble
                    expression={feedback.correct ? 'CORRECT' : 'ENCOURAGE'}
                    quoSize={48}
                    message={
                      feedback.correct
                        ? feedback.title
                        : `${feedback.title} ${feedback.correctAnswerText}`
                    }
                  />
                  {feedback.skillBoostLabel && (
                    <span className="text-xs font-bold text-emerald-700 dark:text-[#CEF818] tabular-nums">
                      {feedback.skillBoostLabel}
                    </span>
                  )}
                </div>
                <ul className="space-y-1 text-xs sm:text-sm leading-relaxed text-[var(--kq-text)] pl-1">
                  {feedback.steps.map((s, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#5C11ED] dark:text-[#CEF818] shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex items-center justify-between gap-2.5 pt-1">
              {!feedback ? (
                <>
                  <button
                    disabled={hintsShown >= question.hints.length}
                    onClick={handleUseHint}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--kq-border)] text-xs font-bold text-[var(--kq-text)] disabled:opacity-40 flex items-center gap-1.5 hover:bg-[var(--kq-surface-tint)] tabular-nums"
                  >
                    <Lightbulb className="w-4 h-4 text-[#FFB020]" /> {copy.hintLabel} (
                    {unlimitedHintsActive ? '∞' : `${resources.hintsRemaining}/3`})
                  </button>
                  <button
                    disabled={!canCheck}
                    onClick={handleCheck}
                    className="min-h-[46px] px-6 sm:px-7 py-2 rounded-2xl bg-[#5C11ED] hover:bg-[#3A0AA8] disabled:opacity-40 text-white font-bold text-sm tracking-wide transition-colors"
                  >
                    {copy.checkAnswer}
                  </button>
                </>
              ) : (
                <button
                  onClick={handleNext}
                  className="w-full min-h-[48px] rounded-2xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white font-bold text-sm tracking-wide transition-colors"
                >
                  {index < config.questions.length - 1 ? copy.continueText : copy.viewReport}
                </button>
              )}
            </div>

            <div className="hidden md:flex items-center justify-center gap-3 text-[11px] text-[var(--kq-muted)] pt-0.5">
              <Keyboard className="w-3.5 h-3.5" />
              <span>1–5 / A–E to pick · Enter to check · H for hint · Esc to exit</span>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
