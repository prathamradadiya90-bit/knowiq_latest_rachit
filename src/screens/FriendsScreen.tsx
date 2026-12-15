import React, { useEffect, useState } from 'react';
import {
  Award,
  Check,
  Cloud,
  Copy,
  Gift,
  Heart,
  Lightbulb,
  Link2,
  LogIn,
  RefreshCw,
  Share2,
  ShieldCheck,
  Swords,
  Ticket,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  AGE_MODES,
  AvatarRecipe,
  CompetitionParticipant,
  CompetitionRoom,
  InviteRewardState,
  UserProfile,
  effectiveAgeMode,
} from '../types/knowiq';
import {
  CloudChallengeRoom,
  CloudLeagueEntry,
  fetchMyRecentDuels,
  fetchWeeklyCohortLeague,
  getIsoWeekKey,
} from '../cloud/knowiqCloud';
import { DEMO_FRIENDS } from '../engine/worldCatalog';
import { AvatarPortrait } from '../components/AvatarRenderer';
import { ShareStoryModal } from '../components/ShareStoryModal';
import { NativeFeedAdCard } from '../components/NativeFeedAdCard';
import { formatCountdown } from './SessionScreen';
import { getCopyDeck } from '../data/i18n';
import { copyTextSafely } from '../utils/clipboard';
import { isValidDuelRoomCode } from '../utils/stateSanitizer';

const BOT_COMPETITORS = [
  'Aman',
  'Priya',
  'Kenji',
  'Sophia',
  'Lucas',
  'Min-Jun',
  'Chloé',
  'Omar',
  'Maya',
];

export interface LeagueSpec {
  tier: number;
  name: string;
  emoji: string;
  minWeeklyXp: number;
  tagline: string;
}

export const KNOWIQ_LEAGUES: LeagueSpec[] = [
  { tier: 1, name: 'Spark League', emoji: '🌱', minWeeklyXp: 0, tagline: 'Starting League' },
  { tier: 2, name: 'Pulse League', emoji: '⚡', minWeeklyXp: 80, tagline: 'Steady Habit' },
  { tier: 3, name: 'Orbit League', emoji: '🪐', minWeeklyXp: 180, tagline: 'Fast Thinker' },
  { tier: 4, name: 'Nova League', emoji: '🌟', minWeeklyXp: 320, tagline: 'Sharp Mind' },
  { tier: 5, name: 'Apex Crown League', emoji: '👑', minWeeklyXp: 500, tagline: 'Top Summit' },
];

export function getLeagueForWeeklyXp(weeklyXp: number): LeagueSpec {
  let active = KNOWIQ_LEAGUES[0];
  for (const l of KNOWIQ_LEAGUES) {
    if (weeklyXp >= l.minWeeklyXp) active = l;
  }
  return active;
}

interface ScorecardData {
  isSelf: boolean;
  nickname: string;
  country: string;
  avatar: AvatarRecipe;
  iqIndex: number;
  knowledgeLevel: number;
  tasksCompleted: number;
  streakDays: number;
  weeklyXp: number;
  totalXp: number;
  league: LeagueSpec;
}

export const FriendsScreen: React.FC<{
  profile: UserProfile;
  weeklyXp: number;
  totalXp: number;
  streakDays: number;
  iqIndex: number;
  knowledgeLevel: number;
  tasksCompleted: number;
  calibrationLabel: string;
  topSkill: string;
  percentileLabel: string;
  chapterTitle: string;
  inviteRewards: InviteRewardState;
  unlimitedHintsActive: boolean;
  unlimitedHeartsActive: boolean;
  cloudUid?: string | null;
  claimedCoopWeeks?: string[];
  onClaimWeeklyCoop?: (weekKey: string, sparks: number, doubleXpMinutes: number) => void;
  onSignInGoogle?: () => Promise<void>;
  onCreateCloudDuel?: (questionCount: 5 | 8 | 10) => Promise<void>;
  onOpenCloudDuel?: (roomCode: string) => void;
  onSimulateFriendJoin: () => void;
  onStartCompetition: (room: CompetitionRoom) => void;
  onReturnHome?: () => void;
}> = ({
  profile,
  weeklyXp,
  totalXp,
  streakDays,
  iqIndex,
  knowledgeLevel,
  tasksCompleted,
  calibrationLabel,
  topSkill,
  percentileLabel,
  chapterTitle,
  inviteRewards,
  unlimitedHintsActive,
  unlimitedHeartsActive,
  cloudUid,
  claimedCoopWeeks = [],
  onClaimWeeklyCoop,
  onSignInGoogle,
  onCreateCloudDuel,
  onOpenCloudDuel,
  onSimulateFriendJoin,
  onStartCompetition,
  onReturnHome,
}) => {
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [copiedCodeOnly, setCopiedCodeOnly] = useState(false);
  const [copiedComp, setCopiedComp] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [cloudDuelCodeInput, setCloudDuelCodeInput] = useState('');
  const [joinMessage, setJoinMessage] = useState<string | null>(null);
  const [nudgedId, setNudgedId] = useState<string | null>(null);
  const [selectedScorecard, setSelectedScorecard] = useState<ScorecardData | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [nowMs, setNowMs] = useState(Date.now());
  const [cloudLeague, setCloudLeague] = useState<CloudLeagueEntry[]>([]);
  const [loadingLeague, setLoadingLeague] = useState(false);
  const [recentDuels, setRecentDuels] = useState<CloudChallengeRoom[]>([]);
  const [creatingCloudDuel, setCreatingCloudDuel] = useState(false);
  const [cloudQuestionCount, setCloudQuestionCount] = useState<5 | 8 | 10>(5);
  const [duelError, setDuelError] = useState<string | null>(null);

  const [compCode, setCompCode] = useState(() => `COMP-${Math.floor(1000 + Math.random() * 9000)}`);
  const [questionCount, setQuestionCount] = useState<5 | 8 | 10>(5);
  const [playerCount, setPlayerCount] = useState<number>(4);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!selectedScorecard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedScorecard(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedScorecard]);

  const effMode = effectiveAgeMode(profile.ageMode);
  const isChildSafe = AGE_MODES[effMode].isUnder13;
  const copy = getCopyDeck(profile.language);

  const loadCloudSocial = async () => {
    if (!cloudUid || isChildSafe) return;
    setLoadingLeague(true);
    try {
      const [entries, duels] = await Promise.all([
        fetchWeeklyCohortLeague(getIsoWeekKey()),
        fetchMyRecentDuels(cloudUid),
      ]);
      setCloudLeague(entries);
      setRecentDuels(duels);
    } catch {
      // Offline or permission fallback — local practice cohort remains available
    } finally {
      setLoadingLeague(false);
    }
  };

  useEffect(() => {
    void loadCloudSocial();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cloudUid, isChildSafe]);

  const oneWeekAgo = nowMs - 7 * 24 * 3600 * 1000;
  const weeklyInvites = inviteRewards.invitedFriendsTimestamps.filter((t) => t >= oneWeekAgo).length;
  const totalInvites = inviteRewards.invitedFriendsTimestamps.length;

  const currentLeague = getLeagueForWeeklyXp(weeklyXp);
  const nextLeague = KNOWIQ_LEAGUES.find((l) => l.tier === currentLeague.tier + 1) ?? null;

  const LEAGUE_RIVAL_BASES: Record<number, { id: string; name: string; xp: number }[]> = {
    1: [
      { id: 'l1', name: 'Min-Jun', xp: 75 },
      { id: 'l2', name: 'Kenji', xp: 55 },
      { id: 'l3', name: 'Aman', xp: 40 },
      { id: 'l4', name: 'Priya', xp: 25 },
      { id: 'l5', name: 'Sophia', xp: 10 },
    ],
    2: [
      { id: 'l1', name: 'Min-Jun', xp: 170 },
      { id: 'l2', name: 'Kenji', xp: 150 },
      { id: 'l3', name: 'Aman', xp: 130 },
      { id: 'l4', name: 'Priya', xp: 105 },
      { id: 'l5', name: 'Sophia', xp: 85 },
    ],
    3: [
      { id: 'l1', name: 'Min-Jun', xp: 305 },
      { id: 'l2', name: 'Kenji', xp: 275 },
      { id: 'l3', name: 'Aman', xp: 245 },
      { id: 'l4', name: 'Priya', xp: 215 },
      { id: 'l5', name: 'Sophia', xp: 190 },
    ],
    4: [
      { id: 'l1', name: 'Min-Jun', xp: 485 },
      { id: 'l2', name: 'Kenji', xp: 445 },
      { id: 'l3', name: 'Aman', xp: 405 },
      { id: 'l4', name: 'Priya', xp: 365 },
      { id: 'l5', name: 'Sophia', xp: 330 },
    ],
    5: [
      { id: 'l1', name: 'Min-Jun', xp: 760 },
      { id: 'l2', name: 'Kenji', xp: 680 },
      { id: 'l3', name: 'Aman', xp: 615 },
      { id: 'l4', name: 'Priya', xp: 560 },
      { id: 'l5', name: 'Sophia', xp: 515 },
    ],
  };

  const tierRivals = LEAGUE_RIVAL_BASES[currentLeague.tier] ?? LEAGUE_RIVAL_BASES[1];
  const realCloudOthers = cloudLeague
    .filter((entry) => entry.userId !== cloudUid)
    .map((entry) => ({
      id: `cloud_${entry.userId}`,
      name: `${entry.nickname}`,
      xp: entry.weeklyXp,
      isSelf: false,
      isLivePlayer: true,
    }));

  const neededAiFill = Math.max(0, 5 - realCloudOthers.length);
  const aiFillRows = tierRivals.slice(0, neededAiFill).map((r) => ({
    ...r,
    isSelf: false,
    isLivePlayer: false,
  }));

  const leagueRows = [
    {
      id: 'self',
      name: `${profile.nickname || 'You'} (You)`,
      xp: weeklyXp,
      isSelf: true,
      isLivePlayer: Boolean(cloudUid),
    },
    ...realCloudOthers,
    ...aiFillRows,
  ].sort((a, b) => (b.xp !== a.xp ? b.xp - a.xp : a.isSelf ? -1 : 1));

  const currentWeekKey = getIsoWeekKey();
  const coopTarget = 180;
  const coopProgress = Math.min(coopTarget, weeklyXp + 75);
  const coopReady = coopProgress >= coopTarget;
  const coopClaimed = claimedCoopWeeks.includes(currentWeekKey);
  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/invite/${profile.inviteCode}`
      : `https://knowiq.app/invite/${profile.inviteCode}`;

  const selfScorecard: ScorecardData = {
    isSelf: true,
    nickname: profile.nickname || 'Explorer',
    country: profile.country,
    avatar: profile.avatarRecipe,
    iqIndex,
    knowledgeLevel,
    tasksCompleted,
    streakDays,
    weeklyXp,
    totalXp,
    league: currentLeague,
  };

  const regenerateCompCode = () => {
    setCompCode(`COMP-${Math.floor(1000 + Math.random() * 9000)}`);
  };

  const launchCompetitionExam = (overrideCode?: string) => {
    const count = Math.max(2, Math.min(10, playerCount));
    const participants: CompetitionParticipant[] = [
      {
        id: 'self',
        name: profile.nickname || 'You',
        isSelf: true,
        score: 0,
        correctCount: 0,
        answeredCount: 0,
        finished: false,
        elapsedMs: 0,
      },
      ...BOT_COMPETITORS.slice(0, count - 1).map((name, i) => ({
        id: `peer_${i}`,
        name,
        isSelf: false,
        score: 0,
        correctCount: 0,
        answeredCount: 0,
        finished: false,
        elapsedMs: 0,
      })),
    ];

    onStartCompetition({
      code: overrideCode || compCode,
      title: `Practice Duel (${count - 1} AI Rivals)`,
      questionCount,
      maxPlayers: 10,
      status: 'RUNNING',
      participants,
    });
  };

  if (isChildSafe) {
    return (
      <div className="max-w-xl mx-auto space-y-4">
        <div className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-display font-bold text-[var(--kq-text)]">
                Safe Explorer Mode Active
              </h1>
              <p className="text-xs text-[var(--kq-muted)]">
                Protected learning space for ages under 13
              </p>
            </div>
          </div>

          <p className="text-sm text-[var(--kq-text)] leading-relaxed">
            Social leagues, invite codes, external sharing links, and multiplayer prompts are turned off automatically so young learners can focus without pressure or outside links.
          </p>

          <div className="rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] p-3.5 space-y-1.5 text-xs text-[var(--kq-muted)]">
            <p className="font-bold text-[var(--kq-text)]">Included in Safe Explorer Mode</p>
            <p>All 12 cognitive worlds · Global Daily Puzzle · Personal Growth Pillars · Avatar Studio</p>
            <p>Parents can adjust age settings anytime under the Me tab via the Parent Gate.</p>
          </div>

          {onReturnHome && (
            <button
              onClick={onReturnHome}
              className="w-full min-h-[44px] rounded-2xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white font-bold text-sm transition-colors"
            >
              Back to Learning Worlds
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {showShareModal && (
        <ShareStoryModal
          nickname={selfScorecard.nickname}
          avatarRecipe={selfScorecard.avatar}
          xp={selfScorecard.totalXp}
          streakDays={selfScorecard.streakDays}
          chapterTitle={chapterTitle}
          inviteCode={profile.inviteCode}
          iqIndex={selfScorecard.iqIndex}
          knowledgeLevel={selfScorecard.knowledgeLevel}
          tasksCompleted={selfScorecard.tasksCompleted}
          leagueName={`${currentLeague.emoji} ${currentLeague.name}`}
          calibrationLabel={calibrationLabel}
          topSkill={topSkill}
          percentileLabel={percentileLabel}
          headline={`${currentLeague.emoji} ${currentLeague.name}`}
          language={profile.language}
          onClose={() => setShowShareModal(false)}
        />
      )}

      {/* Detailed Friend / Player Scorecard Modal */}
      {selectedScorecard && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={selectedScorecard.isSelf ? copy.myScorecard : selectedScorecard.nickname}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedScorecard(null);
          }}
        >
          <div className="w-full max-w-md rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[var(--kq-text)]">
                {selectedScorecard.isSelf ? copy.myScorecard : `${selectedScorecard.nickname}`}
              </h2>
              <button
                onClick={() => setSelectedScorecard(null)}
                className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center text-[var(--kq-muted)] hover:bg-[var(--kq-surface-tint)]"
                aria-label={copy.closeLabel}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl p-4 bg-gradient-to-br from-[#2B126E] to-[#1E0B5C] text-white space-y-4 border border-[#5C11ED]">
              <div className="flex items-center gap-3">
                <AvatarPortrait
                  recipe={selectedScorecard.avatar}
                  size={54}
                  roundedSquare
                  xp={selectedScorecard.totalXp}
                  showLevelBadge
                />
                <div className="min-w-0">
                  <p className="text-base font-bold truncate">
                    {selectedScorecard.nickname}{' '}
                    <span className="text-xs font-normal text-white/75">({selectedScorecard.country})</span>
                  </p>
                  <p className="text-xs font-bold text-[#CEF818]">
                    {selectedScorecard.league.emoji} {selectedScorecard.league.name} · {selectedScorecard.league.tier}/5
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-white/10">
                  <p className="text-base font-bold tabular-nums">{selectedScorecard.iqIndex}</p>
                  <p className="text-[10px] text-white/75">Skill Index</p>
                </div>
                <div className="p-2.5 rounded-xl bg-white/10">
                  <p className="text-base font-bold tabular-nums">{selectedScorecard.knowledgeLevel}</p>
                  <p className="text-[10px] text-white/75">{copy.knowledgeLabel}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-white/10">
                  <p className="text-base font-bold tabular-nums">{selectedScorecard.tasksCompleted}</p>
                  <p className="text-[10px] text-white/75">{copy.tasksDoneLabel}</p>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-white/80 pt-1 border-t border-white/15 tabular-nums">
                <span>
                  {selectedScorecard.isSelf
                    ? calibrationLabel
                    : `🔥 ${selectedScorecard.streakDays}d Streak`}
                </span>
                <span>
                  {selectedScorecard.isSelf ? `${topSkill} · ${percentileLabel}` : `⚡ ${selectedScorecard.weeklyXp} XP/wk`}
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              {selectedScorecard.isSelf ? (
                <button
                  onClick={() => {
                    setSelectedScorecard(null);
                    setShowShareModal(true);
                  }}
                  className="flex-1 min-h-[44px] rounded-2xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2"
                >
                  <Share2 className="w-4 h-4" /> {copy.shareScorecard}
                </button>
              ) : (
                <button
                  onClick={() => {
                    setSelectedScorecard(null);
                    launchCompetitionExam();
                  }}
                  className="flex-1 min-h-[44px] rounded-2xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2"
                >
                  <Swords className="w-4 h-4" /> Challenge {selectedScorecard.nickname}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Top Row: My Scorecard + 5-Tier League Path */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 5 Progressive Leagues Ladder (Bottom Tier 1 Spark -> Top Tier 5 Apex Crown) */}
        <section className="lg:col-span-7 rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[var(--kq-text)]">
                {currentLeague.emoji} {currentLeague.name}
              </h2>
              <p className="text-xs text-[var(--kq-muted)]">
                {nextLeague
                  ? `Earn ${Math.max(0, nextLeague.minWeeklyXp - weeklyXp)} more weekly XP to promote to ${nextLeague.name}`
                  : 'Conquered Tier 5 Apex Crown League!'}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-xl bg-[var(--kq-surface-tint)] text-xs font-bold text-[#5C11ED] dark:text-[#CEF818] tabular-nums shrink-0">
              Tier {currentLeague.tier}/5
            </span>
          </div>

          {/* 5-Tier Climb Visualization (Ordered Top Tier 5 down to Bottom Tier 1) */}
          <div className="space-y-1.5">
            {[...KNOWIQ_LEAGUES].reverse().map((tierSpec) => {
              const isCurrent = tierSpec.tier === currentLeague.tier;
              const isReached = currentLeague.tier >= tierSpec.tier;
              return (
                <div
                  key={tierSpec.tier}
                  className={`px-3 py-2 rounded-xl border flex items-center justify-between text-xs font-bold ${
                    isCurrent
                      ? 'bg-[#5C11ED] border-[#CEF818] text-white'
                      : isReached
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-[var(--kq-text)]'
                        : 'bg-[var(--kq-bg)] border-[var(--kq-border)] text-[var(--kq-muted)]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="emoji-3d text-base">{tierSpec.emoji}</span>
                    <span className="truncate">
                      Tier {tierSpec.tier} · {tierSpec.name}
                    </span>
                    {tierSpec.tier === 1 && !isCurrent && (
                      <span className="text-[10px] opacity-75">(Start)</span>
                    )}
                  </span>
                  <span className="tabular-nums shrink-0">
                    {isCurrent ? copy.youAreHere : `${tierSpec.minWeeklyXp}+ ${copy.xpLabel}`}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Weekly Standings inside Current League */}
          <div className="space-y-1.5 pt-2 border-t border-[var(--kq-border)]">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[var(--kq-muted)] flex items-center gap-1.5">
                {cloudUid ? (
                  <>
                    <Cloud className="w-3.5 h-3.5 text-emerald-500" />
                    Weekly Cohort ({getIsoWeekKey()}) · {realCloudOthers.length + 1} live
                  </>
                ) : (
                  'Weekly Practice Standings · Sign in to join live cohort'
                )}
              </p>
              {cloudUid && (
                <button
                  onClick={() => void loadCloudSocial()}
                  className="text-[11px] font-bold text-[#5C11ED] dark:text-[#CEF818] flex items-center gap-1"
                  aria-label="Refresh league standings"
                >
                  <RefreshCw className={`w-3 h-3 ${loadingLeague ? 'animate-spin' : ''}`} /> Refresh
                </button>
              )}
            </div>
            {leagueRows.map((row, idx) => {
              const rank = idx + 1;
              const isPromote = rank <= 3;
              const isDemote = rank >= 5;
              return (
                <div
                  key={row.id}
                  className={`px-3 py-2 rounded-xl flex items-center justify-between text-xs sm:text-sm font-bold ${
                    row.isSelf
                      ? 'bg-[#1E0B5C] text-white'
                      : 'bg-[var(--kq-bg)] border border-[var(--kq-border)] text-[var(--kq-text)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-5 tabular-nums">#{rank}</span>
                    <span className="truncate">
                      {row.name}
                      {!row.isSelf && (
                        <span
                          className={`text-[10px] font-semibold ml-1.5 ${
                            row.isLivePlayer
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'opacity-65'
                          }`}
                        >
                          {row.isLivePlayer ? '· Live' : '(AI)'}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-md ${
                        row.isSelf
                          ? 'bg-white/20 text-[#CEF818]'
                          : isPromote
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : isDemote
                              ? 'bg-rose-500/15 text-rose-500'
                              : 'bg-[var(--kq-surface-tint)] text-[var(--kq-muted)]'
                      }`}
                    >
                      {isPromote ? '↑ Promote' : isDemote ? '↓ Zone' : 'Safe'}
                    </span>
                    <span className="tabular-nums">{row.xp} XP</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Column: Shareable Cognitive Scorecard + Weekly Friend Quest */}
        <div className="lg:col-span-5 space-y-5">
          <section className="rounded-3xl bg-gradient-to-br from-[#2B126E] to-[#1E0B5C] text-white p-4 sm:p-5 space-y-3 border border-[#5C11ED]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <AvatarPortrait recipe={profile.avatarRecipe} size={46} roundedSquare xp={totalXp} showLevelBadge />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[#CEF818] uppercase tracking-wider">
                    {copy.myScorecard}
                  </p>
                  <h3 className="text-base font-bold truncate">{profile.nickname}</h3>
                </div>
              </div>
              <Award className="w-5 h-5 text-[#CEF818] shrink-0" />
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-white/10">
                <p className="text-base font-bold tabular-nums">{iqIndex}</p>
                <p className="text-[10px] text-white/75">Skill Index</p>
              </div>
              <div className="p-2.5 rounded-xl bg-white/10">
                <p className="text-base font-bold tabular-nums">{knowledgeLevel}</p>
                <p className="text-[10px] text-white/75">{copy.knowledgeLabel}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-white/10">
                <p className="text-base font-bold tabular-nums">{tasksCompleted}</p>
                <p className="text-[10px] text-white/75">{copy.tasksDoneLabel}</p>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-white/80 px-1">
              <span>{calibrationLabel}</span>
              <span className="font-bold text-[#CEF818]">
                {topSkill} · {percentileLabel}
              </span>
            </div>

            <button
              onClick={() => setShowShareModal(true)}
              className="w-full min-h-[42px] rounded-xl bg-[#CEF818] hover:bg-[#b9e20e] text-[#1E0B5C] font-bold text-xs flex items-center justify-center gap-1.5"
            >
              <Share2 className="w-4 h-4" /> {copy.shareScorecard}
            </button>
          </section>

          <section className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-[#5C11ED] dark:text-[#CEF818] uppercase tracking-wider">
                {copy.weeklyFriendQuest}
              </span>
              <h2 className="text-lg font-bold text-[var(--kq-text)]">
                <span className="emoji-3d mr-1">🤝</span> Team Up with Aman
              </h2>
              <p className="text-xs text-[var(--kq-muted)]">
                Earn {coopTarget} combined XP this week to win +15 Sparks &amp; 2× XP Boost!
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold tabular-nums">
                <span className="text-[var(--kq-muted)]">Combined Progress</span>
                <span className="text-[#5C11ED] dark:text-[#CEF818]">
                  {coopProgress}/{coopTarget} XP
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
                <div
                  className="h-full bg-[#5C11ED] rounded-full transition-all"
                  style={{ width: `${Math.round((coopProgress / coopTarget) * 100)}%` }}
                />
              </div>
            </div>

            {coopClaimed ? (
              <div className="w-full min-h-[42px] rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center justify-center gap-1.5">
                <Check className="w-4 h-4" /> Weekly Co-Op Reward Claimed (+15 Sparks &amp; 2× XP)
              </div>
            ) : coopReady && onClaimWeeklyCoop ? (
              <button
                onClick={() => onClaimWeeklyCoop(currentWeekKey, 15, 15)}
                className="w-full min-h-[42px] rounded-xl bg-[#CEF818] hover:bg-[#b8e20e] text-[#1E0B5C] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Gift className="w-4 h-4" /> Claim +15 Sparks &amp; 15m 2× XP
              </button>
            ) : (
              <button
                onClick={() => {
                  setNudgedId('aman');
                  setTimeout(() => setNudgedId(null), 2000);
                }}
                className="w-full min-h-[42px] rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] hover:border-[#5C11ED] text-xs font-bold text-[var(--kq-text)] flex items-center justify-center gap-1.5"
              >
                {nudgedId === 'aman' ? '✅ Friendly Nudge Sent!' : '👋 Nudge Aman to Play'}
              </button>
            )}
          </section>
        </div>
      </div>

      {/* Live Cloud 1v1 Seeded Duels */}
      <section className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--kq-text)] flex items-center gap-2">
              <Link2 className="w-5 h-5 text-[#5C11ED] dark:text-[#CEF818] shrink-0" />
              Live Friend Duel (Same Seed · 1v1)
            </h2>
            <p className="text-xs text-[var(--kq-muted)] mt-0.5">
              Create a shareable /duel/ link — you and a real friend solve the exact same puzzles with live cloud scores.
            </p>
          </div>
          {cloudUid && (
            <span className="px-2.5 py-1 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
              Cloud Connected
            </span>
          )}
        </div>

        {!cloudUid ? (
          <div className="p-4 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[var(--kq-muted)]">
              Sign in with Google to generate shareable duel rooms, join friends&apos; /duel/ links, and climb the live weekly cohort.
            </p>
            {onSignInGoogle && (
              <button
                onClick={() => void onSignInGoogle()}
                className="min-h-[42px] px-4 rounded-xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white text-xs font-bold flex items-center justify-center gap-1.5 shrink-0"
              >
                <LogIn className="w-4 h-4 text-[#CEF818]" /> Sign in with Google
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-[var(--kq-surface-tint)] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--kq-text)]">Puzzle Count</span>
                <div className="flex gap-1.5">
                  {([5, 8, 10] as const).map((q) => (
                    <button
                      key={q}
                      onClick={() => setCloudQuestionCount(q)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold tabular-nums ${
                        cloudQuestionCount === q
                          ? 'bg-[#5C11ED] text-white'
                          : 'bg-[var(--kq-surface)] text-[var(--kq-text)]'
                      }`}
                    >
                      {q}Q
                    </button>
                  ))}
                </div>
              </div>
              <button
                disabled={creatingCloudDuel}
                onClick={async () => {
                  if (!onCreateCloudDuel) return;
                  setCreatingCloudDuel(true);
                  setDuelError(null);
                  try {
                    await onCreateCloudDuel(cloudQuestionCount);
                  } catch (err) {
                    setDuelError(
                      err instanceof Error
                        ? err.message
                        : 'Could not create duel room. Please check your connection and try again.'
                    );
                  } finally {
                    setCreatingCloudDuel(false);
                  }
                }}
                className="w-full min-h-[44px] rounded-2xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Swords className="w-4 h-4 text-[#CEF818]" />
                {creatingCloudDuel ? 'Creating Room...' : `Create Shareable Duel (${cloudQuestionCount}Q)`}
              </button>
              {duelError && (
                <p className="text-xs font-semibold text-rose-500">{duelError}</p>
              )}
            </div>

            <div className="p-4 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-2.5">
              <p className="text-xs font-bold text-[var(--kq-text)]">Join a Friend&apos;s Duel Code</p>
              <div className="flex items-center gap-2">
                <input
                  value={cloudDuelCodeInput}
                  onChange={(e) => {
                    setCloudDuelCodeInput(e.target.value.toUpperCase());
                    if (duelError) setDuelError(null);
                  }}
                  placeholder="DUEL-XXXX"
                  maxLength={24}
                  className="flex-1 min-w-0 min-h-[42px] px-3 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] text-sm font-bold text-[var(--kq-text)]"
                />
                <button
                  disabled={!cloudDuelCodeInput.trim()}
                  onClick={() => {
                    const code = cloudDuelCodeInput.trim().toUpperCase();
                    if (!isValidDuelRoomCode(code)) {
                      setDuelError('Invalid room code. Use letters, numbers, or dashes (e.g. DUEL-4821).');
                      return;
                    }
                    setDuelError(null);
                    if (onOpenCloudDuel) {
                      onOpenCloudDuel(code);
                      setCloudDuelCodeInput('');
                    }
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-[#1E0B5C] text-[#CEF818] disabled:opacity-40 text-xs font-bold shrink-0"
                >
                  Open Room
                </button>
              </div>
              {recentDuels.length > 0 && (
                <div className="pt-1 space-y-1">
                  <p className="text-[11px] font-bold text-[var(--kq-muted)]">Your Recent Cloud Duels</p>
                  <div className="flex flex-wrap gap-1.5">
                    {recentDuels.slice(0, 4).map((d) => (
                      <button
                        key={d.roomCode}
                        onClick={() => onOpenCloudDuel?.(d.roomCode)}
                        className="px-2.5 py-1 rounded-lg bg-[var(--kq-surface)] border border-[var(--kq-border)] hover:border-[#5C11ED] text-[11px] font-bold text-[var(--kq-text)] tabular-nums"
                      >
                        {d.roomCode} · {d.status === 'FINISHED' ? `🏆 ${d.winnerName}` : d.status}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Scroll-Feed Native Ad (between Live Duels/Leagues and Invite/Practice Duel) */}
      <NativeFeedAdCard placement="friends_feed" isChildSafe={isChildSafe} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Invite a Friend & Mini Militia-Style Short Referral Code */}
        <section className="lg:col-span-6 rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-lg sm:text-xl font-bold text-[var(--kq-text)]">
              <span className="emoji-3d mr-1">🎁</span> {copy.inviteFriend}
            </h1>
            <span className="text-xs font-semibold text-[var(--kq-muted)]">+15 Sparks each</span>
          </div>

          {/* Short Alphanumeric Referral Code Display */}
          <div className="p-4 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--kq-muted)]">
                Your Referral Code
              </span>
              <span className="text-[11px] font-semibold text-[var(--kq-muted)] truncate max-w-[190px]">
                {inviteUrl.replace(/^https?:\/\//, '')}
              </span>
            </div>

            <div
              className="flex items-center justify-center gap-1.5 sm:gap-2 py-1"
              aria-label={`Referral code ${profile.inviteCode}`}
            >
              {profile.inviteCode.split('').map((char, idx) => (
                <span
                  key={`${char}-${idx}`}
                  className="w-9 h-10 sm:w-10 sm:h-11 rounded-xl bg-[var(--kq-surface)] border border-[#5C11ED]/30 flex items-center justify-center text-base sm:text-lg font-display font-extrabold text-[#5C11ED] dark:text-[#CEF818] tabular-nums"
                >
                  {char}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  void copyTextSafely(profile.inviteCode);
                  setCopiedCodeOnly(true);
                  setTimeout(() => setCopiedCodeOnly(false), 1800);
                }}
                className="min-h-[42px] px-3 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] hover:border-[#5C11ED] text-[var(--kq-text)] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                {copiedCodeOnly ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                {copiedCodeOnly ? copy.copiedLabel : 'Copy Code'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const shareText = `Train your mind with me on KnowIQ! Open the link and use my referral code ${profile.inviteCode} for +15 Welcome Sparks:`;
                  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
                    try {
                      await navigator.share({
                        title: 'Join me on KnowIQ',
                        text: shareText,
                        url: inviteUrl,
                      });
                      setCopiedInvite(true);
                      setTimeout(() => setCopiedInvite(false), 1800);
                      return;
                    } catch {
                      // Fall back to copying invite link
                    }
                  }
                  void copyTextSafely(`${shareText} ${inviteUrl}`);
                  setCopiedInvite(true);
                  setTimeout(() => setCopiedInvite(false), 1800);
                }}
                className="min-h-[42px] px-3 rounded-xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                {copiedInvite ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
                {copiedInvite ? 'Link Copied' : 'Share Link'}
              </button>
            </div>
            <p className="text-[11px] text-[var(--kq-muted)] text-center">
              Share your link or code{' '}
              <span className="font-bold text-[var(--kq-text)]">{profile.inviteCode}</span> — new
              friends get +15 Welcome Sparks on first start.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs font-bold">
                <span className="flex items-center gap-1.5 text-[var(--kq-text)] min-w-0">
                  <Lightbulb className="w-4 h-4 text-[#FFB020] shrink-0" />
                  <span className="truncate">1 Friend → 1d {copy.hintLabel}</span>
                </span>
                <span className="text-[#5C11ED] dark:text-[#CEF818] tabular-nums shrink-0">
                  {Math.min(1, totalInvites)}/1
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
                <div
                  className="h-full bg-[#5C11ED] rounded-full"
                  style={{ width: `${Math.min(100, totalInvites * 100)}%` }}
                />
              </div>
              {unlimitedHintsActive && (
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {copy.activeLabel}: ∞ ({formatCountdown(inviteRewards.unlimitedHintsUntilMs, nowMs)})
                </p>
              )}
            </div>

            <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs font-bold">
                <span className="flex items-center gap-1.5 text-[var(--kq-text)] min-w-0">
                  <Heart className="w-4 h-4 text-rose-500 fill-rose-500 shrink-0" />
                  <span className="truncate">5 / 1w → 3d ∞</span>
                </span>
                <span className="text-[#5C11ED] dark:text-[#CEF818] tabular-nums shrink-0">
                  {Math.min(5, weeklyInvites)}/5
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
                <div
                  className="h-full bg-rose-500 rounded-full"
                  style={{ width: `${Math.min(100, (weeklyInvites / 5) * 100)}%` }}
                />
              </div>
              {unlimitedHeartsActive && (
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {copy.activeLabel}: ∞ ({formatCountdown(inviteRewards.unlimitedHeartsUntilMs, nowMs)})
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onSimulateFriendJoin}
            className="w-full min-h-[42px] px-3.5 rounded-xl border border-[var(--kq-border)] hover:border-[#5C11ED] text-xs font-bold text-[var(--kq-text)] flex items-center justify-center gap-2 transition-colors"
          >
            <UserPlus className="w-4 h-4 text-[#5C11ED] dark:text-[#CEF818] shrink-0" />
            +1 {copy.inviteFriend}
          </button>
        </section>

        {/* Practice Duel Mode (You + AI Rivals) */}
        <section className="lg:col-span-6 rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[var(--kq-text)] flex items-center gap-2">
                <Swords className="w-5 h-5 text-[#5C11ED] dark:text-[#CEF818] shrink-0" />
                Practice Duel (AI Rivals)
              </h2>
              <p className="text-xs text-[var(--kq-muted)] mt-0.5">
                Offline-ready timed drills against simulated AI opponents
              </p>
            </div>
          </div>

          <div className="p-3.5 sm:p-4 rounded-2xl bg-[var(--kq-surface-tint)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold text-[var(--kq-muted)]">{copy.inviteCodeLabel}</p>
                <p className="text-base sm:text-lg font-bold text-[var(--kq-text)] tabular-nums">{compCode}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    void copyTextSafely(compCode);
                    setCopiedComp(true);
                    setTimeout(() => setCopiedComp(false), 1800);
                  }}
                  className="min-h-[38px] px-3 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] text-xs font-bold text-[var(--kq-text)] flex items-center gap-1"
                >
                  {copiedComp ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedComp ? copy.copiedLabel : copy.copyLabel}
                </button>
                <button
                  onClick={regenerateCompCode}
                  className="min-h-[38px] px-3 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] text-xs font-bold text-[var(--kq-text)]"
                >
                  ↻
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-bold text-[var(--kq-muted)] mb-1">
                  Players (2–10)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={2}
                    max={10}
                    value={playerCount}
                    onChange={(e) => setPlayerCount(Number(e.target.value))}
                    className="flex-1 min-w-0 accent-[#5C11ED]"
                  />
                  <span className="text-sm font-bold text-[var(--kq-text)] tabular-nums w-6 text-right">
                    {playerCount}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[var(--kq-muted)] mb-1">
                  Questions
                </label>
                <div className="flex gap-1.5">
                  {([5, 8, 10] as const).map((q) => (
                    <button
                      key={q}
                      onClick={() => setQuestionCount(q)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold tabular-nums ${
                        questionCount === q
                          ? 'bg-[#5C11ED] text-white'
                          : 'bg-[var(--kq-surface)] text-[var(--kq-text)]'
                      }`}
                    >
                      {q}Q
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={() => launchCompetitionExam()}
              className="w-full min-h-[46px] rounded-2xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white font-bold text-sm flex items-center justify-center gap-2"
            >
              <Users className="w-4 h-4 text-[#CEF818]" /> Start Practice Duel ({playerCount - 1} AI Rivals)
            </button>
          </div>

          <div className="flex items-center gap-2">
            <input
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
              placeholder="COMP..."
              className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] text-sm font-bold text-[var(--kq-text)]"
            />
            <button
              disabled={!joinCodeInput.trim()}
              onClick={() => {
                const c = joinCodeInput.trim();
                setJoinMessage(`Joined ${c}`);
                launchCompetitionExam(c);
              }}
              className="min-h-[44px] px-4 rounded-xl bg-[#1E0B5C] text-[#CEF818] disabled:opacity-40 text-xs font-bold shrink-0"
            >
              {copy.joinBtn}
            </button>
          </div>
          {joinMessage && <p className="text-xs font-bold text-emerald-500">{joinMessage}</p>}
        </section>
      </div>

      {/* Friend Streaks & Tap-to-View Scorecards */}
      <section className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-bold text-[var(--kq-text)]">
            {copy.friendScorecards} ({DEMO_FRIENDS.length})
          </h2>
          <button
            onClick={() => setSelectedScorecard(selfScorecard)}
            className="text-xs font-bold text-[#5C11ED] dark:text-[#CEF818] flex items-center gap-1 shrink-0"
          >
            <Gift className="w-3.5 h-3.5" /> {copy.myScorecard}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {DEMO_FRIENDS.map((f, idx) => {
            const friendWeeklyXp = f.weeklyGoalProgress * 28;
            const friendLeague = getLeagueForWeeklyXp(friendWeeklyXp);
            const friendIq = 104 + f.streak * 2 + idx * 3;
            const friendKnowledge = 16 + f.weeklyGoalProgress * 2 + idx;
            const friendTasks = f.streak * 2 + f.weeklyGoalProgress;
            const cardData: ScorecardData = {
              isSelf: false,
              nickname: f.nickname,
              country: f.country,
              avatar: f.avatar,
              iqIndex: friendIq,
              knowledgeLevel: friendKnowledge,
              tasksCompleted: friendTasks,
              streakDays: f.streak,
              weeklyXp: friendWeeklyXp,
              totalXp: friendWeeklyXp * 3,
              league: friendLeague,
            };

            return (
              <div
                key={f.id}
                className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center justify-between gap-2.5"
              >
                <button
                  onClick={() => setSelectedScorecard(cardData)}
                  className="flex items-center gap-2.5 min-w-0 text-left flex-1"
                >
                  <AvatarPortrait recipe={f.avatar} size={42} />
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-[var(--kq-text)] truncate">
                      {f.nickname}{' '}
                      <span className="text-xs font-normal text-[var(--kq-muted)]">({f.country})</span>
                    </p>
                    <p className="text-xs text-[var(--kq-muted)] tabular-nums truncate">
                      {friendLeague.emoji} Index {friendIq} · Know {friendKnowledge} · {friendTasks} tasks
                    </p>
                  </div>
                </button>
                <button
                  onClick={() => launchCompetitionExam()}
                  className="min-h-[38px] px-3 rounded-xl bg-[#5C11ED]/10 text-[#5C11ED] dark:text-[#CEF818] text-xs font-bold flex items-center gap-1 shrink-0"
                >
                  <Ticket className="w-3.5 h-3.5" /> Play
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
