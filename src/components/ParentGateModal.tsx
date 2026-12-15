import React, { useEffect, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';

interface GateProblem {
  prompt: string;
  answer: number;
  choices: number[];
}

function createAdultGateProblem(): GateProblem {
  const a = Math.floor(Math.random() * 7) + 12; // 12..18
  const b = Math.floor(Math.random() * 5) + 4; // 4..8
  const c = Math.floor(Math.random() * 11) + 5; // 5..15
  const subtract = Math.random() > 0.5;
  const answer = subtract ? a * b - c : a * b + c;
  const prompt = subtract ? `${a} × ${b} − ${c} = ?` : `${a} × ${b} + ${c} = ?`;

  const set = new Set<number>([answer]);
  const offsets = [-12, -8, -4, -3, 3, 4, 7, 11];
  while (set.size < 4) {
    const off = offsets[Math.floor(Math.random() * offsets.length)];
    const cand = answer + off;
    if (cand > 0) set.add(cand);
  }
  const choices = Array.from(set).sort((x, y) => x - y);
  return { prompt, answer, choices };
}

export const ParentGateModal: React.FC<{
  actionLabel: string;
  onSuccess: () => void;
  onCancel: () => void;
}> = ({ actionLabel, onSuccess, onCancel }) => {
  const [problem, setProblem] = useState<GateProblem>(() => createAdultGateProblem());
  const [errorNote, setErrorNote] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  const handlePick = (val: number) => {
    if (val === problem.answer) {
      onSuccess();
      return;
    }
    setErrorNote('Not quite — try a fresh check below.');
    setProblem(createAdultGateProblem());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="parent-gate-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-sm rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#5C11ED]/12 flex items-center justify-center text-[#5C11ED] dark:text-[#CEF818] shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 id="parent-gate-title" className="text-base font-bold text-[var(--kq-text)]">
                Parent Verification
              </h2>
              <p className="text-xs text-[var(--kq-muted)]">
                Ask an adult to continue: {actionLabel}
              </p>
            </div>
          </div>
          <button
            onClick={onCancel}
            className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center text-[var(--kq-muted)] hover:bg-[var(--kq-surface-tint)]"
            aria-label="Close parent check"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] p-4 text-center space-y-1">
          <p className="text-xs font-semibold text-[var(--kq-muted)]">Solve to unlock</p>
          <p className="text-xl font-display font-bold text-[var(--kq-text)] tabular-nums">
            {problem.prompt}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {problem.choices.map((choice) => (
            <button
              key={choice}
              onClick={() => handlePick(choice)}
              className="min-h-[46px] rounded-2xl bg-[var(--kq-bg)] border-2 border-[var(--kq-border)] hover:border-[#5C11ED] text-base font-bold text-[var(--kq-text)] tabular-nums transition-colors"
            >
              {choice}
            </button>
          ))}
        </div>

        {errorNote && (
          <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 text-center">
            {errorNote}
          </p>
        )}

        <button
          onClick={onCancel}
          className="w-full min-h-[42px] rounded-xl text-xs font-bold text-[var(--kq-muted)] hover:bg-[var(--kq-surface-tint)]"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};
