import React from 'react';
import { Check, Compass, Flag, RotateCcw, Sparkles, X } from 'lucide-react';
import { RoverCommand, RoverDirection } from '../types/knowiq';

/* -------------------------------------------------------------------------- */
/* 1. Interactive Balance Scale Board                                         */
/* -------------------------------------------------------------------------- */
export const BalanceScaleBoard: React.FC<{
  leftExpression: string;
  leftTargetWeight: number;
  rightBaseWeight: number;
  weightChips: number[];
  maxChips: number;
  selectedChipIndices: number[];
  disabled: boolean;
  onChange: (nextIndices: number[]) => void;
}> = ({
  leftExpression,
  leftTargetWeight,
  rightBaseWeight,
  weightChips,
  maxChips,
  selectedChipIndices,
  disabled,
  onChange,
}) => {
  const addedSum = selectedChipIndices.reduce((acc, idx) => acc + (weightChips[idx] ?? 0), 0);
  const rightTotal = rightBaseWeight + addedSum;
  const isBalanced = rightTotal === leftTargetWeight;

  // Before checking: beam responds smoothly to loaded chip weight (no trial-and-error spoiler!).
  // After checking: settles into true left-vs-right physics tilt!
  const beamAngle = disabled
    ? Math.max(-14, Math.min(14, (rightTotal - leftTargetWeight) * 1.4))
    : Math.max(-10, Math.min(10, -8 + selectedChipIndices.length * 3.5));

  const toggleChip = (idx: number) => {
    if (disabled) return;
    if (selectedChipIndices.includes(idx)) {
      onChange(selectedChipIndices.filter((i) => i !== idx));
    } else if (selectedChipIndices.length < maxChips) {
      onChange([...selectedChipIndices, idx]);
    }
  };

  return (
    <div className="space-y-4">
      {/* Animated SVG Scale */}
      <div className="rounded-2xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)] p-3.5 sm:p-4 max-w-md mx-auto">
        <svg viewBox="0 0 320 156" className="w-full h-auto max-h-[168px] mx-auto overflow-visible">
          {/* Base Pedestal */}
          <rect x="116" y="138" width="88" height="10" rx="5" fill="#5C11ED" opacity="0.25" />
          <path d="M160 44 L144 138 L176 138 Z" fill="#5C11ED" opacity="0.2" />
          <circle cx="160" cy="44" r="7" fill="#5C11ED" />

          {/* Tilting Beam Group */}
          <g
            style={{
              transform: `rotate(${beamAngle}deg)`,
              transformOrigin: '160px 44px',
              transition: 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <line
              x1="46"
              y1="44"
              x2="274"
              y2="44"
              stroke={disabled && isBalanced ? '#10B981' : '#5C11ED'}
              strokeWidth="6"
              strokeLinecap="round"
            />
            <circle cx="46" cy="44" r="5" fill="#CEF818" stroke="#1E0B5C" strokeWidth="1.5" />
            <circle cx="274" cy="44" r="5" fill="#CEF818" stroke="#1E0B5C" strokeWidth="1.5" />

            {/* Left Pan Hangers & Box */}
            <line x1="46" y1="44" x2="28" y2="96" stroke="#5C11ED" strokeWidth="2" opacity="0.55" />
            <line x1="46" y1="44" x2="64" y2="96" stroke="#5C11ED" strokeWidth="2" opacity="0.55" />
            <rect
              x="12"
              y="96"
              width="68"
              height="28"
              rx="10"
              fill="#1E0B5C"
              stroke="#5C11ED"
              strokeWidth="2"
            />
            <text
              x="46"
              y="114"
              textAnchor="middle"
              fill="#CEF818"
              fontSize="11.5"
              fontWeight="800"
            >
              {leftExpression}
            </text>

            {/* Right Pan Hangers & Box */}
            <line x1="274" y1="44" x2="256" y2="96" stroke="#5C11ED" strokeWidth="2" opacity="0.55" />
            <line x1="274" y1="44" x2="292" y2="96" stroke="#5C11ED" strokeWidth="2" opacity="0.55" />
            <rect
              x="240"
              y="96"
              width="68"
              height="28"
              rx="10"
              fill={disabled ? (isBalanced ? '#10B981' : '#F59E0B') : '#5C11ED'}
            />
            <text
              x="274"
              y="114"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="12"
              fontWeight="800"
            >
              {rightTotal}
            </text>
          </g>
        </svg>

        {/* Right Pan Breakdown Pill */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <span className="text-[var(--kq-muted)] tabular-nums">
            Right pan: {rightBaseWeight} base
            {selectedChipIndices.length > 0 && (
              <span className="text-[#5C11ED] dark:text-[#CEF818]">
                {' '}
                + {selectedChipIndices.map((i) => weightChips[i]).join(' + ')} = {rightTotal}
              </span>
            )}
          </span>
          {!disabled && selectedChipIndices.length > 0 && (
            <button
              onClick={() => onChange([])}
              className="text-[11px] font-bold text-[var(--kq-muted)] hover:text-[#5C11ED] flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Tactile Weight Chips */}
      <div className="space-y-2">
        <p className="text-xs font-bold text-[var(--kq-muted)] text-center tabular-nums">
          Tap weight chips to load onto right pan ({selectedChipIndices.length}/{maxChips} used)
        </p>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 max-w-md mx-auto">
          {weightChips.map((val, idx) => {
            const selected = selectedChipIndices.includes(idx);
            const atLimit = !selected && selectedChipIndices.length >= maxChips;
            return (
              <button
                key={`${val}_${idx}`}
                disabled={disabled || atLimit}
                onClick={() => toggleChip(idx)}
                className={`min-h-[48px] rounded-2xl border-2 font-display font-bold text-base tabular-nums transition-all ${
                  selected
                    ? 'bg-[#5C11ED] border-[#CEF818] text-white shadow-sm -translate-y-0.5'
                    : 'bg-[var(--kq-surface)] border-[var(--kq-border)] text-[var(--kq-text)] hover:border-[#5C11ED]/60 disabled:opacity-40'
                }`}
              >
                +{val}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Interactive 3×3 Logic Deduction Grid                                    */
/* -------------------------------------------------------------------------- */
export const LogicDeductionBoard: React.FC<{
  rowLabels: string[];
  colLabels: string[];
  clues: string[];
  solutionRowToCol: number[];
  marks: Record<string, 'yes' | 'no'>;
  disabled: boolean;
  onChange: (nextMarks: Record<string, 'yes' | 'no'>) => void;
}> = ({ rowLabels, colLabels, clues, solutionRowToCol, marks, disabled, onChange }) => {
  const cycleCell = (r: number, c: number) => {
    if (disabled) return;
    const key = `${r}_${c}`;
    const cur = marks[key];
    const next = { ...marks };
    if (!cur) {
      next[key] = 'yes';
    } else if (cur === 'yes') {
      next[key] = 'no';
    } else {
      delete next[key];
    }
    onChange(next);
  };

  const yesCount = Object.values(marks).filter((v) => v === 'yes').length;

  return (
    <div className="space-y-4">
      {/* Clues Strip */}
      <div className="rounded-2xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)] p-3.5 space-y-1.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C11ED] dark:text-[#CEF818]">
          Clues (Tap cell: ✓ Match · ✕ Rule Out)
        </p>
        <ul className="space-y-1 text-xs sm:text-sm font-semibold text-[var(--kq-text)]">
          {clues.map((clue, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="text-[#5C11ED] dark:text-[#CEF818] font-bold tabular-nums">
                {idx + 1}.
              </span>
              <span>{clue}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* 3x3 Interactive Matrix */}
      <div className="max-w-sm mx-auto space-y-2">
        <div className="grid grid-cols-4 gap-2 items-center">
          <div />
          {colLabels.map((col) => (
            <div
              key={col}
              className="text-center text-xs font-bold text-[var(--kq-muted)] truncate px-1"
            >
              {col}
            </div>
          ))}

          {rowLabels.map((row, r) => (
            <React.Fragment key={row}>
              <div className="text-xs sm:text-sm font-bold text-[var(--kq-text)] truncate pr-1">
                {row}
              </div>
              {colLabels.map((col, c) => {
                const key = `${r}_${c}`;
                const mark = marks[key];
                const isTrueSolution = solutionRowToCol[r] === c;
                const showCorrectHighlight = disabled && isTrueSolution;
                const showWrongYes = disabled && mark === 'yes' && !isTrueSolution;

                return (
                  <button
                    key={key}
                    disabled={disabled}
                    onClick={() => cycleCell(r, c)}
                    aria-label={`${row} with ${col}: ${mark ?? 'blank'}`}
                    className={`min-h-[50px] rounded-xl border-2 flex items-center justify-center font-bold transition-all ${
                      showCorrectHighlight
                        ? 'border-emerald-500 bg-emerald-500/18 text-emerald-600 dark:text-emerald-400'
                        : showWrongYes
                          ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                          : mark === 'yes'
                            ? 'border-[#5C11ED] bg-[#5C11ED] text-white shadow-sm'
                            : mark === 'no'
                              ? 'border-[var(--kq-border)] bg-[var(--kq-surface-tint)] text-[var(--kq-muted)]'
                              : 'border-[var(--kq-border)] bg-[var(--kq-surface)] hover:border-[#5C11ED]/60 text-[var(--kq-muted)]'
                    }`}
                  >
                    {showCorrectHighlight ? (
                      <Check className="w-5 h-5" />
                    ) : mark === 'yes' ? (
                      <Check className="w-5 h-5" />
                    ) : mark === 'no' ? (
                      <X className="w-4 h-4 opacity-70" />
                    ) : (
                      <span className="text-[11px] opacity-35">·</span>
                    )}
                  </button>
                );
              })}
            </React.Fragment>
          ))}
        </div>

        <div className="flex items-center justify-between text-xs font-bold text-[var(--kq-muted)] px-1">
          <span className="tabular-nums">Placed ✓: {yesCount} / {rowLabels.length}</span>
          {!disabled && Object.keys(marks).length > 0 && (
            <button
              onClick={() => onChange({})}
              className="hover:text-[#5C11ED] flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> Reset Grid
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Interactive Spatial Rover Path Trace Board                              */
/* -------------------------------------------------------------------------- */
const DIR_ROTATION: Record<RoverDirection, number> = {
  N: 0,
  E: 90,
  S: 180,
  W: 270,
};

export const RoverPathBoard: React.FC<{
  gridSize: number;
  startIndex: number;
  startDir: RoverDirection;
  commands: RoverCommand[];
  targetIndex: number;
  pathIndices: number[];
  blockedIndices: number[];
  selectedTarget: number | null;
  disabled: boolean;
  onChange: (nextTarget: number) => void;
}> = ({
  gridSize,
  startIndex,
  startDir,
  commands,
  targetIndex,
  pathIndices,
  blockedIndices,
  selectedTarget,
  disabled,
  onChange,
}) => {
  const totalCells = gridSize * gridSize;

  return (
    <div className="space-y-4">
      {/* Command Sequence Strip */}
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {commands.map((cmd, idx) => (
          <span
            key={idx}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)] text-xs font-bold text-[var(--kq-text)] flex items-center gap-1"
          >
            <span className="text-[#5C11ED] dark:text-[#CEF818] tabular-nums">{idx + 1}.</span>
            <span>{cmd.label}</span>
          </span>
        ))}
      </div>

      {/* Coordinate Board */}
      <div className="flex flex-col items-center gap-2">
        <div
          className="grid gap-1.5 p-2.5 rounded-2xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)]"
          style={{
            gridTemplateColumns: `repeat(${gridSize}, minmax(48px, 58px))`,
          }}
        >
          {Array.from({ length: totalCells }, (_, idx) => {
            const isStart = idx === startIndex;
            const isBlocked = blockedIndices.includes(idx);
            const isSelected = selectedTarget === idx;
            const isTarget = idx === targetIndex;
            const stepPos = disabled ? pathIndices.indexOf(idx) : -1;
            const onPath = disabled && stepPos > 0 && !isTarget;

            return (
              <button
                key={idx}
                disabled={disabled || isBlocked}
                onClick={() => onChange(idx)}
                aria-label={`Row ${Math.floor(idx / gridSize) + 1} Column ${(idx % gridSize) + 1}`}
                className={`aspect-square rounded-xl border-2 flex items-center justify-center relative transition-all ${
                  disabled && isTarget
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    : disabled && isSelected && !isTarget
                      ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                      : isSelected
                        ? 'border-[#5C11ED] bg-[#5C11ED] text-white shadow-sm'
                        : onPath
                          ? 'border-[#5C11ED]/50 bg-[#5C11ED]/12 text-[#5C11ED] dark:text-[#CEF818]'
                          : isBlocked
                            ? 'border-transparent bg-[var(--kq-border)]/45 cursor-not-allowed'
                            : isStart
                              ? 'border-[#5C11ED]/60 bg-[#1E0B5C] text-[#CEF818]'
                              : 'border-[var(--kq-border)] bg-[var(--kq-surface)] hover:border-[#5C11ED]/60'
                }`}
              >
                {isStart ? (
                  <svg
                    viewBox="0 0 24 24"
                    className="w-6 h-6"
                    style={{ transform: `rotate(${DIR_ROTATION[startDir]}deg)` }}
                  >
                    <path
                      d="M12 3 L19 19 L12 15.5 L5 19 Z"
                      fill="#CEF818"
                      stroke="#FFFFFF"
                      strokeWidth="1.2"
                    />
                  </svg>
                ) : isBlocked ? (
                  <span className="text-xs opacity-50">🪨</span>
                ) : disabled && isTarget ? (
                  <Flag className="w-5 h-5" />
                ) : isSelected ? (
                  <Flag className="w-5 h-5" />
                ) : onPath ? (
                  <span className="text-xs font-bold tabular-nums">{stepPos}</span>
                ) : (
                  <span className="text-[10px] font-semibold text-[var(--kq-muted)] opacity-45 tabular-nums">
                    {Math.floor(idx / gridSize) + 1},{(idx % gridSize) + 1}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <p className="text-[11px] font-semibold text-[var(--kq-muted)] flex items-center gap-1.5">
          <Compass className="w-3.5 h-3.5 text-[#5C11ED] dark:text-[#CEF818]" />
          <span>Yellow arrow shows the rover&apos;s starting tile &amp; facing direction.</span>
        </p>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Interactive Semantic Group Discovery Board (4-of-8 Connections style)   */
/* -------------------------------------------------------------------------- */
export const GroupSortBoard: React.FC<{
  groupTitle: string;
  tiles: string[];
  correctIndices: number[];
  pickCount: number;
  selectedIndices: number[];
  disabled: boolean;
  onChange: (nextIndices: number[]) => void;
}> = ({ groupTitle, tiles, correctIndices, pickCount, selectedIndices, disabled, onChange }) => {
  const toggleTile = (idx: number) => {
    if (disabled) return;
    if (selectedIndices.includes(idx)) {
      onChange(selectedIndices.filter((i) => i !== idx));
    } else if (selectedIndices.length < pickCount) {
      onChange([...selectedIndices, idx]);
    }
  };

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between text-xs font-bold text-[var(--kq-muted)] max-w-lg mx-auto px-1">
        <span className="tabular-nums">
          Selected {selectedIndices.length} / {pickCount} tiles
        </span>
        {!disabled && selectedIndices.length > 0 && (
          <button
            onClick={() => onChange([])}
            className="hover:text-[#5C11ED] flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" /> Clear
          </button>
        )}
      </div>

      {disabled && (
        <div className="max-w-lg mx-auto px-3.5 py-2 rounded-2xl bg-emerald-500/12 border border-emerald-500/35 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center justify-center gap-1.5">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>Hidden Link: {groupTitle}</span>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-w-lg mx-auto">
        {tiles.map((word, idx) => {
          const selected = selectedIndices.includes(idx);
          const isMember = correctIndices.includes(idx);
          const showCorrect = disabled && isMember;
          const showWrong = disabled && selected && !isMember;

          return (
            <button
              key={`${word}_${idx}`}
              disabled={disabled || (!selected && selectedIndices.length >= pickCount)}
              onClick={() => toggleTile(idx)}
              className={`min-h-[54px] px-2.5 py-2 rounded-2xl border-2 text-xs sm:text-sm font-bold text-center transition-all ${
                showCorrect
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : showWrong
                    ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                    : selected
                      ? 'border-[#CEF818] bg-[#5C11ED] text-white shadow-sm -translate-y-0.5'
                      : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-text)] hover:border-[#5C11ED]/60 disabled:opacity-45'
              }`}
            >
              {word}
            </button>
          );
        })}
      </div>
    </div>
  );
};
