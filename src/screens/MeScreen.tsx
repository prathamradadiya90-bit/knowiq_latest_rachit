import React, { useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Cloud,
  CloudOff,
  Contrast,
  Copy,
  Download,
  Globe2,
  LogIn,
  LogOut,
  Moon,
  Pencil,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sun,
  Ticket,
  Type,
  Upload,
  UserPen,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AGE_MODES,
  AppLanguage,
  AppThemeMode,
  AvatarRecipe,
  InviteRewardState,
  ResourceTimerState,
  StreakState,
  TextComfortScale,
  UserProfile,
  ageToAgeMode,
  effectiveAgeMode,
} from '../types/knowiq';
import { VIDEO_LANGUAGES, getCountryFlag } from '../data/localesAndCountries';
import { copyTextSafely } from '../utils/clipboard';
import { MAX_BACKUP_JSON_BYTES } from '../utils/stateSanitizer';
import { getCopyDeck } from '../data/i18n';
import { getMindRank } from '../engine/gamification';
import { AvatarBuilderModal, AvatarPortrait } from '../components/AvatarRenderer';
import { HomeWidgetSetupSteps, KnowIQWidgetPreview } from '../components/HomeWidgetGuide';
import { ParentGateModal } from '../components/ParentGateModal';
import { InfoPageId } from '../hooks/useAppRouter';
import { AdConsentPreference } from '../ads/adManager';

type PendingGatedAction =
  | { kind: 'EDIT_PROFILE' }
  | { kind: 'RESET_PROGRESS' }
  | null;

export const MeScreen: React.FC<{
  profile: UserProfile;
  themeMode: AppThemeMode;
  streak: StreakState;
  resources: ResourceTimerState;
  inviteRewards: InviteRewardState;
  unlimitedHintsActive: boolean;
  unlimitedHeartsActive: boolean;
  chapterTitle: string;
  unlockedTrophyCount?: number;
  totalTrophyCount?: number;
  cloudUserEmail?: string | null;
  cloudSyncStatus?: 'guest' | 'syncing' | 'synced' | 'error';
  onSignInGoogle?: () => Promise<void>;
  onSignOutGoogle?: () => Promise<void>;
  onExportBackup?: () => void;
  onImportBackup?: (rawJson: string) => { ok: boolean; message: string };
  onOpenInfoPage?: (page: InfoPageId) => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onTogglePinWidget?: () => void;
  onToggleTheme: (mode: AppThemeMode) => void;
  onResetAll: () => void;
  adConsent?: AdConsentPreference;
  onChangeAdConsent?: (pref: AdConsentPreference) => void;
  rewardedAdsRemaining?: number;
}> = ({
  profile,
  themeMode,
  streak,
  resources,
  inviteRewards,
  unlimitedHintsActive,
  unlimitedHeartsActive,
  chapterTitle,
  unlockedTrophyCount,
  totalTrophyCount,
  cloudUserEmail,
  cloudSyncStatus = 'guest',
  onSignInGoogle,
  onSignOutGoogle,
  onExportBackup,
  onImportBackup,
  onOpenInfoPage,
  onUpdateProfile,
  onTogglePinWidget,
  onToggleTheme,
  onResetAll,
  adConsent = 'personalized',
  onChangeAdConsent,
  rewardedAdsRemaining = 5,
}) => {
  const [showAvatarStudio, setShowAvatarStudio] = useState(false);
  const [showWidgetGuide, setShowWidgetGuide] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(profile.nickname);
  const [draftAge, setDraftAge] = useState(String(profile.age));
  const [gatedAction, setGatedAction] = useState<PendingGatedAction>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [backupNotice, setBackupNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const copy = getCopyDeck(profile.language);
  const level = Math.floor(streak.xp / 60) + 1;
  const flag = getCountryFlag(profile.country);
  const effMode = effectiveAgeMode(profile.ageMode);
  const ageSpec = AGE_MODES[effMode];
  const isChildSafe = ageSpec.isUnder13;

  const textScale: TextComfortScale = profile.textScale ?? 'standard';
  const soundEnabled = profile.soundEnabled ?? true;
  const reducedMotion = profile.reducedMotion ?? false;
  const highContrast = profile.highContrast ?? false;

  const openProfileEditor = () => {
    setDraftName(profile.nickname);
    setDraftAge(String(profile.age));
    if (isChildSafe) {
      setGatedAction({ kind: 'EDIT_PROFILE' });
    } else {
      setEditingProfile(true);
    }
  };

  const handleSaveProfile = () => {
    const cleanName = draftName.trim().slice(0, 24) || 'Explorer';
    const parsedAge = Math.max(3, Math.min(99, parseInt(draftAge, 10) || profile.age));
    onUpdateProfile({
      nickname: cleanName,
      age: parsedAge,
      ageMode: ageToAgeMode(parsedAge),
    });
    setEditingProfile(false);
  };

  const handleRequestReset = () => {
    if (isChildSafe) {
      setGatedAction({ kind: 'RESET_PROGRESS' });
    } else {
      setConfirmReset(true);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {showAvatarStudio && (
        <AvatarBuilderModal
          initialRecipe={profile.avatarRecipe}
          xp={streak.xp}
          onClose={() => setShowAvatarStudio(false)}
          onSave={(recipe: AvatarRecipe) => {
            onUpdateProfile({ avatarRecipe: recipe });
            setShowAvatarStudio(false);
          }}
        />
      )}

      {gatedAction && (
        <ParentGateModal
          actionLabel={
            gatedAction.kind === 'EDIT_PROFILE'
              ? 'edit learner age & profile'
              : 'reset learning progress'
          }
          onCancel={() => setGatedAction(null)}
          onSuccess={() => {
            const action = gatedAction;
            setGatedAction(null);
            if (action.kind === 'EDIT_PROFILE') {
              setEditingProfile(true);
            } else if (action.kind === 'RESET_PROGRESS') {
              setConfirmReset(true);
            }
          }}
        />
      )}

      {/* Profile Header Card */}
      <section className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <AvatarPortrait
              recipe={profile.avatarRecipe}
              size={64}
              roundedSquare
              xp={streak.xp}
              showLevelBadge
            />
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-display font-bold text-[var(--kq-text)] truncate">
                  {profile.nickname}
                </h1>
                <span className="text-xs font-bold text-[#5C11ED] dark:text-[#CEF818] tabular-nums">
                  Lv.{level} · {getMindRank(streak.xp).title}
                </span>
              </div>
              <p className="text-xs text-[var(--kq-muted)]">
                {flag} {profile.country} · {chapterTitle}
                {unlockedTrophyCount !== undefined && totalTrophyCount !== undefined
                  ? ` · ${unlockedTrophyCount}/${totalTrophyCount} Trophies`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <button
              onClick={openProfileEditor}
              className="min-h-[40px] px-3 rounded-xl border border-[var(--kq-border)] hover:border-[#5C11ED] text-xs font-bold text-[var(--kq-text)] flex items-center gap-1.5"
            >
              <Pencil className="w-3.5 h-3.5" /> Profile
            </button>
            <button
              onClick={() => setShowAvatarStudio(true)}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white font-bold text-xs flex items-center gap-1.5"
            >
              <UserPen className="w-3.5 h-3.5" /> {copy.editAvatar}
            </button>
          </div>
        </div>

        {editingProfile && (
          <div className="pt-4 border-t border-[var(--kq-border)] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[var(--kq-muted)] mb-1">
                  Nickname
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] text-sm font-semibold text-[var(--kq-text)]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--kq-muted)] mb-1">
                  Age (3–99)
                </label>
                <input
                  type="number"
                  min={3}
                  max={99}
                  value={draftAge}
                  onChange={(e) => setDraftAge(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] text-sm font-semibold text-[var(--kq-text)] tabular-nums"
                />
              </div>
            </div>
            <p className="text-[11px] text-[var(--kq-muted)]">
              Setting age under 13 automatically enables Safe Explorer Mode (hides social leagues, invite codes, and external links).
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={handleSaveProfile}
                className="min-h-[40px] px-4 rounded-xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white text-xs font-bold"
              >
                Save Changes
              </button>
              <button
                onClick={() => setEditingProfile(false)}
                className="min-h-[40px] px-4 rounded-xl border border-[var(--kq-border)] text-xs font-bold text-[var(--kq-muted)]"
              >
                {copy.cancelLabel}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 4 Compact Quick Stats */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)]">
          <p className="text-base font-bold text-[var(--kq-text)] tabular-nums">{streak.currentStreak}d</p>
          <p className="text-xs text-[var(--kq-muted)]">{copy.streakLabel}</p>
        </div>
        <div className="p-3.5 rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)]">
          <p className="text-base font-bold text-[#5C11ED] dark:text-[#CEF818] tabular-nums">
            {streak.xp} {copy.xpLabel}
          </p>
          <p className="text-xs text-[var(--kq-muted)]">{copy.xpLabel}</p>
        </div>
        <div className="p-3.5 rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)]">
          <p className="text-base font-bold text-rose-500 tabular-nums">
            {unlimitedHeartsActive ? '∞' : `${resources.heartsRemaining}/5`}
          </p>
          <p className="text-xs text-[var(--kq-muted)]">Hearts · 5h</p>
        </div>
        <div className="p-3.5 rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)]">
          <p className="text-base font-bold text-[#FFB020] tabular-nums">
            {unlimitedHintsActive ? '∞' : `${resources.hintsRemaining}/3`}
          </p>
          <p className="text-xs text-[var(--kq-muted)]">{copy.hintLabel} · 6h</p>
        </div>
      </section>

      {/* Cloud Sync & Offline App Card */}
      <section className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            {cloudUserEmail ? (
              <Cloud className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
            ) : (
              <CloudOff className="w-5 h-5 text-[#5C11ED] dark:text-[#CEF818] mt-0.5 shrink-0" />
            )}
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[var(--kq-text)]">
                {cloudUserEmail ? 'Cloud Sync Active' : 'Sync Progress Across Devices'}
              </h2>
              <p className="text-xs text-[var(--kq-muted)] truncate">
                {cloudUserEmail
                  ? `${cloudUserEmail} · ${
                      cloudSyncStatus === 'syncing'
                        ? 'Saving to cloud...'
                        : cloudSyncStatus === 'error'
                          ? 'Offline — saved locally'
                          : 'Up to date'
                    }`
                  : 'Playing as a local guest. Sign in with Google to back up streaks, 13-skill ratings, and join live duels.'}
              </p>
            </div>
          </div>

          {cloudUserEmail ? (
            <button
              disabled={authBusy}
              onClick={async () => {
                if (!onSignOutGoogle) return;
                setAuthBusy(true);
                try {
                  await onSignOutGoogle();
                } finally {
                  setAuthBusy(false);
                }
              }}
              className="min-h-[40px] px-3.5 rounded-xl border border-[var(--kq-border)] hover:border-rose-400 text-xs font-bold text-[var(--kq-text)] flex items-center justify-center gap-1.5 shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          ) : (
            <button
              disabled={authBusy}
              onClick={async () => {
                if (!onSignInGoogle) return;
                setAuthBusy(true);
                try {
                  await onSignInGoogle();
                } finally {
                  setAuthBusy(false);
                }
              }}
              className="min-h-[40px] px-4 rounded-xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
            >
              <LogIn className="w-3.5 h-3.5 text-[#CEF818]" />
              {authBusy ? 'Signing in...' : 'Sign in with Google'}
            </button>
          )}
        </div>
      </section>

      {/* Comfort & Accessibility Controls */}
      <section className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[#5C11ED] dark:text-[#CEF818]" />
          <h2 className="text-sm font-bold text-[var(--kq-text)]">Comfort &amp; Accessibility</h2>
        </div>

        {/* Display Theme */}
        <div>
          <p className="text-xs font-bold text-[var(--kq-muted)] mb-2">{copy.appearanceMode}</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onToggleTheme('LIGHT')}
              className={`min-h-[42px] px-3 rounded-xl border-2 font-bold text-xs flex items-center justify-center gap-2 transition-colors ${
                themeMode === 'LIGHT'
                  ? 'border-[#5C11ED] bg-[#5C11ED]/10 text-[var(--kq-text)]'
                  : 'border-[var(--kq-border)] text-[var(--kq-muted)]'
              }`}
            >
              <Sun className="w-4 h-4" /> {copy.whiteMode}
            </button>
            <button
              onClick={() => onToggleTheme('DARK')}
              className={`min-h-[42px] px-3 rounded-xl border-2 font-bold text-xs flex items-center justify-center gap-2 transition-colors ${
                themeMode === 'DARK'
                  ? 'border-[#5C11ED] bg-[#5C11ED]/15 text-[var(--kq-text)]'
                  : 'border-[var(--kq-border)] text-[var(--kq-muted)]'
              }`}
            >
              <Moon className="w-4 h-4" /> {copy.darkMode}
            </button>
          </div>
        </div>

        {/* Text Comfort Scale */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-bold text-[var(--kq-muted)] flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5 text-[#5C11ED] dark:text-[#CEF818]" /> Text Comfort Size
            </p>
            <span className="text-[11px] text-[var(--kq-muted)] capitalize">{textScale}</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'compact', label: 'Compact' },
                { id: 'standard', label: 'Standard' },
                { id: 'comfortable', label: 'Comfort' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => onUpdateProfile({ textScale: opt.id })}
                className={`min-h-[40px] rounded-xl border-2 text-xs font-bold transition-colors ${
                  textScale === opt.id
                    ? 'border-[#5C11ED] bg-[#5C11ED]/12 text-[#5C11ED] dark:text-[#CEF818]'
                    : 'border-[var(--kq-border)] bg-[var(--kq-bg)] text-[var(--kq-muted)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Sound & Haptics, Reduced Motion, High Contrast */}
        <div className="space-y-2.5 pt-1">
          <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#5C11ED] dark:text-[#CEF818] shrink-0" />
              ) : (
                <VolumeX className="w-4 h-4 text-[var(--kq-muted)] shrink-0" />
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-[var(--kq-text)]">Sound &amp; Haptics</p>
                <p className="text-[11px] text-[var(--kq-muted)] truncate">
                  Gentle chimes and tap feedback during puzzles
                </p>
              </div>
            </div>
            <button
              onClick={() => onUpdateProfile({ soundEnabled: !soundEnabled })}
              aria-pressed={soundEnabled}
              className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold transition-colors shrink-0 ${
                soundEnabled
                  ? 'bg-[#5C11ED] text-white'
                  : 'bg-[var(--kq-surface-tint)] text-[var(--kq-muted)]'
              }`}
            >
              {soundEnabled ? copy.onLabel : copy.offLabel}
            </button>
          </div>

          <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Sparkles className="w-4 h-4 text-[#5C11ED] dark:text-[#CEF818] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[var(--kq-text)]">Reduced Motion</p>
                <p className="text-[11px] text-[var(--kq-muted)] truncate">
                  Turns off floating motion and world transitions
                </p>
              </div>
            </div>
            <button
              onClick={() => onUpdateProfile({ reducedMotion: !reducedMotion })}
              aria-pressed={reducedMotion}
              className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold transition-colors shrink-0 ${
                reducedMotion
                  ? 'bg-[#5C11ED] text-white'
                  : 'bg-[var(--kq-surface-tint)] text-[var(--kq-muted)]'
              }`}
            >
              {reducedMotion ? copy.onLabel : copy.offLabel}
            </button>
          </div>

          <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Contrast className="w-4 h-4 text-[#5C11ED] dark:text-[#CEF818] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[var(--kq-text)]">High Contrast</p>
                <p className="text-[11px] text-[var(--kq-muted)] truncate">
                  Crisper borders and deeper text contrast
                </p>
              </div>
            </div>
            <button
              onClick={() => onUpdateProfile({ highContrast: !highContrast })}
              aria-pressed={highContrast}
              className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold transition-colors shrink-0 ${
                highContrast
                  ? 'bg-[#5C11ED] text-white'
                  : 'bg-[var(--kq-surface-tint)] text-[var(--kq-muted)]'
              }`}
            >
              {highContrast ? copy.onLabel : copy.offLabel}
            </button>
          </div>
        </div>
      </section>

      {/* Learning & Language Preferences */}
      <section className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 space-y-4">
        <div>
          <label className="flex items-center gap-1.5 text-xs font-bold text-[var(--kq-muted)] mb-2">
            <Globe2 className="w-3.5 h-3.5 text-[#5C11ED] dark:text-[#CEF818]" /> {copy.languageLabel}
          </label>
          <select
            value={profile.language}
            onChange={(e) => onUpdateProfile({ language: e.target.value as AppLanguage })}
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] text-sm font-bold text-[var(--kq-text)]"
          >
            {VIDEO_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-[var(--kq-muted)] mt-1.5">
            Applies to menus, hints, explanations, and dynamic puzzle prompts.
          </p>
        </div>

        <div>
          <p className="text-xs font-bold text-[var(--kq-muted)] mb-2">{copy.dailyPracticeGoal}</p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { mins: 2, label: '2 min' },
              { mins: 5, label: '5 min' },
              { mins: 15, label: '15 min' },
            ].map((goal) => (
              <button
                key={goal.mins}
                onClick={() => onUpdateProfile({ dailyGoalMinutes: goal.mins })}
                className={`min-h-[40px] rounded-xl border-2 text-xs font-bold transition-colors ${
                  profile.dailyGoalMinutes === goal.mins
                    ? 'border-[#5C11ED] bg-[#5C11ED]/15 text-[#5C11ED] dark:text-[#CEF818]'
                    : 'border-[var(--kq-border)] bg-[var(--kq-bg)] text-[var(--kq-muted)]'
                }`}
              >
                {goal.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-[var(--kq-text)]">{copy.dailyStreakReminders}</p>
            <p className="text-[11px] text-[var(--kq-muted)] truncate">{copy.openingChallengePrompt}</p>
          </div>
          <button
            onClick={() =>
              onUpdateProfile({ streakRemindersEnabled: !profile.streakRemindersEnabled })
            }
            aria-pressed={profile.streakRemindersEnabled}
            className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold transition-colors shrink-0 ${
              profile.streakRemindersEnabled
                ? 'bg-[#5C11ED] text-white'
                : 'bg-[var(--kq-surface-tint)] text-[var(--kq-muted)]'
            }`}
          >
            {profile.streakRemindersEnabled ? copy.onLabel : copy.offLabel}
          </button>
        </div>

        {/* Home-Screen Progress Widget */}
        <div className="space-y-2.5">
          <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Smartphone className="w-4 h-4 text-[#5C11ED] dark:text-[#CEF818] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[var(--kq-text)]">Home-Screen Progress Widget</p>
                <p className="text-[11px] text-[var(--kq-muted)] truncate">
                  {streak.widgetPinned
                    ? 'Pinned for one-tap streak & daily spark tracking'
                    : 'Keep your streak & Quo right on your phone home screen'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowWidgetGuide((v) => !v)}
              className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold transition-colors shrink-0 ${
                streak.widgetPinned
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-[#5C11ED] text-white'
              }`}
            >
              {showWidgetGuide ? 'Hide' : streak.widgetPinned ? 'Guide' : 'Set Up'}
            </button>
          </div>

          {showWidgetGuide && (
            <div className="space-y-2.5">
              <KnowIQWidgetPreview
                streakDays={Math.max(1, streak.currentStreak)}
                dailyGoalMinutes={profile.dailyGoalMinutes}
                tasksCompletedToday={streak.todayTasksCompleted}
                pinned={streak.widgetPinned}
              />
              <HomeWidgetSetupSteps
                pinned={streak.widgetPinned}
                onConfirmPinned={
                  onTogglePinWidget
                    ? () => {
                        if (!streak.widgetPinned) onTogglePinWidget();
                      }
                    : undefined
                }
              />
            </div>
          )}
        </div>
      </section>

      {/* Safety, Parent Controls & Account */}
      <section className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck
              className={`w-5 h-5 shrink-0 ${
                isChildSafe
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-[#5C11ED] dark:text-[#CEF818]'
              }`}
            />
            <div>
              <h2 className="text-sm font-bold text-[var(--kq-text)]">
                {isChildSafe ? 'Safe Explorer Mode (Under 13)' : 'Family & Privacy Controls'}
              </h2>
              <p className="text-xs text-[var(--kq-muted)]">
                {isChildSafe
                  ? 'Zero ads, and social leagues, invite codes, and external links are locked behind Parent Verification.'
                  : `Active tier: ${ageSpec.label} (${ageSpec.rangeLabel})${
                      cloudUserEmail || profile.email
                        ? ` · ${cloudUserEmail || profile.email}`
                        : ' · 18+ Default'
                    }.`}
              </p>
            </div>
          </div>
        </div>

        {/* Play Store Ad Privacy Preferences (13+ only; Under-13 always sees zero ads) */}
        {!isChildSafe && onChangeAdConsent && (
          <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[var(--kq-text)]">Ad Privacy &amp; Boosts</p>
                <p className="text-[11px] text-[var(--kq-muted)]">
                  Choose personalized or non-personalized ads · {rewardedAdsRemaining}/5 free boosts left today
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangeAdConsent('personalized')}
                aria-pressed={adConsent === 'personalized'}
                className={`min-h-[38px] px-3 rounded-xl border-2 text-xs font-bold transition-colors ${
                  adConsent === 'personalized'
                    ? 'border-[#5C11ED] bg-[#5C11ED]/12 text-[#5C11ED] dark:text-[#CEF818]'
                    : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-muted)]'
                }`}
              >
                Personalized Ads
              </button>
              <button
                type="button"
                onClick={() => onChangeAdConsent('non_personalized')}
                aria-pressed={adConsent === 'non_personalized'}
                className={`min-h-[38px] px-3 rounded-xl border-2 text-xs font-bold transition-colors ${
                  adConsent === 'non_personalized'
                    ? 'border-[#5C11ED] bg-[#5C11ED]/12 text-[#5C11ED] dark:text-[#CEF818]'
                    : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-muted)]'
                }`}
              >
                Non-Personalized
              </button>
            </div>
          </div>
        )}

        {/* Invite code is strictly hidden for Under-13 learners */}
        {!isChildSafe && (
          <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Ticket className="w-4 h-4 text-[#5C11ED] dark:text-[#CEF818] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[var(--kq-text)] truncate">
                  {copy.inviteCodeLabel}: {profile.inviteCode}
                </p>
                <p className="text-[11px] text-[var(--kq-muted)] truncate">
                  {inviteRewards.invitedFriendsTimestamps.length} invited
                  {unlimitedHeartsActive || unlimitedHintsActive ? ` · ${copy.activeLabel}` : ''}
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                void copyTextSafely(profile.inviteCode);
                setCopiedCode(true);
                setTimeout(() => setCopiedCode(false), 1800);
              }}
              className="min-h-[36px] px-3 rounded-xl bg-[#5C11ED] text-white text-xs font-bold flex items-center gap-1 shrink-0"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCode ? copy.copiedLabel : copy.copyLabel}
            </button>
          </div>
        )}

        {/* Data Portability (JSON Export / Import) */}
        <div className="pt-3 border-t border-[var(--kq-border)] space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {onExportBackup && (
              <button
                onClick={() => {
                  onExportBackup();
                  setBackupNotice({ ok: true, text: 'Downloaded your KnowIQ progress backup (JSON).' });
                }}
                className="min-h-[40px] px-3.5 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] hover:border-[#5C11ED] text-xs font-bold text-[var(--kq-text)] flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-[#5C11ED] dark:text-[#CEF818]" /> Export My Data (JSON)
              </button>
            )}

            {onImportBackup && (
              <>
                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    if (file.size > MAX_BACKUP_JSON_BYTES) {
                      setBackupNotice({
                        ok: false,
                        text: 'Backup file exceeds the 2 MB size limit.',
                      });
                      return;
                    }
                    const reader = new FileReader();
                    reader.onerror = () => {
                      setBackupNotice({ ok: false, text: 'Could not read the selected backup file.' });
                    };
                    reader.onload = () => {
                      const result = onImportBackup(String(reader.result ?? ''));
                      setBackupNotice({ ok: result.ok, text: result.message });
                    };
                    reader.readAsText(file);
                  }}
                />
                <button
                  onClick={() => importInputRef.current?.click()}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] hover:border-[#5C11ED] text-xs font-bold text-[var(--kq-text)] flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5 text-[#5C11ED] dark:text-[#CEF818]" /> Restore Backup
                </button>
              </>
            )}
          </div>
          {backupNotice && (
            <p
              className={`text-xs font-semibold ${
                backupNotice.ok
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-500'
              }`}
            >
              {backupNotice.text}
            </p>
          )}
        </div>

        {/* Methodology, Privacy & Terms */}
        {onOpenInfoPage && (
          <div className="pt-3 border-t border-[var(--kq-border)] flex flex-wrap items-center gap-2">
            <button
              onClick={() => onOpenInfoPage('science')}
              className="min-h-[36px] px-3 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] hover:border-[#5C11ED] text-xs font-bold text-[var(--kq-text)] flex items-center gap-1.5"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#5C11ED] dark:text-[#CEF818]" /> Science &amp; Methodology
            </button>
            <button
              onClick={() => onOpenInfoPage('privacy')}
              className="min-h-[36px] px-3 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] hover:border-[#5C11ED] text-xs font-bold text-[var(--kq-text)]"
            >
              Privacy &amp; Child Safety
            </button>
            <button
              onClick={() => onOpenInfoPage('terms')}
              className="min-h-[36px] px-3 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] hover:border-[#5C11ED] text-xs font-bold text-[var(--kq-text)]"
            >
              Terms &amp; Disclaimer
            </button>
          </div>
        )}

        <div className="pt-3 border-t border-[var(--kq-border)] flex flex-wrap items-center justify-between gap-2">
          {!confirmReset ? (
            <button
              onClick={handleRequestReset}
              className="min-h-[40px] px-4 rounded-xl border border-red-400/50 text-red-600 dark:text-red-400 text-xs font-bold flex items-center gap-2"
            >
              <RotateCcw className="w-3.5 h-3.5" /> {copy.resetProgress}
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                }}
                className="min-h-[40px] px-4 rounded-xl bg-red-600 text-white text-xs font-bold"
              >
                {copy.confirmReset}
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] px-4 rounded-xl border border-[var(--kq-border)] text-xs font-bold text-[var(--kq-text)]"
              >
                {copy.cancelLabel}
              </button>
            </div>
          )}

          <p className="text-[11px] text-[var(--kq-muted)]">{copy.disclaimer}</p>
        </div>
      </section>
    </div>
  );
};
