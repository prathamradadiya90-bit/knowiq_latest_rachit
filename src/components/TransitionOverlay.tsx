import React, { useEffect, useRef } from 'react';
import { Sparkles } from 'lucide-react';
import { AvatarRecipe } from '../types/knowiq';
import { AvatarPortrait } from './AvatarRenderer';

export type ActiveTransitionState =
  | {
      id: string;
      kind: 'CHAPTER_CLOUD_WIPE';
      fromTitle: string;
      toTitle: string;
      planetName: string;
      toEmoji: string;
      accentColorHex: string;
      onCommit: () => void;
    }
  | {
      id: string;
      kind: 'UNIT_AVATAR_JUMP';
      fromUnitLabel: string;
      fromEmoji: string;
      toUnitLabel: string;
      toEmoji: string;
      accentColorHex: string;
      onCommit: () => void;
    };

export const TransitionOverlay: React.FC<{
  transition: ActiveTransitionState;
  avatarRecipe: AvatarRecipe;
  xp: number;
  onFinish: () => void;
}> = ({ transition, avatarRecipe, xp, onFinish }) => {
  const onCommitRef = useRef(transition.onCommit);
  const onFinishRef = useRef(onFinish);
  onCommitRef.current = transition.onCommit;
  onFinishRef.current = onFinish;

  useEffect(() => {
    let committed = false;
    const commitDelay = transition.kind === 'CHAPTER_CLOUD_WIPE' ? 720 : 880;
    const endDelay = transition.kind === 'CHAPTER_CLOUD_WIPE' ? 1640 : 1420;

    const commitTimer = setTimeout(() => {
      if (!committed) {
        committed = true;
        onCommitRef.current();
      }
    }, commitDelay);

    const endTimer = setTimeout(() => {
      if (!committed) {
        committed = true;
        onCommitRef.current();
      }
      onFinishRef.current();
    }, endDelay);

    return () => {
      clearTimeout(commitTimer);
      clearTimeout(endTimer);
    };
  }, [transition.id, transition.kind]);

  if (transition.kind === 'CHAPTER_CLOUD_WIPE') {
    return (
      <div
        className="fixed inset-0 z-[100] pointer-events-none flex items-center justify-center overflow-hidden"
        aria-live="polite"
      >
        {/* Left Sweeping Cloud Bank */}
        <div className="animate-kq-cloud-left fixed inset-y-0 left-0 w-[68vw] flex flex-col justify-between pointer-events-none">
          <div className="w-full h-[55%] rounded-r-full bg-gradient-to-br from-white via-[#EEF2FF] to-[#E2E8F0] dark:from-[#3B425B] dark:via-[#2F354B] dark:to-[#24293B] shadow-2xl opacity-95 -ml-10 -mt-8 blur-[1px]" />
          <div className="w-[115%] h-[58%] rounded-r-full bg-gradient-to-tr from-[#F8FAFC] via-white to-[#EDE9FE] dark:from-[#343A52] dark:via-[#3E4561] dark:to-[#282C3E] shadow-2xl -ml-8 -mb-10" />
        </div>

        {/* Right Sweeping Cloud Bank */}
        <div className="animate-kq-cloud-right fixed inset-y-0 right-0 w-[68vw] flex flex-col justify-between pointer-events-none">
          <div className="w-full h-[58%] rounded-l-full bg-gradient-to-bl from-white via-[#F5F3FF] to-[#E2E8F0] dark:from-[#3B425B] dark:via-[#2F354B] dark:to-[#24293B] shadow-2xl opacity-95 -mr-10 -mt-10 blur-[1px]" />
          <div className="w-[115%] h-[55%] rounded-l-full bg-gradient-to-tl from-[#F8FAFC] via-white to-[#E0F2FE] dark:from-[#343A52] dark:via-[#3E4561] dark:to-[#282C3E] shadow-2xl -mr-8 -mb-8" />
        </div>

        {/* Center Planet Arrival Crest */}
        <div className="animate-kq-planet-pop relative z-10 flex flex-col items-center text-center px-6 py-5 rounded-3xl bg-[var(--kq-surface)]/95 border-2 border-[#CEF818] shadow-2xl max-w-xs mx-4">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center text-4xl shadow-inner mb-2 border-4 border-white/80"
            style={{ backgroundColor: `${transition.accentColorHex}26` }}
          >
            <span className="emoji-3d">{transition.toEmoji}</span>
          </div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C11ED] dark:text-[#CEF818]">
            {transition.planetName}
          </p>
          <h2 className="text-xl font-display font-bold text-[var(--kq-text)] leading-tight">
            {transition.toTitle}
          </h2>
          <p className="text-xs text-[var(--kq-muted)] mt-1 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-[#FFB020]" /> Entering new theme world
          </p>
        </div>
      </div>
    );
  }

  // UNIT_AVATAR_JUMP transition: User's 3D Avatar leaps along a parabolic arc from Unit A -> Unit B
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
      aria-live="polite"
    >
      <div className="w-full max-w-sm rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 shadow-2xl space-y-5 text-center overflow-hidden">
        <p className="text-xs font-bold uppercase tracking-wider text-[#5C11ED] dark:text-[#CEF818]">
          Unit Jump
        </p>

        {/* Stage where user's 3D avatar physically jumps from left platform to right platform */}
        <div className="relative h-44 flex flex-col justify-end items-center">
          {/* Parabolic Dotted Jump Arc */}
          <svg
            viewBox="0 0 260 120"
            className="absolute inset-x-0 top-3 w-full h-28 pointer-events-none"
            aria-hidden="true"
          >
            <path
              d="M 42 98 Q 130 6 218 98"
              fill="none"
              stroke={transition.accentColorHex}
              strokeWidth="3"
              strokeDasharray="6 6"
              strokeLinecap="round"
              opacity={0.75}
            />
          </svg>

          {/* Moving Ground Shadow */}
          <div className="animate-kq-shadow-jump absolute bottom-7 w-12 h-3 rounded-full bg-black/35 blur-[2px]" />

          {/* Jumping 3D Avatar */}
          <div className="animate-kq-jump-x relative z-20 mb-7">
            <div className="animate-kq-jump-y">
              <AvatarPortrait recipe={avatarRecipe} size={64} roundedSquare xp={xp} />
            </div>
          </div>

          {/* Twin Stepping Platforms */}
          <div className="w-full flex items-end justify-between px-3">
            <div className="w-28 px-2 py-2 rounded-2xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)]">
              <span className="emoji-3d text-lg block">{transition.fromEmoji}</span>
              <p className="text-[11px] font-bold text-[var(--kq-muted)] truncate">
                {transition.fromUnitLabel}
              </p>
            </div>
            <div
              className="w-28 px-2 py-2 rounded-2xl border-2 text-center shadow-sm"
              style={{
                borderColor: transition.accentColorHex,
                backgroundColor: `${transition.accentColorHex}18`,
              }}
            >
              <span className="emoji-3d text-lg block">{transition.toEmoji}</span>
              <p className="text-[11px] font-bold text-[var(--kq-text)] truncate">
                {transition.toUnitLabel}
              </p>
            </div>
          </div>
        </div>

        <h3 className="text-base font-bold text-[var(--kq-text)] truncate">
          → {transition.toUnitLabel}
        </h3>
      </div>
    </div>
  );
};
