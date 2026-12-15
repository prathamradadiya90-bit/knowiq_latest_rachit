export type AgeModeId =
  | 'tiny'
  | 'little'
  | 'explorer'
  | 'teen'
  | 'adult'
  | 'classic'
  | 'comfort'
  | 'unknown';

export interface AgeModeSpec {
  id: AgeModeId;
  label: string;
  rangeLabel: string;
  isUnder13: boolean;
  isUnder18: boolean;
  isAdult: boolean;
}

export const AGE_MODES: Record<AgeModeId, AgeModeSpec> = {
  tiny: { id: 'tiny', label: 'Tiny', rangeLabel: '3–4', isUnder13: true, isUnder18: true, isAdult: false },
  little: { id: 'little', label: 'Little', rangeLabel: '5–7', isUnder13: true, isUnder18: true, isAdult: false },
  explorer: { id: 'explorer', label: 'Explorer', rangeLabel: '8–12', isUnder13: true, isUnder18: true, isAdult: false },
  teen: { id: 'teen', label: 'Teen', rangeLabel: '13–17', isUnder13: false, isUnder18: true, isAdult: false },
  adult: { id: 'adult', label: 'Adult', rangeLabel: '18–49', isUnder13: false, isUnder18: false, isAdult: true },
  classic: { id: 'classic', label: 'Classic', rangeLabel: '50–64', isUnder13: false, isUnder18: false, isAdult: true },
  comfort: { id: 'comfort', label: 'Comfort', rangeLabel: '65+', isUnder13: false, isUnder18: false, isAdult: true },
  unknown: { id: 'unknown', label: 'Adult (18+)', rangeLabel: '18+', isUnder13: false, isUnder18: false, isAdult: true },
};

export const DEFAULT_ADULT_AGE = 18;

export function ageToAgeMode(age: number): AgeModeId {
  if (age < 5) return 'tiny';
  if (age <= 7) return 'little';
  if (age <= 12) return 'explorer';
  if (age <= 17) return 'teen';
  if (age <= 49) return 'adult';
  if (age <= 64) return 'classic';
  return 'comfort';
}

export function effectiveAgeMode(mode: AgeModeId): AgeModeId {
  return mode === 'unknown' ? 'adult' : mode;
}

/**
 * Resolves a learner's age and tier from their account email or explicit age input.
 * If no email is provided (guest/Play Store download) or no explicit age is set,
 * KnowIQ defaults to 18+ (Adult). Explicit ages under 13 enable Safe Explorer Mode.
 */
export function resolveDefaultAgeProfile(
  email?: string,
  explicitAge?: number
): { age: number; ageMode: AgeModeId; hasEmail: boolean } {
  const hasEmail = Boolean(email && email.trim().includes('@'));
  if (typeof explicitAge === 'number' && Number.isFinite(explicitAge) && explicitAge >= 3 && explicitAge <= 99) {
    const cleanAge = Math.round(explicitAge);
    return { age: cleanAge, ageMode: ageToAgeMode(cleanAge), hasEmail };
  }
  return { age: DEFAULT_ADULT_AGE, ageMode: 'adult', hasEmail };
}

export type AppThemeMode = 'LIGHT' | 'DARK';
export type GenderOption = 'Female' | 'Male' | 'Other';

// Matches all 15 languages from A1.mp4
export type AppLanguage =
  | 'en'
  | 'zh'
  | 'hi'
  | 'es'
  | 'ar'
  | 'fr'
  | 'bn'
  | 'pt'
  | 'id'
  | 'ur'
  | 'mr'
  | 'te'
  | 'ta'
  | 'gu'
  | 'kn';

export type CognitiveAreaId =
  | 'verbal'
  | 'fluid'
  | 'working_memory'
  | 'processing_speed'
  | 'visual_spatial'
  | 'quantitative'
  | 'crystallized'
  | 'short_term'
  | 'long_term'
  | 'logic'
  | 'creativity'
  | 'family_relations'
  | 'social_iq';

export interface CognitiveAreaMeta {
  id: CognitiveAreaId;
  title: string;
  shortTitle: string;
  littleTitle: string;
  focusHint: string;
}

export const COGNITIVE_AREAS: CognitiveAreaMeta[] = [
  { id: 'verbal', title: 'Verbal Comprehension', shortTitle: 'Verbal', littleTitle: 'Word Pictures', focusHint: 'meaning & context' },
  { id: 'fluid', title: 'Fluid Reasoning', shortTitle: 'Fluid', littleTitle: 'Color Patterns', focusHint: 'spotting the rule' },
  { id: 'working_memory', title: 'Working Memory', shortTitle: 'W-Memory', littleTitle: 'Order Recall', focusHint: 'holding & reordering' },
  { id: 'processing_speed', title: 'Processing Speed', shortTitle: 'Speed', littleTitle: 'Star Search', focusHint: 'accuracy first, then pace' },
  { id: 'visual_spatial', title: 'Visual-Spatial', shortTitle: 'Spatial', littleTitle: 'Shape Fit', focusHint: 'rotation & position' },
  { id: 'quantitative', title: 'Arithmetic & Quant', shortTitle: 'Arithmetic', littleTitle: 'More or Less', focusHint: 'numbers & calculation' },
  { id: 'crystallized', title: 'General Knowledge', shortTitle: 'Knowledge', littleTitle: 'World Facts', focusHint: 'facts & science' },
  { id: 'short_term', title: 'Short-Term Recall', shortTitle: 'Recall', littleTitle: 'Grid Flash', focusHint: 'instant visual memory' },
  { id: 'long_term', title: 'Associative Retrieval', shortTitle: 'Retrieval', littleTitle: 'Pair Recall', focusHint: 'connecting pairs' },
  { id: 'logic', title: 'Logical Deduction', shortTitle: 'Logic', littleTitle: 'Belongs Together', focusHint: 'rules & ciphers' },
  { id: 'creativity', title: 'Creativity & Mind-Storming', shortTitle: 'Creativity', littleTitle: 'Idea Spark', focusHint: 'lateral out-of-box thinking' },
  { id: 'family_relations', title: 'Family & Kinship Logic', shortTitle: 'Family', littleTitle: 'Family Tree', focusHint: 'lineage & relation deduction' },
  { id: 'social_iq', title: 'Social & Emotional IQ', shortTitle: 'Social IQ', littleTitle: 'Kind Choices', focusHint: 'empathy & perspective taking' },
];

export type ScenarioCategory =
  | 'everyday'
  | 'travel'
  | 'planning'
  | 'observation'
  | 'problem_solving';

export type QuestionType =
  | 'MULTIPLE_CHOICE'
  | 'PATTERN_MATRIX'
  | 'ORDER_SEQUENCE'
  | 'PAIRS_MATCH'
  | 'MEMORY_GRID'
  | 'SYMBOL_SEARCH'
  | 'ROTATION_CHOICE'
  | 'ODD_ONE_OUT'
  | 'PICTURE_MATCH'
  | 'BALANCE_SCALE'
  | 'LOGIC_DEDUCTION'
  | 'PATH_TRACE'
  | 'GROUP_SORT';

export interface MatrixCell {
  shape: 'circle' | 'square' | 'triangle' | 'diamond';
  count: number;
  fill: 'solid' | 'striped' | 'outline';
  colorIndex: number;
  rotationDeg: number;
}

export type RoverDirection = 'N' | 'E' | 'S' | 'W';

export interface RoverCommand {
  kind: 'FORWARD' | 'RIGHT' | 'LEFT';
  steps?: number;
  label: string;
}

export type VisualPayload =
  | { kind: 'MatrixGrid'; cells: (MatrixCell | null)[] }
  | {
      kind: 'PolyominoRotation';
      targetShape: [number, number][];
      rotatedDegree: number;
      optionShapes: [number, number][][];
    }
  | {
      kind: 'MemoryGrid';
      gridSize: number;
      highlightedCells: number[];
      flashMillis: number;
    }
  | {
      kind: 'SymbolSearch';
      targetSymbol: string;
      gridSymbols: string[];
      targetIndices: number[];
    }
  | {
      kind: 'Pairs';
      leftItems: string[];
      rightItems: string[];
      correctPairs: Record<number, number>;
    }
  | {
      kind: 'Sequence';
      itemsToOrder: string[];
      expectedOrder: string[];
      reverseInstruction: boolean;
    }
  | {
      kind: 'BalanceScale';
      leftExpression: string;
      leftTargetWeight: number;
      rightBaseWeight: number;
      weightChips: number[];
      maxChips: number;
    }
  | {
      kind: 'LogicDeduction';
      rowLabels: string[];
      colLabels: string[];
      clues: string[];
      solutionRowToCol: number[];
    }
  | {
      kind: 'PathTrace';
      gridSize: number;
      startIndex: number;
      startDir: RoverDirection;
      commands: RoverCommand[];
      targetIndex: number;
      pathIndices: number[];
      blockedIndices: number[];
    }
  | {
      kind: 'GroupSort';
      promptCategoryHint: string;
      groupTitle: string;
      tiles: string[];
      correctIndices: number[];
      pickCount: number;
    };

export interface QuestionItem {
  id: string;
  area: CognitiveAreaId;
  scenarioCategory?: ScenarioCategory;
  ageModes: AgeModeId[];
  difficultyLevel: number;
  itemRating: number;
  language: string;
  type: QuestionType;
  stem: string;
  options: string[];
  correctIndex: number;
  openAnswer?: string;
  explanationSteps: string[];
  hints: string[];
  generatorName?: string;
  generatorSeed?: number;
  variantGroup: string;
  visualPayload?: VisualPayload;
  optionVisualCells?: MatrixCell[];
  choiceReason: string;
}

export interface AvatarRecipe {
  baseId: string;
  skinToneId: string;
  faceShape: string;
  eyeShape: string;
  eyeColorId: string;
  hairStyle: string;
  hairColorId: string;
  outfitTop: string;
  outfitColorId: string;
  accessory: string;
  petType: string;
  petColorId: string;
  backgroundId: string;
  frameId: string;
  portraitMode?: '3d_preset' | 'custom_photo' | 'vector';
  portraitPresetId?: string;
  customPhotoDataUrl?: string;
}

export type TextComfortScale = 'compact' | 'standard' | 'comfortable';

export interface UserProfile {
  nickname: string;
  gender: GenderOption;
  age: number;
  country: string;
  email?: string;
  ageMode: AgeModeId;
  language: AppLanguage;
  avatarRecipe: AvatarRecipe;
  dailyGoalMinutes: number;
  streakRemindersEnabled: boolean;
  onboardingComplete: boolean;
  starterCheckComplete: boolean;
  inviteCode: string;
  referredByCode: string;
  challengeWins: number;
  challengePlayed: number;
  soundEnabled?: boolean;
  textScale?: TextComfortScale;
  reducedMotion?: boolean;
  highContrast?: boolean;
}

export interface ResourceTimerState {
  hintsRemaining: number; // max 3
  hintRefillAtMs: number | null; // +6h from first use
  heartsRemaining: number; // max 5
  heartRefillAtMs: number | null; // +5h from first miss
}

export interface InviteRewardState {
  invitedFriendsTimestamps: number[]; // timestamps of active referred friends
  unlimitedHintsUntilMs: number | null;
  unlimitedHeartsUntilMs: number | null;
}

export interface AreaProgress {
  area: CognitiveAreaId;
  rating: number;
  totalAttempts: number;
  recentResults: boolean[];
  historyRatings: number[];
  starterLevel: number;
}

export interface ReviewEntry {
  variantGroup: string;
  area: CognitiveAreaId;
  intervalDays: number;
  nextReviewEpochDay: number;
  lastReviewEpochDay: number;
  consecutiveSuccesses: number;
  missesLast14Days: number;
  needsWorkedExample: boolean;
  lastAttemptDates: number[];
}

export interface DailyActivitySnapshot {
  xp: number;
  tasks: number;
  accuracySum: number;
  accuracyCount: number;
}

export type DailyPuzzleCellResult = 'clean' | 'hinted' | 'missed';

export interface DailyPuzzleRecord {
  dateKey: string;
  puzzleNumber: number;
  results: DailyPuzzleCellResult[];
  correctCount: number;
  elapsedMs: number;
}

export interface StreakState {
  currentStreak: number;
  longestStreak: number;
  completedEpochDays: number[];
  completedDateKeys?: string[];
  lastActiveDateKey?: string;
  xp: number;
  dailyXpHistory: Record<string, number>;
  dailyActivityHistory?: Record<string, DailyActivitySnapshot>;
  dailySpecialCompletedDate?: string;
  dailyPuzzleHistory?: Record<string, DailyPuzzleRecord>;
  gamesPlayed: number;
  todayTasksCompleted: number;
  todayAccuracySum: number;
  todayAccuracyCount: number;
  widgetPinned: boolean;
}

export type TaskType = 'CORE' | 'SIDE' | 'MYSTERY' | 'BOSS' | 'SECRET' | 'GUARDIAN';

export type ChapterPathTheme =
  | 'school'
  | 'jungle'
  | 'hospital'
  | 'ancient'
  | 'anatomy'
  | 'science'
  | 'computer'
  | 'cyber'
  | 'ocean'
  | 'architecture'
  | 'solar'
  | 'cosmos';

export interface UnitSubThemeSpec {
  title: string;
  subtitle: string;
  emoji: string;
  focusArea: CognitiveAreaId;
  landmarkEmojis: [string, string, string];
}

export interface WorldSpec {
  id: string;
  number: number;
  title: string;
  planetName: string;
  subtitle: string;
  themeEra: string;
  pathTheme: ChapterPathTheme;
  mainArea: CognitiveAreaId;
  guideName: string;
  guideEmoji: string;
  accentColorHex: string;
  gradientBgLight: string;
  gradientBgDark: string;
  unitSubThemes: UnitSubThemeSpec[];
  skins: string[];
}

export interface BlueprintTask {
  id: string;
  chapterId: string;
  unitId: string;
  type: TaskType;
  focusArea: CognitiveAreaId;
  intensityLabel: 'Starter' | 'Steady' | 'Focus' | 'Mastery' | 'Crown';
  questionCount13Plus: number;
  skin: string;
  baseDifficulty: number;
  funFactText: string;
  funFactSource: string;
}

export interface BlueprintUnit {
  id: string;
  chapterId: string;
  indexInChapter: number;
  title: string;
  subtitle: string;
  emoji: string;
  focusArea: CognitiveAreaId;
  landmarkEmojis: [string, string, string];
  baseDifficulty: number;
  tasks: BlueprintTask[];
}

export interface BlueprintChapter {
  spec: WorldSpec;
  units: BlueprintUnit[];
  guardianTask: BlueprintTask;
}

export interface TaskRecord {
  taskId: string;
  stars: number;
  bestAccuracyPct: number;
  playCount: number;
}

export interface GameProgressState {
  currentChapterId: string;
  currentUnitIndex: number;
  sparks: number;
  streakFreezes: number;
  doubleXpUntilMs: number | null;
  taskRecords: Record<string, TaskRecord>;
  restoredPages: string[];
  claimedDailyQuests?: Record<string, string[]>;
  claimedDailyChestDates?: string[];
  claimedCoopWeeks?: string[];
  claimedReferralBonus?: boolean;
  unlockedBadgeIds?: string[];
  bestComboEver?: number;
  totalPerfectRounds?: number;
  bossesDefeated?: number;
}

export type SessionModeId =
  | 'QUICK'
  | 'DAILY'
  | 'STARTER'
  | 'WORLD_TASK'
  | 'MISTAKE_REVIEW'
  | 'COMPETITION';

export interface CompetitionParticipant {
  id: string;
  name: string;
  isSelf: boolean;
  score: number;
  correctCount: number;
  answeredCount: number;
  finished: boolean;
  elapsedMs: number;
}

export interface CompetitionRoom {
  code: string;
  title: string;
  questionCount: number;
  maxPlayers: number; // up to 10
  status: 'LOBBY' | 'RUNNING' | 'FINISHED';
  participants: CompetitionParticipant[];
}

export interface ActiveSessionConfig {
  mode: SessionModeId;
  title: string;
  questions: QuestionItem[];
  beatLabels: string[];
  isDailySpecial?: boolean;
  dailyPuzzleNumber?: number;
  taskId?: string;
  taskType?: TaskType;
  worldId?: string;
  worldTitle?: string;
  unitTitle?: string;
  taskTip?: string;
  competitionRoom?: CompetitionRoom;
  cloudDuelRoomCode?: string;
  cloudDuelSeed?: number;
}

export interface DemoFriend {
  id: string;
  nickname: string;
  country: string;
  streak: number;
  weeklyGoalProgress: number;
  avatar: AvatarRecipe;
}
