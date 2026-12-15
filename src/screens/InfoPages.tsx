import React from 'react';
import { ArrowLeft, BookOpen, Brain, Lock, Scale, ShieldCheck } from 'lucide-react';
import { InfoPageId } from '../hooks/useAppRouter';

export const InfoPages: React.FC<{
  page: InfoPageId;
  onBack: () => void;
  onSwitchPage: (page: InfoPageId) => void;
}> = ({ page, onBack, onSwitchPage }) => {
  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={onBack}
          className="min-h-[40px] px-3.5 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] hover:border-[#5C11ED] text-xs font-bold text-[var(--kq-text)] flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" /> Back to KnowIQ
        </button>

        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'science', label: 'Science' },
              { id: 'privacy', label: 'Privacy' },
              { id: 'terms', label: 'Terms' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => onSwitchPage(tab.id)}
              className={`min-h-[36px] px-3 rounded-xl text-xs font-bold border transition-colors ${
                page === tab.id
                  ? 'bg-[#5C11ED] border-[#5C11ED] text-white'
                  : 'bg-[var(--kq-surface)] border-[var(--kq-border)] text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {page === 'science' && (
        <article className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#5C11ED]/12 text-[#5C11ED] dark:text-[#CEF818] flex items-center justify-center shrink-0">
              <Brain className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-display font-bold text-[var(--kq-text)]">
                How KnowIQ Measures &amp; Adapts Practice
              </h1>
              <p className="text-xs text-[var(--kq-muted)]">
                Transparent methodology across 13 cognitive skills &amp; 4 pillars
              </p>
            </div>
          </div>

          <div className="space-y-3 text-xs sm:text-sm text-[var(--kq-text)] leading-relaxed">
            <section className="p-4 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-1.5">
              <h2 className="font-bold text-sm flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-[#5C11ED] dark:text-[#CEF818]" /> 1. Four Core Pillars, 13 Skills
              </h2>
              <p className="text-[var(--kq-muted)]">
                KnowIQ organizes practice into <strong>Reasoning</strong> (Fluid Reasoning, Logical Deduction, Quantitative, Creativity), <strong>Memory</strong> (Working Memory, Short-Term Recall, Associative Retrieval), <strong>Focus &amp; Space</strong> (Visual-Spatial, Processing Speed), and <strong>Verbal &amp; Social</strong> (Verbal Comprehension, General Knowledge, Kinship Logic, Social IQ).
              </p>
            </section>

            <section className="p-4 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-1.5">
              <h2 className="font-bold text-sm">2. Guessing-Corrected Elo &amp; Spaced Repetition</h2>
              <p className="text-[var(--kq-muted)]">
                Every puzzle is rated on an Elo difficulty ladder. Each answer updates your skill estimate using a guessing-corrected logistic expectation (so 4-option multiple choice accounts for the 25% chance floor). Missed patterns are automatically scheduled for fresh-variant review using expanding intervals (1 → 3 → 7 → 14 days).
              </p>
            </section>

            <section className="p-4 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-1.5">
              <h2 className="font-bold text-sm">3. Honest Non-Clinical Framing</h2>
              <p className="text-[var(--kq-muted)]">
                Your <strong>KnowIQ Skill Index</strong> and Mastery Band track your puzzle accuracy and speed inside KnowIQ. KnowIQ is an educational brain-training game, not a clinical intelligence test, medical device, or diagnostic assessment.
              </p>
            </section>
          </div>
        </article>
      )}

      {page === 'privacy' && (
        <article className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-display font-bold text-[var(--kq-text)]">
                Privacy &amp; Child Safety Policy
              </h1>
              <p className="text-xs text-[var(--kq-muted)]">
                Local-first by default · Optional Google Cloud Sync · Under-13 Safe Explorer
              </p>
            </div>
          </div>

          <div className="space-y-3 text-xs sm:text-sm text-[var(--kq-muted)] leading-relaxed">
            <p>
              <strong className="text-[var(--kq-text)]">Local-First Guest Play:</strong> You can play KnowIQ without creating an account. Your profile, streaks, and puzzle history stay in your browser&apos;s local storage and can be exported or erased anytime in the <strong>Me</strong> tab.
            </p>
            <p>
              <strong className="text-[var(--kq-text)]">Optional Cloud Sync:</strong> If you sign in with Google, your cognitive progress syncs to your private user document in Cloud Firestore. Your email address is stored in an isolated owner-only account document and is never displayed on public leagues or duel rooms. Custom uploaded avatar photos stay strictly on your device and are never uploaded to public collections.
            </p>
            <p>
              <strong className="text-[var(--kq-text)]">Under-13 Safe Explorer Mode (COPPA):</strong> When a learner&apos;s age is set under 13, KnowIQ automatically disables all commercial advertising, public weekly leagues, invite codes, external share links, and cloud duel publishing, and protects profile/reset actions behind a Parent Gate. Learners who do not enter an email or explicit child age default to 18+ Adult mode.
            </p>
            <p>
              <strong className="text-[var(--kq-text)]">Advertising &amp; Ad Privacy (Google AdMob):</strong> For learners aged 13 and older, KnowIQ uses Google AdMob (and optional web ads) to keep all 12 cognitive worlds free — including opt-in Rewarded Videos for optional boosts, frequency-capped post-session interstitials, and clearly labeled native feed cards. You can switch between Personalized and Non-Personalized ads anytime under <strong>Me → Family &amp; Privacy Controls</strong>.
            </p>
            <p>
              <strong className="text-[var(--kq-text)]">Data Portability &amp; Deletion:</strong> Use <em>Export My Data (JSON)</em> under <strong>Me</strong> to download a full copy of your progress, or use <em>Reset Progress</em> to clear local data.
            </p>
          </div>
        </article>
      )}

      {page === 'terms' && (
        <article className="rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#5C11ED]/12 text-[#5C11ED] dark:text-[#CEF818] flex items-center justify-center shrink-0">
              <Scale className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-display font-bold text-[var(--kq-text)]">
                Terms of Use &amp; Disclaimer
              </h1>
              <p className="text-xs text-[var(--kq-muted)]">
                Fair play, educational framing, and acceptable use
              </p>
            </div>
          </div>

          <div className="space-y-3 text-xs sm:text-sm text-[var(--kq-muted)] leading-relaxed">
            <p>
              <strong className="text-[var(--kq-text)]">Educational Purpose Only:</strong> KnowIQ provides daily cognitive puzzles for entertainment and personal skill practice. Skill Index values, mastery bands, and percentile estimates reflect in-app puzzle performance only and do not constitute clinical, psychological, or medical advice.
            </p>
            <p>
              <strong className="text-[var(--kq-text)]">Fair Play in Duels &amp; Leagues:</strong> Cloud duels and weekly cohorts are designed for friendly competition. Automated score tampering, impersonation, or offensive nicknames are prohibited and enforced by server-side security rules.
            </p>
            <p className="flex items-center gap-1.5 text-xs pt-2 border-t border-[var(--kq-border)]">
              <Lock className="w-3.5 h-3.5 shrink-0" /> KnowIQ Web Platform · Built for safe, focused daily learning.
            </p>
          </div>
        </article>
      )}
    </div>
  );
};
