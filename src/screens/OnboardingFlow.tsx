import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Brain,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Flame,
  Globe2,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Swords,
  Target,
  Ticket,
  User,
  Zap,
} from 'lucide-react';
import {
  AppLanguage,
  AreaProgress,
  COGNITIVE_AREAS,
  CognitiveAreaId,
  GenderOption,
  QuestionItem,
  UserProfile,
  ageToAgeMode,
} from '../types/knowiq';
import { VIDEO_COUNTRIES, VIDEO_LANGUAGES } from '../data/localesAndCountries';
import { getCopyDeck, isRtlLanguage } from '../data/i18n';
import {
  generateMatrix,
  generateMemoryGrid,
  generateNumberSeries,
} from '../engine/generators';
import {
  areaLevelFromRating,
  computeCalibratedIqTelemetry,
  updateAreaElo,
} from '../engine/eloEngine';
import { QuoMascot } from '../components/QuoMascot';
import {
  AVATAR_3D_PRESETS,
  AvatarPortrait,
  STARTER_PRESETS,
} from '../components/AvatarRenderer';
import {
  QuestionAnswerState,
  QuestionInteractiveArea,
} from '../components/QuestionVisuals';
import { HomeWidgetSetupSteps, KnowIQWidgetPreview } from '../components/HomeWidgetGuide';
import { FireworksCanvas } from '../components/FireworksCanvas';
import { playFeedbackSound } from '../utils/feedbackAudio';
import { sanitizeOptionalEmail } from '../utils/stateSanitizer';

type Step =
  | 'WELCOME'
  | 'TEASER_PUZZLE'
  | 'MIND_GOAL'
  | 'WHO_ARE_YOU'
  | 'AGE_LANG_COUNTRY'
  | 'DAILY_TIME'
  | 'BUILDING_PLAN'
  | 'NOTIFICATIONS_WIDGET'
  | 'STARTER_READY'
  | 'STARTER_QUIZ'
  | 'STARTER_RESULTS';

type MindGoalId = 'focus_memory' | 'logic_speed' | 'daily_habit' | 'compete_worlds';

interface MindGoalOption {
  id: MindGoalId;
  title: string;
  subtitle: string;
  coachNote: string;
  focusAreas: string;
  icon: React.ReactNode;
}

const MIND_GOALS: MindGoalOption[] = [
  {
    id: 'focus_memory',
    title: 'Sharpen Focus & Memory',
    subtitle: 'Recall details faster and stay locked in',
    coachNote: 'We will spotlight Working Memory and Attention drills from Day 1.',
    focusAreas: 'Working Memory · Focus Control',
    icon: <Brain className="w-5 h-5" />,
  },
  {
    id: 'logic_speed',
    title: 'Boost Logic & IQ Speed',
    subtitle: 'Spot complex patterns under time pressure',
    coachNote: 'We will tune Pattern Logic, Spatial Rotation, and Rapid Processing.',
    focusAreas: 'Pattern Logic · Processing Speed',
    icon: <Zap className="w-5 h-5" />,
  },
  {
    id: 'daily_habit',
    title: 'Build a 5-Min Brain Habit',
    subtitle: 'Replace mindless scrolling with daily clarity',
    coachNote: 'Short, satisfying daily quests will keep your streak effortless.',
    focusAreas: 'Balanced 13-Skill Daily Flow',
    icon: <Flame className="w-5 h-5" />,
  },
  {
    id: 'compete_worlds',
    title: 'Explore Worlds & Mind Duels',
    subtitle: 'Unlock 12 themed worlds and beat friends',
    coachNote: 'Ready for adventure — 12 worlds and head-to-head Mind Duels await.',
    focusAreas: 'World Quests · Live Mind Duels',
    icon: <Swords className="w-5 h-5" />,
  },
];

export interface StarterCalibrationOutcome {
  item: QuestionItem;
  correct: boolean;
  timeTakenMs: number;
}

export interface OnboardingCalibrationPayload {
  outcomes: StarterCalibrationOutcome[];
  xpEarned: number;
  sparksEarned: number;
  teaserSolved: boolean;
  widgetPinned?: boolean;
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

const STARTER_PILLARS: { id: CognitiveAreaId; title: string; subtitle: string }[] = [
  { id: 'fluid', title: 'Pattern Logic', subtitle: '3×3 visual matrix' },
  { id: 'quantitative', title: 'Number Sense', subtitle: 'Sequence reasoning' },
  { id: 'visual_spatial', title: 'Spatial Rotation', subtitle: 'Mental turning' },
  { id: 'short_term', title: 'Working Memory', subtitle: 'Tile recall grid' },
  { id: 'verbal', title: 'Verbal Reasoning', subtitle: 'Concept analogy' },
];

function buildStarterDiagnosticItems(language: AppLanguage): QuestionItem[] {
  const matrixItem: QuestionItem = {
    ...generateMatrix(7101, 2, language),
    id: 'starter_fluid_matrix',
    itemRating: 960,
  };

  const numberItem: QuestionItem = {
    ...generateNumberSeries(7102, 2, undefined, language),
    id: 'starter_quant_series',
    itemRating: 960,
  };

  // Mathematically verified 90° clockwise rotation in SVG screen coordinates (x right, y down):
  // Base L-shape: spine on left (0,0)-(0,1)-(0,2), foot pointing right (1,2).
  // 90° CW: horizontal bar along top (0,0)-(1,0)-(2,0), short foot pointing down on left (0,1).
  const spatialItem: QuestionItem = {
    id: 'starter_spatial_rot',
    area: 'visual_spatial',
    ageModes: ['explorer', 'teen', 'adult', 'classic', 'comfort'],
    difficultyLevel: 2,
    itemRating: 960,
    language: 'en',
    type: 'ROTATION_CHOICE',
    stem: 'Which tile shows this exact shape turned 90° clockwise (not flipped)?',
    options: ['Tile A', 'Tile B', 'Tile C', 'Tile D', 'Tile E'],
    correctIndex: 2,
    explanationSteps: [
      'Turning the L-shape 90° clockwise moves the long spine to the top edge.',
      'The short foot rotates to point straight down from the left end (Tile C).',
    ],
    hints: [
      'Follow the long vertical bar first — after a 90° clockwise turn it lies flat along the top.',
      'Ignore mirrored tiles where the short foot points down on the right side.',
    ],
    generatorName: 'starter_rotation_verified',
    generatorSeed: 7103,
    variantGroup: 'vg_starter_rot',
    visualPayload: {
      kind: 'PolyominoRotation',
      targetShape: [
        [0, 0],
        [0, 1],
        [0, 2],
        [1, 2],
      ],
      rotatedDegree: 90,
      optionShapes: [
        // A: mirrored 90° CW (top bar, foot down on right)
        [
          [0, 0],
          [1, 0],
          [2, 0],
          [2, 1],
        ],
        // B: 90° CCW (bottom bar, foot up on right)
        [
          [0, 1],
          [1, 1],
          [2, 1],
          [2, 0],
        ],
        // C: TRUE 90° CW (top bar, foot down on left)
        [
          [0, 0],
          [1, 0],
          [2, 0],
          [0, 1],
        ],
        // D: 180° turn (spine on right, foot left at top)
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [1, 2],
        ],
        // E: mirrored original (spine on right, foot left at bottom)
        [
          [1, 0],
          [1, 1],
          [1, 2],
          [0, 2],
        ],
      ],
    },
    choiceReason: 'Calibrates mental rotation without mirror confusion',
  };

  const memoryItem: QuestionItem = {
    ...generateMemoryGrid(7104, 1, language),
    id: 'starter_memory_grid',
    itemRating: 960,
  };

  const verbalItem: QuestionItem = {
    id: 'starter_verbal_analogy',
    area: 'verbal',
    ageModes: ['explorer', 'teen', 'adult', 'classic', 'comfort'],
    difficultyLevel: 2,
    itemRating: 960,
    language: 'en',
    type: 'MULTIPLE_CHOICE',
    stem: 'Compass : Direction  ::  Thermometer : ?',
    options: ['Weather', 'Temperature', 'Season', 'Altitude', 'Pressure'],
    correctIndex: 1,
    explanationSteps: [
      'A compass is an instrument used to measure direction.',
      'In the same way, a thermometer is an instrument used to measure temperature.',
    ],
    hints: [
      'Ask yourself: what specific quantity does the first tool measure?',
    ],
    generatorName: 'starter_verbal_analogy',
    generatorSeed: 7105,
    variantGroup: 'vg_starter_verbal',
    choiceReason: 'Calibrates relational verbal reasoning',
  };

  return [matrixItem, numberItem, spatialItem, memoryItem, verbalItem];
}

function isAnswerReady(question: QuestionItem, answer: QuestionAnswerState): boolean {
  if (question.type === 'MEMORY_GRID' && question.visualPayload?.kind === 'MemoryGrid') {
    return answer.selectedGridIndices.length > 0;
  }
  return answer.selectedMcqIndex !== null;
}

function evaluateAnswer(question: QuestionItem, answer: QuestionAnswerState): boolean {
  if (question.type === 'MEMORY_GRID' && question.visualPayload?.kind === 'MemoryGrid') {
    const target = [...question.visualPayload.highlightedCells].sort((a, b) => a - b);
    const chosen = [...answer.selectedGridIndices].sort((a, b) => a - b);
    return target.length === chosen.length && target.every((v, idx) => v === chosen[idx]);
  }
  return answer.selectedMcqIndex === question.correctIndex;
}

export function applyStarterCalibration(
  baseAreas: Record<CognitiveAreaId, AreaProgress>,
  outcomes: StarterCalibrationOutcome[]
): Record<CognitiveAreaId, AreaProgress> {
  const next: Record<CognitiveAreaId, AreaProgress> = { ...baseAreas };
  for (const outcome of outcomes) {
    const areaId = outcome.item.area;
    const prev = next[areaId] ?? {
      area: areaId,
      rating: 840,
      totalAttempts: 0,
      recentResults: [],
      historyRatings: [840],
      starterLevel: 1,
    };
    const optionCount =
      outcome.item.type === 'MEMORY_GRID' ? 0 : Math.max(0, outcome.item.options.length);
    const nextRating = Math.round(
      updateAreaElo(
        prev.rating,
        prev.totalAttempts,
        outcome.item.itemRating,
        outcome.correct,
        optionCount,
        areaId,
        outcome.timeTakenMs
      )
    );
    next[areaId] = {
      ...prev,
      rating: nextRating,
      totalAttempts: prev.totalAttempts + 1,
      recentResults: [...prev.recentResults, outcome.correct].slice(-20),
      historyRatings: [...prev.historyRatings, nextRating].slice(-30),
      starterLevel: areaLevelFromRating(nextRating),
    };
  }
  return next;
}

function createBaselineAreas(): Record<CognitiveAreaId, AreaProgress> {
  const rec = {} as Record<CognitiveAreaId, AreaProgress>;
  for (const area of COGNITIVE_AREAS) {
    rec[area.id] = {
      area: area.id,
      rating: 840,
      totalAttempts: 0,
      recentResults: [],
      historyRatings: [840],
      starterLevel: 1,
    };
  }
  return rec;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

const TOTAL_SETUP_STEPS = 6;

export const OnboardingFlow: React.FC<{
  profile: UserProfile;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onApplyInviteCode: (code: string) => void;
  onComplete: (calibration?: OnboardingCalibrationPayload) => void;
}> = ({ profile, onUpdateProfile, onApplyInviteCode, onComplete }) => {
  const [step, setStep] = useState<Step>('WELCOME');
  const [selectedGoalId, setSelectedGoalId] = useState<MindGoalId>('focus_memory');
  const [inviteOpen, setInviteOpen] = useState<boolean>(Boolean(profile.referredByCode));
  const [inviteInput, setInviteInput] = useState(profile.referredByCode || '');
  const [name, setName] = useState(profile.nickname === 'Explorer' ? '' : profile.nickname);
  const [gender, setGender] = useState<GenderOption>(profile.gender || 'Male');
  const [emailInput, setEmailInput] = useState<string>(profile.email || '');
  const [age, setAge] = useState<number>(profile.age || 18);
  const [ageInput, setAgeInput] = useState<string>(String(profile.age || 18));
  const [language, setLanguage] = useState<AppLanguage>(profile.language || 'en');
  const [country, setCountry] = useState<string>(profile.country || 'India');
  const [goalMinutes, setGoalMinutes] = useState<number>(profile.dailyGoalMinutes || 5);
  const [reminders, setReminders] = useState<boolean>(profile.streakRemindersEnabled ?? true);
  const [planStage, setPlanStage] = useState<number>(0);
  const [notifStatus, setNotifStatus] = useState<'idle' | 'granted' | 'denied' | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied') return 'denied';
    return 'idle';
  });
  const [wantsWidgetGuide, setWantsWidgetGuide] = useState<boolean | null>(null);
  const [widgetPinned, setWidgetPinned] = useState<boolean>(false);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    profile.avatarRecipe.portraitPresetId || 'male_scholar'
  );

  // Teaser puzzle state
  const teaserQuestion = useMemo(() => generateMatrix(4021, 1, language), [language]);
  const [teaserAnswer, setTeaserAnswer] = useState<QuestionAnswerState>(EMPTY_ANSWER);
  const [teaserChecked, setTeaserChecked] = useState(false);
  const [teaserCorrect, setTeaserCorrect] = useState(false);
  const [teaserFireworks, setTeaserFireworks] = useState(false);

  // 5-domain Starter Check state
  const starterItems = useMemo(() => buildStarterDiagnosticItems(language), [language]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizAnswer, setQuizAnswer] = useState<QuestionAnswerState>(EMPTY_ANSWER);
  const [quizChecked, setQuizChecked] = useState(false);
  const [quizLastCorrect, setQuizLastCorrect] = useState(false);
  const [quizCombo, setQuizCombo] = useState(0);
  const [outcomes, setOutcomes] = useState<StarterCalibrationOutcome[]>([]);
  const [memoryFlashVisible, setMemoryFlashVisible] = useState(false);
  const questionStartedAtRef = useRef<number>(Date.now());
  const flashTimerRef = useRef<number | null>(null);

  const copy = getCopyDeck(language);
  const soundEnabled = profile.soundEnabled ?? true;
  const reducedMotion = prefersReducedMotion();
  const activeGoal = useMemo(
    () => MIND_GOALS.find((g) => g.id === selectedGoalId) ?? MIND_GOALS[0],
    [selectedGoalId]
  );

  useEffect(() => {
    if (profile.referredByCode && !inviteInput) {
      setInviteInput(profile.referredByCode);
      setInviteOpen(true);
    }
  }, [profile.referredByCode, inviteInput]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = isRtlLanguage(language) ? 'rtl' : 'ltr';
  }, [language]);

  // Justification Pause: calibrated personalized plan animation
  useEffect(() => {
    if (step !== 'BUILDING_PLAN') return;
    if (reducedMotion) {
      setPlanStage(3);
      return;
    }
    setPlanStage(0);
    const t1 = window.setTimeout(() => setPlanStage(1), 420);
    const t2 = window.setTimeout(() => setPlanStage(2), 920);
    const t3 = window.setTimeout(() => {
      setPlanStage(3);
      playFeedbackSound('correct', soundEnabled, 2);
    }, 1420);
    const t4 = window.setTimeout(() => setStep('NOTIFICATIONS_WIDGET'), 2100);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [step, reducedMotion, soundEnabled]);

  const currentStarterItem = starterItems[quizIdx];

  const triggerMemoryFlash = (flashMillis: number) => {
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    setMemoryFlashVisible(true);
    flashTimerRef.current = window.setTimeout(() => {
      setMemoryFlashVisible(false);
      flashTimerRef.current = null;
    }, flashMillis);
  };

  useEffect(() => {
    if (step === 'STARTER_QUIZ' && currentStarterItem) {
      questionStartedAtRef.current = Date.now();
      if (
        currentStarterItem.type === 'MEMORY_GRID' &&
        currentStarterItem.visualPayload?.kind === 'MemoryGrid'
      ) {
        triggerMemoryFlash(currentStarterItem.visualPayload.flashMillis);
      } else {
        setMemoryFlashVisible(false);
      }
    }
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
        flashTimerRef.current = null;
      }
    };
  }, [step, quizIdx, currentStarterItem]);

  const stepNumber =
    step === 'MIND_GOAL'
      ? 1
      : step === 'WHO_ARE_YOU'
        ? 2
        : step === 'AGE_LANG_COUNTRY'
          ? 3
          : step === 'DAILY_TIME'
            ? 4
            : step === 'NOTIFICATIONS_WIDGET'
              ? 5
              : step === 'STARTER_READY'
                ? 6
                : 0;

  const pickAvatarForUser = (g: GenderOption, presetOverride?: string) => {
    const base =
      g === 'Female'
        ? STARTER_PRESETS[2].recipe
        : g === 'Male'
          ? STARTER_PRESETS[1].recipe
          : STARTER_PRESETS[0].recipe;
    const pool = AVATAR_3D_PRESETS.filter((p) => p.genderHint === g);
    const chosenId =
      presetOverride && pool.some((p) => p.id === presetOverride)
        ? presetOverride
        : pool[0]?.id ?? base.portraitPresetId;
    return {
      ...base,
      portraitMode: '3d_preset' as const,
      portraitPresetId: chosenId,
    };
  };

  const displayName = name.trim() || 'Explorer';

  const finishOnboarding = (starterDone: boolean, finalOutcomes?: StarterCalibrationOutcome[]) => {
    const trimmedInvite = inviteInput.trim();
    if (trimmedInvite && trimmedInvite !== profile.referredByCode) {
      onApplyInviteCode(trimmedInvite);
    }

    onUpdateProfile({
      nickname: displayName,
      gender,
      age,
      country,
      email: sanitizeOptionalEmail(emailInput),
      language,
      ageMode: ageToAgeMode(age),
      avatarRecipe: pickAvatarForUser(gender, selectedPresetId),
      dailyGoalMinutes: goalMinutes,
      streakRemindersEnabled: reminders,
      onboardingComplete: true,
      starterCheckComplete: starterDone,
    });

    if (starterDone && finalOutcomes && finalOutcomes.length > 0) {
      const correctCount = finalOutcomes.filter((o) => o.correct).length;
      onComplete({
        outcomes: finalOutcomes,
        xpEarned: 15 + correctCount * 5 + (teaserCorrect ? 10 : 0),
        sparksEarned: 3 + (teaserCorrect ? 2 : 0),
        teaserSolved: teaserCorrect,
        widgetPinned,
      });
    } else {
      onComplete({
        outcomes: [],
        xpEarned: teaserCorrect ? 10 : 0,
        sparksEarned: teaserCorrect ? 2 : 0,
        teaserSolved: teaserCorrect,
        widgetPinned,
      });
    }
  };

  const calibratedPreview = useMemo(() => {
    const baseline = createBaselineAreas();
    const calibratedAreas = applyStarterCalibration(baseline, outcomes);
    const telemetry = computeCalibratedIqTelemetry(
      calibratedAreas,
      outcomes.length > 0 ? 1 : 0
    );
    const correctCount = outcomes.filter((o) => o.correct).length;
    return {
      calibratedAreas,
      telemetry,
      correctCount,
      xpEarned: 15 + correctCount * 5 + (teaserCorrect ? 10 : 0),
      sparksEarned: 3 + (teaserCorrect ? 2 : 0),
    };
  }, [outcomes, teaserCorrect]);

  const cardMotionProps = reducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -8 },
        transition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] as const },
      };

  const projectedPuzzles30d = goalMinutes === 2 ? 90 : goalMinutes === 5 ? 180 : 420;
  const projectedWorlds30d = goalMinutes === 2 ? 2 : goalMinutes === 5 ? 4 : 7;

  // ── 1. MAGNETIC WELCOME HERO ──────────────────────────────────────────────
  if (step === 'WELCOME') {
    return (
      <div className="min-h-[100dvh] relative overflow-hidden bg-[var(--kq-bg)] flex flex-col justify-between p-4 sm:p-6">
        {/* Subtle atmospheric lighting backdrop */}
        <div
          className="pointer-events-none fixed inset-0 opacity-65 dark:opacity-40"
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(620px circle at 18% 12%, rgba(92,17,237,0.16), transparent 60%), radial-gradient(520px circle at 86% 82%, rgba(206,248,24,0.18), transparent 58%)',
          }}
        />

        {/* Top bar */}
        <header className="relative z-10 w-full max-w-5xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[#5C11ED] text-[#CEF818] flex items-center justify-center shadow-sm">
              <Brain className="w-5 h-5" />
            </div>
            <span className="font-display font-extrabold text-xl tracking-tight text-[#5C11ED] dark:text-[#CEF818]">
              KnowIQ
            </span>
          </div>

          <label className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] text-xs font-bold text-[var(--kq-text)] shadow-xs">
            <Globe2 className="w-4 h-4 text-[#5C11ED] dark:text-[#CEF818] shrink-0" />
            <select
              aria-label={copy.languageLabel}
              value={language}
              onChange={(e) => {
                const nextLang = e.target.value as AppLanguage;
                setLanguage(nextLang);
                onUpdateProfile({ language: nextLang });
              }}
              className="bg-transparent text-xs font-bold text-[var(--kq-text)] focus:outline-none cursor-pointer"
            >
              {VIDEO_LANGUAGES.map((l) => (
                <option
                  key={l.code}
                  value={l.code}
                  className="bg-[var(--kq-surface)] text-[var(--kq-text)]"
                >
                  {l.label}
                </option>
              ))}
            </select>
          </label>
        </header>

        {/* Centered Magnetic Focal Stage */}
        <main className="relative z-10 flex-1 flex items-center justify-center py-6">
          <motion.div
            key="welcome-hero"
            {...cardMotionProps}
            className="w-full max-w-md md:max-w-lg rounded-3xl bg-[var(--kq-surface)]/95 backdrop-blur-md border border-[var(--kq-border)] p-6 sm:p-9 text-center shadow-xl space-y-6"
          >
            {/* Glowing Mascot Stage */}
            <div className="relative mx-auto w-36 h-36 flex items-center justify-center">
              <div
                className="absolute inset-1 rounded-full opacity-25 dark:opacity-35"
                style={{
                  background:
                    'radial-gradient(circle, rgba(92,17,237,0.65) 0%, rgba(206,248,24,0.45) 55%, transparent 75%)',
                }}
              />
              <div className="relative animate-kq-float">
                <QuoMascot expression="WELCOME" size={118} />
              </div>
            </div>

            <div className="space-y-2.5">
              <h1 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight text-[var(--kq-text)] leading-[1.12] [text-wrap:balance]">
                {copy.appTagline}
              </h1>
              <p className="text-sm sm:text-base text-[var(--kq-muted)] leading-relaxed max-w-sm mx-auto">
                {copy.openingChallengePrompt}
              </p>

              {/* Quiet inline metadata (zero static pills) */}
              <p className="pt-1 text-xs font-semibold text-[var(--kq-muted)] tracking-wide">
                12 Adventure Worlds · 13 Mind Skills · 100% Offline-Ready
              </p>

              {profile.referredByCode && (
                <div className="pt-1 flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  <Ticket className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Invite {profile.referredByCode} active · +15 Welcome Sparks waiting
                  </span>
                </div>
              )}
            </div>

            {/* Dominant Thumb-Zone Primary Action */}
            <div className="space-y-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setTeaserAnswer(EMPTY_ANSWER);
                  setTeaserChecked(false);
                  setTeaserCorrect(false);
                  setTeaserFireworks(false);
                  setStep('TEASER_PUZZLE');
                }}
                className="w-full min-h-[56px] px-5 rounded-2xl bg-[#5C11ED] hover:bg-[#490CC2] text-white font-display font-extrabold text-base sm:text-lg tracking-wide flex items-center justify-center gap-2 shadow-[0_4px_0_#3A0AA8] active:translate-y-[2px] active:shadow-[0_2px_0_#3A0AA8] transition-all cursor-pointer"
              >
                <Sparkles className="w-5 h-5 text-[#CEF818] shrink-0" />
                <span>Play 15-Second Brain Warm-Up</span>
                <ArrowRight className="w-5 h-5 shrink-0" />
              </button>

              <p className="text-xs text-[var(--kq-muted)]">
                Zero sign-up wall · Feel your first spark immediately
              </p>
            </div>
          </motion.div>
        </main>

        <footer className="relative z-10 text-center text-[11px] text-[var(--kq-muted)] pb-1">
          Adaptive cognitive play for ages 3 to 99 · Private by default
        </footer>
      </div>
    );
  }

  // ── 2. PLAY-FIRST "AHA!" VISUAL TEASER PUZZLE ──────────────────────────────
  if (step === 'TEASER_PUZZLE') {
    const canCheckTeaser = teaserAnswer.selectedMcqIndex !== null;
    return (
      <div className="min-h-[100dvh] bg-[var(--kq-bg)] flex items-center justify-center p-3 sm:p-5">
        <FireworksCanvas active={teaserFireworks} />
        <motion.div
          key="teaser-puzzle"
          {...cardMotionProps}
          className="w-full max-w-lg rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 sm:p-7 shadow-xl space-y-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStep('WELCOME')}
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[var(--kq-text)] hover:bg-[var(--kq-surface-tint)]"
                aria-label="Back"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C11ED] dark:text-[#CEF818]">
                  Instant Brain Spark
                </p>
                <p className="text-xs font-semibold text-[var(--kq-muted)]">
                  Spot the missing pattern tile
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStep('MIND_GOAL')}
              className="min-h-[44px] px-3 rounded-xl text-xs font-bold text-[var(--kq-muted)] hover:text-[var(--kq-text)] hover:bg-[var(--kq-surface-tint)]"
            >
              {copy.skipLabel}
            </button>
          </div>

          <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[var(--kq-surface-tint)]">
            <QuoMascot
              expression={
                !teaserChecked ? 'THINKING' : teaserCorrect ? 'CELEBRATE' : 'ENCOURAGE'
              }
              size={56}
            />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-[var(--kq-text)] leading-snug">
                {teaserQuestion.stem}
              </h2>
              {teaserChecked && (
                <p
                  className={`text-xs font-bold mt-1 ${
                    teaserCorrect
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {teaserCorrect
                    ? 'First Spark Unlocked! +10 Bonus XP & +2 Sparks added to your start.'
                    : `${copy.wrongAnswerReassure} ${teaserQuestion.explanationSteps[0]}`}
                </p>
              )}
            </div>
          </div>

          <QuestionInteractiveArea
            question={teaserQuestion}
            answerState={teaserAnswer}
            onChange={setTeaserAnswer}
            disabled={teaserChecked}
            memoryFlashVisible={false}
            onReplayMemoryFlash={() => {}}
          />

          {!teaserChecked ? (
            <button
              type="button"
              disabled={!canCheckTeaser}
              onClick={() => {
                const ok = evaluateAnswer(teaserQuestion, teaserAnswer);
                setTeaserCorrect(ok);
                setTeaserChecked(true);
                if (ok) {
                  setTeaserFireworks(true);
                }
                playFeedbackSound(ok ? 'celebrate' : 'wrong', soundEnabled, ok ? 2 : 0);
              }}
              className="w-full min-h-[52px] rounded-2xl bg-[#5C11ED] hover:bg-[#490CC2] disabled:opacity-40 text-white font-display font-bold text-base shadow-[0_4px_0_#3A0AA8] active:translate-y-[2px] active:shadow-[0_2px_0_#3A0AA8] transition-all cursor-pointer"
            >
              {copy.checkAnswer}
            </button>
          ) : (
            <div className="space-y-2.5">
              {teaserCorrect ? (
                <div className="px-4 py-3 rounded-2xl bg-emerald-500/12 border border-emerald-500/30 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>Sharp Pattern Instinct · Ready for your custom plan</span>
                  </div>
                  <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums shrink-0">
                    +10 XP
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setTeaserAnswer(EMPTY_ANSWER);
                    setTeaserChecked(false);
                    setTeaserCorrect(false);
                  }}
                  className="w-full min-h-[44px] rounded-2xl border border-[var(--kq-border)] bg-[var(--kq-bg)] text-xs font-bold text-[var(--kq-text)] hover:border-[#5C11ED]/50 transition-colors"
                >
                  Try Another Guess
                </button>
              )}

              <button
                type="button"
                onClick={() => setStep('MIND_GOAL')}
                className="w-full min-h-[52px] rounded-2xl bg-[#5C11ED] hover:bg-[#490CC2] text-white font-display font-bold text-base flex items-center justify-center gap-2 shadow-[0_4px_0_#3A0AA8] active:translate-y-[2px] active:shadow-[0_2px_0_#3A0AA8] transition-all cursor-pointer"
              >
                <span>Personalize My Mind Plan</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </motion.div>
      </div>
    );
  }

  const previewAvatar = pickAvatarForUser(gender, selectedPresetId);
  const genderPresets = AVATAR_3D_PRESETS.filter((p) => p.genderHint === gender);

  return (
    <div className="min-h-[100dvh] relative bg-[var(--kq-bg)] flex items-center justify-center p-3 sm:p-5">
      <FireworksCanvas active={step === 'STARTER_RESULTS'} />

      <div
        className={`relative z-10 w-full ${
          step === 'STARTER_QUIZ' || step === 'STARTER_RESULTS' ? 'max-w-lg' : 'max-w-md'
        } rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 sm:p-7 shadow-xl space-y-5`}
      >
        {stepNumber > 0 && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (step === 'MIND_GOAL') setStep('TEASER_PUZZLE');
                else if (step === 'WHO_ARE_YOU') setStep('MIND_GOAL');
                else if (step === 'AGE_LANG_COUNTRY') setStep('WHO_ARE_YOU');
                else if (step === 'DAILY_TIME') setStep('AGE_LANG_COUNTRY');
                else if (step === 'NOTIFICATIONS_WIDGET') setStep('DAILY_TIME');
                else if (step === 'STARTER_READY') setStep('NOTIFICATIONS_WIDGET');
              }}
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[var(--kq-text)] hover:bg-[var(--kq-surface-tint)]"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex-1 h-2.5 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#5C11ED] to-[#8C45FF] rounded-full transition-all duration-300"
                style={{ width: `${(stepNumber / TOTAL_SETUP_STEPS) * 100}%` }}
              />
            </div>
            <span className="text-xs font-bold text-[var(--kq-muted)] tabular-nums">
              {stepNumber} / {TOTAL_SETUP_STEPS}
            </span>
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* ── STEP 1/6: PERSONAL MIND GOAL (Commitment & Consistency) ── */}
          {step === 'MIND_GOAL' && (
            <motion.div key="mind-goal" {...cardMotionProps} className="space-y-4">
              <div className="flex items-center gap-3">
                <QuoMascot expression="PROUD" size={56} />
                <div>
                  <h2 className="text-xl font-display font-extrabold text-[var(--kq-text)] leading-tight">
                    What brings you to KnowIQ?
                  </h2>
                  <p className="text-xs text-[var(--kq-muted)] mt-0.5">
                    Pick your primary focus — we tailor your first worlds around it.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {MIND_GOALS.map((goal) => {
                  const active = selectedGoalId === goal.id;
                  return (
                    <button
                      type="button"
                      key={goal.id}
                      onClick={() => {
                        setSelectedGoalId(goal.id);
                      }}
                      className={`w-full min-h-[64px] px-4 py-3 rounded-2xl border-2 text-left flex items-center gap-3.5 transition-all cursor-pointer ${
                        active
                          ? 'border-[#5C11ED] bg-[#5C11ED]/10 shadow-xs'
                          : 'border-[var(--kq-border)] bg-[var(--kq-bg)] hover:border-[#5C11ED]/45'
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                          active
                            ? 'bg-[#5C11ED] text-[#CEF818]'
                            : 'bg-[var(--kq-surface)] text-[#5C11ED] dark:text-[#B79CFF] border border-[var(--kq-border)]'
                        }`}
                      >
                        {goal.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm text-[var(--kq-text)] leading-snug">
                          {goal.title}
                        </p>
                        <p className="text-xs text-[var(--kq-muted)] leading-snug mt-0.5">
                          {goal.subtitle}
                        </p>
                      </div>
                      {active && (
                        <CheckCircle2 className="w-5 h-5 text-[#5C11ED] dark:text-[#CEF818] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="px-3.5 py-2.5 rounded-2xl bg-[var(--kq-surface-tint)] text-xs font-medium text-[var(--kq-text)] leading-relaxed">
                {activeGoal.coachNote}
              </div>

              <button
                type="button"
                onClick={() => setStep('WHO_ARE_YOU')}
                className="w-full min-h-[52px] rounded-2xl bg-[#5C11ED] hover:bg-[#490CC2] text-white font-display font-bold text-base shadow-[0_4px_0_#3A0AA8] active:translate-y-[2px] active:shadow-[0_2px_0_#3A0AA8] transition-all cursor-pointer"
              >
                {copy.continueText}
              </button>
            </motion.div>
          )}

          {/* ── STEP 2/6: WHO ARE YOU (Live Identity Card + 27 3D Avatars + Optional Invite) ── */}
          {step === 'WHO_ARE_YOU' && (
            <motion.div key="who-are-you" {...cardMotionProps} className="space-y-4">
              <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-[var(--kq-surface-tint)] border border-[#5C11ED]/15">
                <AvatarPortrait
                  recipe={previewAvatar}
                  size={68}
                  roundedSquare
                  xp={teaserCorrect ? 10 : 0}
                  showLevelBadge
                />
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-xl font-display font-extrabold text-[var(--kq-text)] truncate">
                    {name.trim() ? `Meet ${name.trim()}` : copy.whoAreYou}
                  </h2>
                  <p className="text-xs font-semibold text-[var(--kq-muted)] truncate">
                    {activeGoal.focusAreas}
                  </p>
                </div>
              </div>

              <div className="relative">
                <User className="w-4 h-4 text-[var(--kq-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={copy.yourNamePlaceholder}
                  maxLength={28}
                  className="w-full min-h-[48px] pl-10 pr-4 rounded-2xl bg-[var(--kq-bg)] border-2 border-[#5C11ED]/45 text-[var(--kq-text)] font-bold focus:outline-none focus:border-[#5C11ED]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                {([
                  { id: 'Female', label: copy.femaleLabel },
                  { id: 'Male', label: copy.maleLabel },
                  { id: 'Other', label: copy.otherLabel },
                ] as { id: GenderOption; label: string }[]).map((g) => {
                  const selected = gender === g.id;
                  return (
                    <button
                      type="button"
                      key={g.id}
                      onClick={() => {
                        setGender(g.id);
                        const first = AVATAR_3D_PRESETS.find((p) => p.genderHint === g.id);
                        if (first) setSelectedPresetId(first.id);
                      }}
                      className={`min-h-[46px] px-2.5 py-2 rounded-2xl border-2 flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        selected
                          ? 'border-[#5C11ED] bg-[#5C11ED]/10 text-[#5C11ED] dark:text-[#CEF818]'
                          : 'border-[var(--kq-border)] bg-[var(--kq-bg)] text-[var(--kq-text)]'
                      }`}
                    >
                      <span className="font-bold text-xs sm:text-sm">{g.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[var(--kq-muted)]">
                    {copy.editAvatar} ({genderPresets.length})
                  </p>
                  <span className="text-[11px] font-semibold text-[var(--kq-muted)]">
                    Tap to equip
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {genderPresets.map((p) => {
                    const active = (previewAvatar.portraitPresetId ?? '') === p.id;
                    return (
                      <button
                        type="button"
                        key={p.id}
                        onClick={() => {
                          setSelectedPresetId(p.id);
                        }}
                        className={`relative p-1.5 rounded-2xl border-2 text-center space-y-1 transition-all cursor-pointer ${
                          active
                            ? 'border-[#5C11ED] bg-[#5C11ED]/10 scale-[1.02] shadow-xs'
                            : 'border-[var(--kq-border)] bg-[var(--kq-bg)] hover:border-[#5C11ED]/40'
                        }`}
                      >
                        {active && (
                          <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#5C11ED] text-[#CEF818] flex items-center justify-center shadow-sm">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                        <img
                          src={p.src}
                          alt={p.label}
                          referrerPolicy="no-referrer"
                          className="w-full aspect-square rounded-xl object-cover"
                        />
                        <p className="text-[11px] font-bold text-[var(--kq-text)] truncate">
                          {p.label}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* First-time startup referral code (never asked again after onboarding) */}
              <div className="pt-0.5">
                {profile.referredByCode ? (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    <Ticket className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Code {profile.referredByCode} applied · +15 Welcome Sparks on start
                    </span>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setInviteOpen((v) => !v)}
                      className="inline-flex items-center gap-1.5 min-h-[44px] text-xs font-bold text-[#5C11ED] dark:text-[#B79CFF] hover:underline"
                    >
                      <Ticket className="w-3.5 h-3.5" />
                      <span>Have an {copy.inviteCodeLabel.toLowerCase()}?</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${inviteOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {inviteOpen && (
                      <div className="mt-1">
                        <input
                          value={inviteInput}
                          onChange={(e) =>
                            setInviteInput(
                              e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '')
                            )
                          }
                          placeholder="e.g. AB47CD"
                          maxLength={12}
                          className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] text-sm text-[var(--kq-text)] font-bold tracking-widest uppercase focus:outline-none focus:border-[#5C11ED]"
                        />
                      </div>
                    )}
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  const trimmed = inviteInput.trim();
                  if (trimmed && trimmed !== profile.referredByCode) {
                    onApplyInviteCode(trimmed);
                  }
                  setStep('AGE_LANG_COUNTRY');
                }}
                className="w-full min-h-[52px] rounded-2xl bg-[#5C11ED] hover:bg-[#490CC2] text-white font-display font-bold text-base shadow-[0_4px_0_#3A0AA8] active:translate-y-[2px] active:shadow-[0_2px_0_#3A0AA8] transition-all cursor-pointer"
              >
                {copy.continueText}
              </button>
            </motion.div>
          )}

          {/* ── STEP 3/6: AGE, OPTIONAL EMAIL, LANGUAGE & COUNTRY ── */}
          {step === 'AGE_LANG_COUNTRY' && (
            <motion.div key="age-lang-country" {...cardMotionProps} className="space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#5C11ED]/10 text-[#5C11ED] dark:text-[#CEF818] flex items-center justify-center shrink-0">
                  <Globe2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-display font-extrabold text-[var(--kq-text)]">
                    {copy.ageLangCountry}
                  </h2>
                  <p className="text-xs text-[var(--kq-muted)]">
                    Tunes puzzle difficulty and reading comfort automatically
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[var(--kq-text)]">Age (3–99)</label>
                  <span className="text-[11px] font-semibold text-[var(--kq-muted)]">
                    {age < 13 ? 'Explorer Mode' : age < 18 ? 'Teen Mode' : '18+ Adult Mode'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const next = Math.max(3, age - 1);
                      setAge(next);
                      setAgeInput(String(next));
                    }}
                    className="w-11 h-11 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] flex items-center justify-center text-[var(--kq-text)] hover:border-[#5C11ED]"
                    aria-label="Decrease age"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={ageInput}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/[^0-9]/g, '').slice(0, 2);
                      setAgeInput(digits);
                      const n = parseInt(digits, 10);
                      if (!Number.isNaN(n) && n >= 3 && n <= 99) {
                        setAge(n);
                      }
                    }}
                    onBlur={() => {
                      const n = parseInt(ageInput, 10);
                      const clamped = Number.isNaN(n) ? age : Math.max(3, Math.min(99, n));
                      setAge(clamped);
                      setAgeInput(String(clamped));
                    }}
                    aria-label="Age"
                    className="w-24 min-h-[46px] text-center text-2xl font-bold rounded-xl bg-[var(--kq-surface)] border-2 border-[#5C11ED] text-[var(--kq-text)] tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = Math.min(99, age + 1);
                      setAge(next);
                      setAgeInput(String(next));
                    }}
                    className="w-11 h-11 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] flex items-center justify-center text-[var(--kq-text)] hover:border-[#5C11ED]"
                    aria-label="Increase age"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                {age < 13 ? (
                  <div className="flex items-start gap-2 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
                    <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>Safe Explorer Mode enabled automatically for learners under 13.</span>
                  </div>
                ) : (
                  <p className="text-[11px] text-[var(--kq-muted)]">
                    Default is 18+ Adult when no email is entered. Set age under 13 for Safe Explorer Mode.
                  </p>
                )}
              </div>

              <div className="p-3.5 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-[var(--kq-text)]">
                    Email <span className="font-normal text-[var(--kq-muted)]">(Optional)</span>
                  </label>
                  <span className="text-[10px] font-semibold text-[var(--kq-muted)]">
                    Skip for 18+ Guest
                  </span>
                </div>
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="you@example.com (leave blank for 18+ default)"
                  maxLength={160}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] text-sm font-medium text-[var(--kq-text)] focus:outline-none focus:border-[#5C11ED]"
                />
              </div>

              <div className="p-3.5 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-[var(--kq-text)] mb-1">
                    <Globe2 className="w-3.5 h-3.5 text-[#5C11ED] dark:text-[#CEF818]" />{' '}
                    {copy.languageLabel}
                  </label>
                  <select
                    value={language}
                    onChange={(e) => {
                      const nextLang = e.target.value as AppLanguage;
                      setLanguage(nextLang);
                      onUpdateProfile({ language: nextLang });
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] text-sm font-bold text-[var(--kq-text)]"
                  >
                    {VIDEO_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--kq-text)] mb-1">
                    {copy.countryLabel}
                  </label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] text-sm font-bold text-[var(--kq-text)]"
                  >
                    {VIDEO_COUNTRIES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.flag} {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStep('DAILY_TIME')}
                className="w-full min-h-[52px] rounded-2xl bg-[#5C11ED] hover:bg-[#490CC2] text-white font-display font-bold text-base shadow-[0_4px_0_#3A0AA8] active:translate-y-[2px] active:shadow-[0_2px_0_#3A0AA8] transition-all cursor-pointer"
              >
                {copy.continueText}
              </button>
            </motion.div>
          )}

          {/* ── STEP 4/6: DAILY PACE & 30-DAY GROWTH PROJECTION ── */}
          {step === 'DAILY_TIME' && (
            <motion.div key="daily-time" {...cardMotionProps} className="space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#5C11ED]/10 text-[#5C11ED] dark:text-[#CEF818] flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-display font-extrabold text-[var(--kq-text)]">
                    {copy.dailyTimeGoal}
                  </h2>
                  <p className="text-xs text-[var(--kq-muted)]">
                    Consistency beats intensity — change anytime
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {[
                  {
                    mins: 2,
                    icon: <Zap className="w-4 h-4" />,
                    title: '2 min / day · Casual',
                    desc: 'Quick daily brain spark between breaks',
                  },
                  {
                    mins: 5,
                    icon: <Flame className="w-4 h-4" />,
                    title: '5 min / day · Recommended',
                    desc: 'Sweet spot for steady 7-day streaks',
                  },
                  {
                    mins: 15,
                    icon: <Brain className="w-4 h-4" />,
                    title: '15 min / day · Deep Focus',
                    desc: 'Rapid mastery across all 13 mind skills',
                  },
                ].map((opt) => {
                  const active = goalMinutes === opt.mins;
                  return (
                    <button
                      type="button"
                      key={opt.mins}
                      onClick={() => {
                        setGoalMinutes(opt.mins);
                      }}
                      className={`w-full min-h-[60px] px-4 py-3 rounded-2xl border-2 text-left flex items-center gap-3 transition-all cursor-pointer ${
                        active
                          ? 'border-[#5C11ED] bg-[#5C11ED]/10'
                          : 'border-[var(--kq-border)] bg-[var(--kq-bg)] hover:border-[#5C11ED]/40'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          active
                            ? 'bg-[#5C11ED] text-[#CEF818]'
                            : 'bg-[var(--kq-surface)] text-[var(--kq-muted)] border border-[var(--kq-border)]'
                        }`}
                      >
                        {opt.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm text-[var(--kq-text)]">{opt.title}</p>
                        <p className="text-xs text-[var(--kq-muted)]">{opt.desc}</p>
                      </div>
                      {active && (
                        <CheckCircle2 className="w-5 h-5 text-[#5C11ED] dark:text-[#CEF818] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Dynamic 30-day momentum preview */}
              <div className="p-3.5 rounded-2xl bg-[var(--kq-surface-tint)] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C11ED] dark:text-[#CEF818]">
                    Your 30-Day Projection
                  </p>
                  <p className="text-xs font-bold text-[var(--kq-text)] mt-0.5 tabular-nums">
                    ~{projectedPuzzles30d} puzzles mastered · {projectedWorlds30d} Worlds unlocked
                  </p>
                </div>
                <Compass className="w-5 h-5 text-[#5C11ED] dark:text-[#CEF818] shrink-0" />
              </div>

              <button
                type="button"
                onClick={() => setReminders((r) => !r)}
                className="w-full min-h-[48px] p-3.5 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Bell className="w-4 h-4 text-[#5C11ED] dark:text-[#CEF818]" />
                  <span className="text-xs font-bold text-[var(--kq-text)]">
                    {copy.dailyStreakReminders}
                  </span>
                </div>
                <span
                  className={`px-3 py-1 rounded-lg text-xs font-bold ${
                    reminders
                      ? 'bg-[#5C11ED] text-white'
                      : 'bg-[var(--kq-surface)] text-[var(--kq-muted)] border border-[var(--kq-border)]'
                  }`}
                >
                  {reminders ? copy.onLabel : copy.offLabel}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setStep('BUILDING_PLAN')}
                className="w-full min-h-[52px] rounded-2xl bg-[#5C11ED] hover:bg-[#490CC2] text-white font-display font-bold text-base shadow-[0_4px_0_#3A0AA8] active:translate-y-[2px] active:shadow-[0_2px_0_#3A0AA8] transition-all cursor-pointer"
              >
                Build My Personal Plan
              </button>
            </motion.div>
          )}

          {/* ── JUSTIFICATION PAUSE: PERSONALIZED MIND PLAN REVEAL ── */}
          {step === 'BUILDING_PLAN' && (
            <motion.div
              key="building-plan"
              {...cardMotionProps}
              className="py-4 space-y-6 text-center"
            >
              <div className="flex justify-center">
                <div className="animate-kq-float">
                  <QuoMascot expression={planStage >= 3 ? 'CELEBRATE' : 'THINKING'} size={92} />
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C11ED] dark:text-[#CEF818]">
                  Crafting {displayName}&apos;s Path
                </p>
                <h2 className="text-xl sm:text-2xl font-display font-extrabold text-[var(--kq-text)]">
                  {planStage >= 3 ? 'Your Mind Plan Is Ready!' : 'Personalizing KnowIQ for You…'}
                </h2>
              </div>

              <div className="space-y-2.5 text-left">
                {[
                  {
                    done: planStage >= 1,
                    label: `Prioritizing "${activeGoal.title}" across 13 skills`,
                  },
                  {
                    done: planStage >= 2,
                    label: `Setting ${goalMinutes}-min daily pace (${age < 13 ? 'Safe Explorer' : 'Adaptive Adult'})`,
                  },
                  {
                    done: planStage >= 3,
                    label: 'Unlocking World 1 · Aurora Meadows & Day-1 Streak',
                  },
                ].map((row, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-2xl border flex items-center gap-3 transition-all ${
                      row.done
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-[var(--kq-text)]'
                        : 'bg-[var(--kq-bg)] border-[var(--kq-border)] text-[var(--kq-muted)] opacity-60'
                    }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        row.done
                          ? 'bg-emerald-500 text-white'
                          : 'bg-[var(--kq-surface-tint)] text-[var(--kq-muted)]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs sm:text-sm font-bold">{row.label}</span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setStep('NOTIFICATIONS_WIDGET')}
                className="w-full min-h-[48px] rounded-2xl bg-[#5C11ED] hover:bg-[#490CC2] text-white font-display font-bold text-sm transition-colors cursor-pointer"
              >
                {planStage >= 3 ? copy.continueText : 'Continue Now'}
              </button>
            </motion.div>
          )}

          {/* ── STEP 5/6: NOTIFICATIONS & DUOLINGO-INSPIRED HOME-SCREEN WIDGET ── */}
          {step === 'NOTIFICATIONS_WIDGET' && (
            <motion.div key="notifications-widget" {...cardMotionProps} className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-xl font-display font-extrabold text-[var(--kq-text)]">
                  Keep your Day-1 streak effortless
                </h2>
                <p className="text-xs text-[var(--kq-muted)]">
                  Learners with gentle reminders &amp; a home-screen widget build 3× longer streaks.
                </p>
              </div>

              {/* 1. Notification Permission Prompt */}
              <div className="p-3.5 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#5C11ED]/12 text-[#5C11ED] dark:text-[#CEF818] flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[var(--kq-text)]">
                      Daily Brain-Spark Notifications
                    </p>
                    <p className="text-[11px] text-[var(--kq-muted)] leading-snug">
                      One friendly nudge before your daily streak resets.
                    </p>
                  </div>
                </div>

                {notifStatus === 'granted' ? (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" /> Notifications enabled
                    </span>
                    <button
                      type="button"
                      onClick={() => setReminders((r) => !r)}
                      className="text-[11px] underline min-h-[32px] px-1"
                    >
                      {reminders ? 'Mute' : 'Unmute'}
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        setReminders(true);
                        if (typeof window === 'undefined' || !('Notification' in window)) {
                          setNotifStatus('unsupported');
                          return;
                        }
                        try {
                          const result = await Notification.requestPermission();
                          if (result === 'granted') {
                            setNotifStatus('granted');
                            setReminders(true);
                          } else {
                            setNotifStatus('denied');
                          }
                        } catch {
                          setNotifStatus('unsupported');
                        }
                      }}
                      className="min-h-[44px] px-3 rounded-xl bg-[#5C11ED] hover:bg-[#490CC2] text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      Allow Notifications
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReminders(false);
                        setNotifStatus('denied');
                      }}
                      className="min-h-[44px] px-3 rounded-xl border border-[var(--kq-border)] bg-[var(--kq-surface)] text-xs font-bold text-[var(--kq-muted)] hover:text-[var(--kq-text)] transition-colors cursor-pointer"
                    >
                      Not Now
                    </button>
                  </div>
                )}

                {notifStatus === 'denied' && (
                  <p className="text-[11px] text-[var(--kq-muted)]">
                    No problem — you can enable reminders anytime in the Me tab.
                  </p>
                )}
                {notifStatus === 'unsupported' && (
                  <p className="text-[11px] text-[var(--kq-muted)]">
                    In-app daily streak reminders are enabled for your sessions.
                  </p>
                )}
              </div>

              {/* 2. Duolingo-Inspired KnowIQ Home-Screen Progress Widget */}
              <div className="space-y-2.5">
                <KnowIQWidgetPreview
                  streakDays={1}
                  dailyGoalMinutes={goalMinutes}
                  tasksCompletedToday={teaserCorrect ? 1 : 0}
                  pinned={widgetPinned}
                />

                <div className="space-y-2">
                  <p className="text-xs font-bold text-[var(--kq-text)]">
                    Add KnowIQ&apos;s progress widget to your mobile home screen?
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setWantsWidgetGuide(true)}
                      className={`min-h-[44px] px-3 rounded-xl text-xs font-bold border-2 transition-colors cursor-pointer ${
                        wantsWidgetGuide === true
                          ? 'border-[#5C11ED] bg-[#5C11ED]/12 text-[#5C11ED] dark:text-[#CEF818]'
                          : 'border-[var(--kq-border)] bg-[var(--kq-bg)] text-[var(--kq-text)] hover:border-[#5C11ED]/50'
                      }`}
                    >
                      Yes, show me how
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setWantsWidgetGuide(false);
                        setWidgetPinned(false);
                      }}
                      className={`min-h-[44px] px-3 rounded-xl text-xs font-bold border-2 transition-colors cursor-pointer ${
                        wantsWidgetGuide === false
                          ? 'border-[#5C11ED] bg-[var(--kq-surface-tint)] text-[var(--kq-text)]'
                          : 'border-[var(--kq-border)] bg-[var(--kq-bg)] text-[var(--kq-muted)]'
                      }`}
                    >
                      Maybe later
                    </button>
                  </div>
                </div>

                {wantsWidgetGuide && (
                  <HomeWidgetSetupSteps
                    pinned={widgetPinned}
                    onConfirmPinned={() => setWidgetPinned(true)}
                  />
                )}
              </div>

              <button
                type="button"
                onClick={() => setStep('STARTER_READY')}
                className="w-full min-h-[52px] rounded-2xl bg-[#5C11ED] hover:bg-[#490CC2] text-white font-display font-bold text-base shadow-[0_4px_0_#3A0AA8] active:translate-y-[2px] active:shadow-[0_2px_0_#3A0AA8] transition-all cursor-pointer"
              >
                {copy.continueText}
              </button>
            </motion.div>
          )}

          {/* ── STEP 6/6: 5-SKILL STARTER CHECK INTRO ── */}
          {step === 'STARTER_READY' && (
            <motion.div key="starter-ready" {...cardMotionProps} className="space-y-4">
              <div className="text-center space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-[#5C11ED]/12 text-[#5C11ED] dark:text-[#CEF818] flex items-center justify-center mx-auto">
                  <Target className="w-6 h-6" />
                </div>
                <h2 className="text-xl font-display font-extrabold text-[var(--kq-text)]">
                  Unlock Your Starting Skill Index
                </h2>
                <p className="text-xs sm:text-sm text-[var(--kq-muted)] leading-relaxed">
                  Solve 5 quick interactive puzzles (~90 sec) to calibrate your brain radar, ignite
                  Day-1 Streak, and claim Starter Sparks.
                </p>
              </div>

              <div className="space-y-2">
                {STARTER_PILLARS.map((pillar, i) => (
                  <div
                    key={pillar.id}
                    className="px-3.5 py-2.5 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-lg bg-[#5C11ED]/12 text-[#5C11ED] dark:text-[#CEF818] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                        {i + 1}
                      </span>
                      <span className="text-sm font-bold text-[var(--kq-text)] truncate">
                        {pillar.title}
                      </span>
                    </div>
                    <span className="text-xs text-[var(--kq-muted)] shrink-0">
                      {pillar.subtitle}
                    </span>
                  </div>
                ))}
              </div>

              <p className="text-[11px] text-center text-[var(--kq-muted)] leading-relaxed">
                {copy.disclaimer}
              </p>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setQuizIdx(0);
                    setQuizAnswer(EMPTY_ANSWER);
                    setQuizChecked(false);
                    setQuizLastCorrect(false);
                    setQuizCombo(0);
                    setOutcomes([]);
                    questionStartedAtRef.current = Date.now();
                    setStep('STARTER_QUIZ');
                  }}
                  className="w-full min-h-[52px] rounded-2xl bg-[#5C11ED] hover:bg-[#490CC2] text-white font-display font-bold text-base shadow-[0_4px_0_#3A0AA8] active:translate-y-[2px] active:shadow-[0_2px_0_#3A0AA8] transition-all cursor-pointer"
                >
                  {copy.startChallenge}
                </button>
                <button
                  type="button"
                  onClick={() => finishOnboarding(false)}
                  className="w-full min-h-[46px] rounded-2xl border border-[var(--kq-border)] text-sm font-bold text-[var(--kq-muted)] hover:text-[var(--kq-text)] cursor-pointer"
                >
                  Jump Straight to World 1
                </button>
              </div>
            </motion.div>
          )}

          {/* ── REAL 5-DOMAIN INTERACTIVE STARTER CHECK ── */}
          {step === 'STARTER_QUIZ' && currentStarterItem && (
            <motion.div
              key={`starter-quiz-${quizIdx}`}
              {...cardMotionProps}
              className="space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="flex-1 h-2.5 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#5C11ED] to-[#8C45FF] rounded-full transition-all duration-300"
                    style={{
                      width: `${((quizIdx + (quizChecked ? 1 : 0)) / starterItems.length) * 100}%`,
                    }}
                  />
                </div>
                <span className="text-xs font-bold text-[var(--kq-muted)] tabular-nums shrink-0">
                  {quizIdx + 1} / {starterItems.length}
                </span>
                <button
                  type="button"
                  onClick={() => finishOnboarding(false)}
                  className="min-h-[36px] text-xs font-bold text-[var(--kq-muted)] hover:text-[var(--kq-text)] px-2 rounded-lg"
                >
                  {copy.skipLabel}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#5C11ED] dark:text-[#CEF818]">
                  {STARTER_PILLARS[quizIdx]?.title}
                </span>
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--kq-muted)]">
                  {quizCombo >= 2 && (
                    <span className="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-300 tabular-nums">
                      <Flame className="w-3.5 h-3.5" /> {quizCombo}× Streak
                    </span>
                  )}
                  <span>{STARTER_PILLARS[quizIdx]?.subtitle}</span>
                </div>
              </div>

              <h2 className="text-base sm:text-lg font-bold text-[var(--kq-text)] leading-snug">
                {currentStarterItem.stem}
              </h2>

              <QuestionInteractiveArea
                question={currentStarterItem}
                answerState={quizAnswer}
                onChange={setQuizAnswer}
                disabled={quizChecked}
                memoryFlashVisible={memoryFlashVisible}
                onReplayMemoryFlash={() => {
                  if (currentStarterItem.visualPayload?.kind === 'MemoryGrid') {
                    triggerMemoryFlash(currentStarterItem.visualPayload.flashMillis);
                  }
                }}
              />

              {quizChecked && (
                <div
                  className={`p-3 rounded-2xl border flex items-start gap-2.5 ${
                    quizLastCorrect
                      ? 'bg-emerald-500/10 border-emerald-500/30'
                      : 'bg-amber-500/10 border-amber-500/30'
                  }`}
                >
                  <QuoMascot expression={quizLastCorrect ? 'CELEBRATE' : 'ENCOURAGE'} size={42} />
                  <div className="space-y-0.5 text-xs">
                    <p
                      className={`font-bold ${
                        quizLastCorrect
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {quizLastCorrect ? copy.rightAnswerTitle : copy.wrongAnswerTitle}
                    </p>
                    <p className="text-[var(--kq-text)] leading-relaxed">
                      {currentStarterItem.explanationSteps[0]}
                    </p>
                  </div>
                </div>
              )}

              {!quizChecked ? (
                <button
                  type="button"
                  disabled={memoryFlashVisible || !isAnswerReady(currentStarterItem, quizAnswer)}
                  onClick={() => {
                    const ok = evaluateAnswer(currentStarterItem, quizAnswer);
                    const elapsed = Math.max(800, Date.now() - questionStartedAtRef.current);
                    const nextCombo = ok ? quizCombo + 1 : 0;
                    setQuizLastCorrect(ok);
                    setQuizCombo(nextCombo);
                    setQuizChecked(true);
                    setOutcomes((prev) => [
                      ...prev,
                      { item: currentStarterItem, correct: ok, timeTakenMs: elapsed },
                    ]);
                    playFeedbackSound(ok ? 'correct' : 'wrong', soundEnabled, nextCombo);
                  }}
                  className="w-full min-h-[52px] rounded-2xl bg-[#5C11ED] hover:bg-[#490CC2] disabled:opacity-40 text-white font-display font-bold text-base shadow-[0_4px_0_#3A0AA8] active:translate-y-[2px] active:shadow-[0_2px_0_#3A0AA8] transition-all cursor-pointer"
                >
                  {copy.checkAnswer}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (quizIdx < starterItems.length - 1) {
                      setQuizIdx((i) => i + 1);
                      setQuizAnswer(EMPTY_ANSWER);
                      setQuizChecked(false);
                      setQuizLastCorrect(false);
                    } else {
                      playFeedbackSound('celebrate', soundEnabled);
                      setStep('STARTER_RESULTS');
                    }
                  }}
                  className="w-full min-h-[52px] rounded-2xl bg-[#5C11ED] hover:bg-[#490CC2] text-white font-display font-bold text-base shadow-[0_4px_0_#3A0AA8] active:translate-y-[2px] active:shadow-[0_2px_0_#3A0AA8] transition-all cursor-pointer"
                >
                  {quizIdx < starterItems.length - 1 ? copy.continueText : copy.viewReport}
                </button>
              )}
            </motion.div>
          )}

          {/* ── GRAND FINALE: CALIBRATION REVEAL & DAY-1 STREAK IGNITION ── */}
          {step === 'STARTER_RESULTS' && (
            <motion.div key="starter-results" {...cardMotionProps} className="space-y-5">
              <div className="text-center space-y-2">
                <div className="flex items-center justify-center gap-3">
                  <AvatarPortrait
                    recipe={previewAvatar}
                    size={62}
                    roundedSquare
                    xp={calibratedPreview.xpEarned}
                    showLevelBadge
                  />
                  <QuoMascot expression="CELEBRATE" size={76} />
                </div>
                <h2 className="text-xl sm:text-2xl font-display font-extrabold text-[var(--kq-text)]">
                  {displayName}&apos;s Starting Strengths
                </h2>
                <p className="text-xs sm:text-sm text-[var(--kq-muted)]">
                  Day-1 Streak ignited · Adaptive difficulty is now tuned to you.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-2xl bg-[#5C11ED]/10 border border-[#5C11ED]/25 text-center">
                  <p className="text-[11px] font-bold text-[var(--kq-muted)]">Skill Index</p>
                  <p className="text-2xl font-display font-extrabold text-[#5C11ED] dark:text-[#CEF818] tabular-nums">
                    {calibratedPreview.telemetry.skillIndex}
                  </p>
                  <p className="text-[11px] font-bold text-[var(--kq-text)]">
                    {calibratedPreview.telemetry.masteryBand}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] text-center">
                  <p className="text-[11px] font-bold text-[var(--kq-muted)]">
                    {copy.accuracyLabel}
                  </p>
                  <p className="text-2xl font-display font-extrabold text-[var(--kq-text)] tabular-nums">
                    {calibratedPreview.correctCount}/{starterItems.length}
                  </p>
                  <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                    Day 1 Streak
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-center">
                  <p className="text-[11px] font-bold text-[var(--kq-muted)]">Welcome Chest</p>
                  <p className="text-2xl font-display font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    +{calibratedPreview.xpEarned}
                  </p>
                  <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    {copy.xpLabel} · +{calibratedPreview.sparksEarned} Sparks
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {STARTER_PILLARS.map((pillar, idx) => {
                  const outcome = outcomes[idx];
                  const prog = calibratedPreview.calibratedAreas[pillar.id];
                  const lvl = areaLevelFromRating(prog?.rating ?? 840);
                  const pct = Math.max(
                    15,
                    Math.min(100, Math.round(((prog?.rating ?? 840) - 740) / 3.2))
                  );
                  return (
                    <div
                      key={pillar.id}
                      className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          {outcome?.correct ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          ) : (
                            <Sparkles className="w-4 h-4 text-[#5C11ED] dark:text-[#CEF818] shrink-0" />
                          )}
                          <span className="font-bold text-[var(--kq-text)] truncate">
                            {pillar.title}
                          </span>
                        </div>
                        <span
                          className={`font-bold shrink-0 tabular-nums ${
                            outcome?.correct
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-[var(--kq-muted)]'
                          }`}
                        >
                          {outcome?.correct ? 'Strong start' : 'Ready to grow'} · Lv.{lvl}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            outcome?.correct ? 'bg-emerald-500' : 'bg-[#5C11ED]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="text-[11px] text-center text-[var(--kq-muted)] leading-relaxed">
                {copy.disclaimer}
              </p>

              <button
                type="button"
                onClick={() => finishOnboarding(true, outcomes)}
                className="w-full min-h-[54px] rounded-2xl bg-[#5C11ED] hover:bg-[#490CC2] text-white font-display font-extrabold text-base flex items-center justify-center gap-2 shadow-[0_4px_0_#3A0AA8] active:translate-y-[2px] active:shadow-[0_2px_0_#3A0AA8] transition-all cursor-pointer"
              >
                <span>Enter World 1 · Start Adventure</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
