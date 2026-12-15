import React, { useEffect, useState } from 'react';
import { Sparkles, X, Zap } from 'lucide-react';
import { playFeedbackSound } from '../utils/feedbackAudio';

export interface DailyChestReward {
  sparks: number;
  doubleXpMinutes: number;
}

export const DailyQuestChestModal: React.FC<{
  reward: DailyChestReward;
  soundEnabled: boolean;
  onClaim: () => void;
  onClose: () => void;
}> = ({ reward, soundEnabled, onClaim, onClose }) => {
  const [taps, setTaps] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const opened = taps >= 3;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleTapChest = () => {
    if (opened) return;
    const next = taps + 1;
    setTaps(next);
    setShakeKey((k) => k + 1);
    if (next >= 3) {
      playFeedbackSound('chest', soundEnabled);
    } else {
      playFeedbackSound('unlock', soundEnabled, next);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Daily Quest Mystery Chest"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 sm:p-6 shadow-2xl text-center space-y-4 relative">
        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-[var(--kq-muted)] hover:bg-[var(--kq-surface-tint)]"
          aria-label="Close chest"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-1 pt-1">
          <p className="text-xs font-bold text-[#5C11ED] dark:text-[#CEF818]">
            Daily Quest Complete
          </p>
          <h2 className="text-lg font-display font-bold text-[var(--kq-text)]">
            {opened ? 'Mystery Chest Opened!' : 'Tap to Crack the Chest'}
          </h2>
          <p className="text-xs text-[var(--kq-muted)]">
            {opened
              ? 'All 3 daily missions cleared — enjoy your mind-power boost.'
              : `${3 - taps} more ${3 - taps === 1 ? 'tap' : 'taps'} to unlock today’s reward`}
          </p>
        </div>

        {/* Interactive Tactile SVG Treasure Chest */}
        <div className="py-2 flex justify-center">
          <button
            type="button"
            onClick={handleTapChest}
            disabled={opened}
            key={shakeKey}
            aria-label={opened ? 'Chest opened' : 'Tap chest to open'}
            className={`relative w-32 h-32 rounded-3xl flex items-center justify-center transition-transform focus-visible:outline-2 ${
              opened
                ? 'bg-[#CEF818]/20 border-2 border-[#CEF818]'
                : 'bg-[#5C11ED]/10 border-2 border-[#5C11ED]/35 hover:scale-105 active:scale-95 animate-kq-chest-wobble cursor-pointer'
            }`}
          >
            <svg viewBox="0 0 120 120" className="w-24 h-24">
              {/* Glow aura */}
              {(taps >= 2 || opened) && (
                <circle
                  cx="60"
                  cy="58"
                  r="46"
                  fill={opened ? '#CEF818' : '#5C11ED'}
                  opacity={opened ? 0.28 : 0.16}
                />
              )}
              {/* Chest base */}
              <rect
                x="22"
                y="54"
                width="76"
                height="44"
                rx="8"
                fill="#5C11ED"
                stroke="#1E0B5C"
                strokeWidth="3"
              />
              {/* Gold vertical straps */}
              <rect x="34" y="54" width="8" height="44" fill="#FFB020" />
              <rect x="78" y="54" width="8" height="44" fill="#FFB020" />
              {/* Chest lid */}
              <g
                transform={opened ? 'translate(0, -14) rotate(-14 60 54)' : 'translate(0, 0)'}
                style={{ transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)' }}
              >
                <path
                  d="M 20 54 Q 20 30 60 30 Q 100 30 100 54 Z"
                  fill="#7C3AED"
                  stroke="#1E0B5C"
                  strokeWidth="3"
                />
                <rect x="34" y="34" width="8" height="20" fill="#FFB020" />
                <rect x="78" y="34" width="8" height="20" fill="#FFB020" />
              </g>
              {/* Lock clasp */}
              <rect
                x="52"
                y="49"
                width="16"
                height="16"
                rx="4"
                fill={opened ? '#CEF818' : '#FFB020'}
                stroke="#1E0B5C"
                strokeWidth="2.5"
              />
              {opened && (
                <>
                  <circle cx="44" cy="24" r="4" fill="#CEF818" />
                  <circle cx="76" cy="22" r="5" fill="#FFB020" />
                  <circle cx="60" cy="16" r="3.5" fill="#5C11ED" />
                </>
              )}
            </svg>
          </button>
        </div>

        {/* Tap progress pips */}
        {!opened ? (
          <div className="space-y-3">
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3].map((step) => (
                <span
                  key={step}
                  className={`h-2 w-8 rounded-full transition-colors ${
                    taps >= step ? 'bg-[#5C11ED] dark:bg-[#CEF818]' : 'bg-[var(--kq-surface-tint)]'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={handleTapChest}
              className="w-full min-h-[44px] rounded-2xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white font-bold text-sm transition-colors"
            >
              Tap Chest ({taps}/3)
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] text-center">
                <p className="text-base font-display font-bold text-[#5C11ED] dark:text-[#CEF818] tabular-nums flex items-center justify-center gap-1">
                  <Sparkles className="w-4 h-4 text-[#FFB020]" />+{reward.sparks}
                </p>
                <p className="text-[11px] font-semibold text-[var(--kq-muted)]">Sparks</p>
              </div>
              <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] text-center">
                <p className="text-base font-display font-bold text-emerald-600 dark:text-emerald-400 tabular-nums flex items-center justify-center gap-1">
                  <Zap className="w-4 h-4 fill-current" />
                  {reward.doubleXpMinutes}m 2× XP
                </p>
                <p className="text-[11px] font-semibold text-[var(--kq-muted)]">Active Boost</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClaim}
              className="w-full min-h-[44px] rounded-2xl bg-[#CEF818] hover:bg-[#b8e20e] text-[#1E0B5C] font-bold text-sm transition-colors"
            >
              Collect Rewards
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
