import React, { useState } from 'react';
import { Award, CheckCircle2, Crown, Lock, Trophy } from 'lucide-react';
import { TrophyProgress, TrophyTier } from '../engine/gamification';

const TIER_STYLES: Record<TrophyTier, { label: string; accent: string }> = {
  bronze: { label: 'Bronze', accent: 'text-amber-700 dark:text-amber-400' },
  silver: { label: 'Silver', accent: 'text-slate-600 dark:text-slate-300' },
  gold: { label: 'Gold', accent: 'text-[#D97706] dark:text-[#FFB020]' },
  mythic: { label: 'Mythic', accent: 'text-[#5C11ED] dark:text-[#CEF818]' },
};

export const TrophyVaultSection: React.FC<{
  trophies: TrophyProgress[];
}> = ({ trophies }) => {
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const unlockedCount = trophies.filter((t) => t.unlocked).length;

  const visible = trophies.filter((t) => {
    if (filter === 'unlocked') return t.unlocked;
    if (filter === 'locked') return !t.unlocked;
    return true;
  });

  return (
    <section className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2.5">
          <h2 className="text-base sm:text-lg font-bold text-[var(--kq-text)] flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#FFB020]" /> Trophy Vault
          </h2>
          <span className="text-xs font-semibold text-[var(--kq-muted)] tabular-nums">
            {unlockedCount}/{trophies.length}
          </span>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)]">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'unlocked', label: `Earned (${unlockedCount})` },
              { id: 'locked', label: 'Next' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                filter === tab.id
                  ? 'bg-[#5C11ED] text-white'
                  : 'text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="p-4 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] text-center text-xs text-[var(--kq-muted)]">
          {filter === 'unlocked'
            ? 'Finish a round to unlock your first trophy.'
            : 'All trophies unlocked — Polymath mastery!'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {visible.map((t) => {
            const pct = Math.min(100, Math.round((t.progress / Math.max(1, t.target)) * 100));
            const tier = TIER_STYLES[t.tier];
            return (
              <div
                key={t.id}
                className={`p-3 rounded-2xl border space-y-2 transition-colors ${
                  t.unlocked
                    ? 'bg-[var(--kq-bg)] border-[#5C11ED]/30'
                    : 'bg-[var(--kq-bg)]/60 border-[var(--kq-border)] opacity-85'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      t.unlocked
                        ? t.tier === 'mythic'
                          ? 'bg-[#5C11ED] text-[#CEF818]'
                          : t.tier === 'gold'
                            ? 'bg-amber-500/20 text-[#D97706] dark:text-[#FFB020]'
                            : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'bg-[var(--kq-surface-tint)] text-[var(--kq-muted)]'
                    }`}
                  >
                    {!t.unlocked ? (
                      <Lock className="w-3.5 h-3.5" />
                    ) : t.tier === 'mythic' ? (
                      <Crown className="w-4 h-4" />
                    ) : t.tier === 'gold' ? (
                      <Trophy className="w-4 h-4" />
                    ) : (
                      <Award className="w-4 h-4" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[var(--kq-text)] truncate">{t.title}</p>
                      {t.unlocked ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      ) : (
                        <span className="text-[10px] font-bold text-[var(--kq-muted)] tabular-nums shrink-0">
                          {t.progress}/{t.target}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--kq-muted)] truncate">
                      {t.description} ·{' '}
                      <span className={`font-semibold ${tier.accent}`}>+{t.rewardSparks}</span>
                    </p>
                  </div>
                </div>

                {!t.unlocked && (
                  <div className="h-1 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#5C11ED] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
