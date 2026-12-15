import React, { useState } from 'react';
import { Check, Flame, Share, Smartphone, Sparkles } from 'lucide-react';
import { QuoMascot } from './QuoMascot';

function detectDefaultPlatform(): 'ios' | 'android' {
  if (typeof navigator === 'undefined') return 'android';
  return /iphone|ipad|ipod/i.test(navigator.userAgent) ? 'ios' : 'android';
}

export const KnowIQWidgetPreview: React.FC<{
  streakDays?: number;
  dailyGoalMinutes?: number;
  tasksCompletedToday?: number;
  pinned?: boolean;
}> = ({ streakDays = 1, dailyGoalMinutes = 5, tasksCompletedToday = 0, pinned = false }) => {
  const doneToday = tasksCompletedToday > 0;
  return (
    <div className="relative rounded-3xl bg-gradient-to-br from-[#1E0B5C] via-[#3A0AA8] to-[#5C11ED] text-white p-4 shadow-md overflow-hidden border border-white/15">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-[#CEF818]/20 blur-2xl"
      />
      <div className="relative flex items-center justify-between gap-3">
        <div className="space-y-2 min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#CEF818]">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>KnowIQ</span>
            {pinned && (
              <span className="inline-flex items-center gap-0.5 text-emerald-300 normal-case tracking-normal">
                · <Check className="w-3 h-3" /> Pinned
              </span>
            )}
          </div>

          <div className="flex items-baseline gap-2">
            <span className="inline-flex items-center gap-1 text-2xl font-display font-extrabold tabular-nums leading-none">
              <Flame className="w-5 h-5 text-[#FF8A00] fill-[#FF8A00]" />
              {streakDays}d
            </span>
            <span className="text-xs font-semibold text-white/75">streak</span>
          </div>

          <p className="text-xs font-semibold text-white/90 leading-snug">
            {doneToday
              ? 'Today’s brain spark complete!'
              : `Ready for your ${dailyGoalMinutes}-min brain spark?`}
          </p>

          <div className="w-36 h-1.5 rounded-full bg-white/20 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#CEF818] transition-all duration-300"
              style={{ width: doneToday ? '100%' : '28%' }}
            />
          </div>
        </div>

        <div className="shrink-0 flex flex-col items-center">
          <QuoMascot expression={doneToday ? 'CELEBRATE' : 'WELCOME'} size={66} />
        </div>
      </div>
    </div>
  );
};

export const HomeWidgetSetupSteps: React.FC<{
  onConfirmPinned?: () => void;
  pinned?: boolean;
}> = ({ onConfirmPinned, pinned = false }) => {
  const [platform, setPlatform] = useState<'android' | 'ios'>(detectDefaultPlatform);

  const steps =
    platform === 'android'
      ? [
          'Open your browser menu (⋮) in the top-right corner.',
          'Tap "Add to Home screen" to place KnowIQ on your phone.',
          'Long-press an empty space on your home screen → tap Widgets → select KnowIQ Progress.',
        ]
      : [
          'Tap the Share button at the bottom of Safari.',
          'Scroll down and tap "Add to Home Screen", then tap Add.',
          'Pin KnowIQ on your first home screen page or Today View for one-tap daily progress.',
        ];

  return (
    <div className="rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[var(--kq-text)] flex items-center gap-1.5">
          {platform === 'ios' ? (
            <Share className="w-3.5 h-3.5 text-[#5C11ED] dark:text-[#CEF818]" />
          ) : (
            <Smartphone className="w-3.5 h-3.5 text-[#5C11ED] dark:text-[#CEF818]" />
          )}
          How to add your widget
        </span>
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[var(--kq-surface)] border border-[var(--kq-border)]">
          {(
            [
              { id: 'android', label: 'Android' },
              { id: 'ios', label: 'iOS' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPlatform(tab.id)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                platform === tab.id
                  ? 'bg-[#5C11ED] text-white'
                  : 'text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <ol className="space-y-2">
        {steps.map((text, idx) => (
          <li key={idx} className="flex items-start gap-2.5 text-xs text-[var(--kq-text)]">
            <span className="w-5 h-5 rounded-full bg-[#5C11ED]/12 text-[#5C11ED] dark:text-[#CEF818] text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
              {idx + 1}
            </span>
            <span className="leading-snug">{text}</span>
          </li>
        ))}
      </ol>

      {onConfirmPinned && (
        <button
          type="button"
          onClick={onConfirmPinned}
          className={`w-full min-h-[40px] px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
            pinned
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
              : 'bg-[#5C11ED] hover:bg-[#3A0AA8] text-white'
          }`}
        >
          <Check className="w-4 h-4" />
          {pinned ? 'Widget Added to Home Screen' : 'Done — I Added the Widget'}
        </button>
      )}
    </div>
  );
};
