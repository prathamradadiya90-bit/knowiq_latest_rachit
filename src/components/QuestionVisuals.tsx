import React, { useEffect, useState } from 'react';
import { Check, Eye, RotateCcw, RotateCw, X } from 'lucide-react';
import { MatrixCell, QuestionItem } from '../types/knowiq';
import {
  BalanceScaleBoard,
  GroupSortBoard,
  LogicDeductionBoard,
  RoverPathBoard,
} from './InteractiveMechanics';

const CELL_COLORS = ['#5C11ED', '#12B886', '#FF9F1C'];
const PAIR_BADGE_COLORS = [
  'bg-[#5C11ED] text-white',
  'bg-emerald-600 text-white',
  'bg-amber-500 text-[#1E0B5C]',
  'bg-sky-600 text-white',
];

export const MatrixCellSvg: React.FC<{ cell: MatrixCell; size?: number }> = ({ cell, size = 56 }) => {
  const color = CELL_COLORS[cell.colorIndex % CELL_COLORS.length];
  const patternId = `stripe_${cell.colorIndex}_${cell.shape}_${cell.count}`;

  const renderShape = (cx: number, cy: number, r: number, key: number) => {
    const fillAttr =
      cell.fill === 'solid' ? color : cell.fill === 'striped' ? `url(#${patternId})` : 'none';
    const strokeAttr = color;

    if (cell.shape === 'circle') {
      return <circle key={key} cx={cx} cy={cy} r={r} fill={fillAttr} stroke={strokeAttr} strokeWidth="2.5" />;
    }
    if (cell.shape === 'square') {
      return (
        <rect
          key={key}
          x={cx - r}
          y={cy - r}
          width={r * 2}
          height={r * 2}
          rx={2}
          fill={fillAttr}
          stroke={strokeAttr}
          strokeWidth="2.5"
        />
      );
    }
    if (cell.shape === 'triangle') {
      const pts = `${cx},${cy - r} ${cx + r},${cy + r} ${cx - r},${cy + r}`;
      return <polygon key={key} points={pts} fill={fillAttr} stroke={strokeAttr} strokeWidth="2.5" />;
    }
    const pts = `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
    return <polygon key={key} points={pts} fill={fillAttr} stroke={strokeAttr} strokeWidth="2.5" />;
  };

  const positions =
    cell.count === 1
      ? [[32, 32]]
      : cell.count === 2
        ? [
            [21, 32],
            [43, 32],
          ]
        : [
            [32, 19],
            [20, 43],
            [44, 43],
          ];
  const radius = cell.count === 1 ? 15 : cell.count === 2 ? 10 : 8.5;

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="mx-auto">
      <defs>
        <pattern id={patternId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke={color} strokeWidth="3" />
        </pattern>
      </defs>
      <g transform={`rotate(${cell.rotationDeg} 32 32)`}>
        {positions.map(([cx, cy], idx) => renderShape(cx, cy, radius, idx))}
      </g>
    </svg>
  );
};

export const PolyominoSvg: React.FC<{
  cells: [number, number][];
  size?: number;
  highlightColor?: string;
}> = ({ cells, size = 64, highlightColor = '#5C11ED' }) => {
  const maxX = Math.max(2, ...cells.map((c) => c[0]));
  const maxY = Math.max(2, ...cells.map((c) => c[1]));
  const dim = Math.max(maxX, maxY) + 1;
  const pad = 6;
  const cellSize = (64 - pad * 2) / dim;

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="mx-auto">
      {cells.map(([x, y], idx) => (
        <rect
          key={idx}
          x={pad + x * cellSize + 1.5}
          y={pad + y * cellSize + 1.5}
          width={cellSize - 3}
          height={cellSize - 3}
          rx={3}
          fill={highlightColor}
          stroke="#1E0B5C"
          strokeWidth="1.5"
        />
      ))}
    </svg>
  );
};

export interface QuestionAnswerState {
  selectedMcqIndex: number | null;
  selectedGridIndices: number[];
  selectedOrderList: string[];
  selectedPairs: Record<number, number>;
  selectedBalanceChips: number[];
  logicGridMarks: Record<string, 'yes' | 'no'>;
  selectedPathTarget: number | null;
  selectedGroupIndices: number[];
}

export const QuestionInteractiveArea: React.FC<{
  question: QuestionItem;
  answerState: QuestionAnswerState;
  onChange: (next: QuestionAnswerState) => void;
  disabled: boolean;
  memoryFlashVisible: boolean;
  memoryFlashProgress?: number;
  memoryPeeksRemaining?: number;
  onReplayMemoryFlash: () => void;
}> = ({
  question,
  answerState,
  onChange,
  disabled,
  memoryFlashVisible,
  memoryFlashProgress = 100,
  memoryPeeksRemaining,
  onReplayMemoryFlash,
}) => {
  const [activeLeftPair, setActiveLeftPair] = useState<number | null>(null);
  const [previewRotated, setPreviewRotated] = useState(false);
  const payload = question.visualPayload;

  useEffect(() => {
    setActiveLeftPair(null);
    setPreviewRotated(false);
  }, [question.id]);

  // Auto-animate rotation proof when feedback is revealed
  useEffect(() => {
    if (disabled && question.type === 'ROTATION_CHOICE') {
      const t = window.setTimeout(() => setPreviewRotated(true), 120);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [disabled, question.type]);

  if (question.type === 'BALANCE_SCALE' && payload?.kind === 'BalanceScale') {
    return (
      <BalanceScaleBoard
        leftExpression={payload.leftExpression}
        leftTargetWeight={payload.leftTargetWeight}
        rightBaseWeight={payload.rightBaseWeight}
        weightChips={payload.weightChips}
        maxChips={payload.maxChips}
        selectedChipIndices={answerState.selectedBalanceChips}
        disabled={disabled}
        onChange={(nextChips) => onChange({ ...answerState, selectedBalanceChips: nextChips })}
      />
    );
  }

  if (question.type === 'LOGIC_DEDUCTION' && payload?.kind === 'LogicDeduction') {
    return (
      <LogicDeductionBoard
        rowLabels={payload.rowLabels}
        colLabels={payload.colLabels}
        clues={payload.clues}
        solutionRowToCol={payload.solutionRowToCol}
        marks={answerState.logicGridMarks}
        disabled={disabled}
        onChange={(nextMarks) => onChange({ ...answerState, logicGridMarks: nextMarks })}
      />
    );
  }

  if (question.type === 'PATH_TRACE' && payload?.kind === 'PathTrace') {
    return (
      <RoverPathBoard
        gridSize={payload.gridSize}
        startIndex={payload.startIndex}
        startDir={payload.startDir}
        commands={payload.commands}
        targetIndex={payload.targetIndex}
        pathIndices={payload.pathIndices}
        blockedIndices={payload.blockedIndices}
        selectedTarget={answerState.selectedPathTarget}
        disabled={disabled}
        onChange={(nextTarget) => onChange({ ...answerState, selectedPathTarget: nextTarget })}
      />
    );
  }

  if (question.type === 'GROUP_SORT' && payload?.kind === 'GroupSort') {
    return (
      <GroupSortBoard
        groupTitle={payload.groupTitle}
        tiles={payload.tiles}
        correctIndices={payload.correctIndices}
        pickCount={payload.pickCount}
        selectedIndices={answerState.selectedGroupIndices}
        disabled={disabled}
        onChange={(nextIndices) => onChange({ ...answerState, selectedGroupIndices: nextIndices })}
      />
    );
  }

  if (question.type === 'PATTERN_MATRIX' && payload?.kind === 'MatrixGrid' && question.optionVisualCells) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2 max-w-[244px] mx-auto p-2.5 rounded-2xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)]">
          {payload.cells.map((cell, idx) => (
            <div
              key={idx}
              className="aspect-square rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] flex items-center justify-center"
            >
              {cell ? (
                <MatrixCellSvg cell={cell} size={48} />
              ) : disabled && question.optionVisualCells?.[question.correctIndex] ? (
                <MatrixCellSvg cell={question.optionVisualCells[question.correctIndex]} size={48} />
              ) : (
                <span className="text-lg font-display font-bold text-[#5C11ED] dark:text-[#CEF818]">?</span>
              )}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {question.optionVisualCells.map((cell, idx) => {
            const selected = answerState.selectedMcqIndex === idx;
            const isCorrect = disabled && idx === question.correctIndex;
            const isWrongSelected = disabled && selected && idx !== question.correctIndex;
            return (
              <button
                key={idx}
                disabled={disabled}
                onClick={() => onChange({ ...answerState, selectedMcqIndex: idx })}
                className={`min-h-[82px] p-2.5 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-1 relative ${
                  isCorrect
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : isWrongSelected
                      ? 'border-amber-500 bg-amber-500/10'
                      : selected
                        ? 'border-[#5C11ED] bg-[#5C11ED]/10 shadow-sm'
                        : 'border-[var(--kq-border)] bg-[var(--kq-surface)] hover:border-[#5C11ED]/60'
                }`}
              >
                <span className="absolute top-1.5 left-2 text-[10px] font-bold text-[var(--kq-muted)]">
                  {String.fromCharCode(65 + idx)}
                </span>
                <MatrixCellSvg cell={cell} size={50} />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (question.type === 'ROTATION_CHOICE' && payload?.kind === 'PolyominoRotation') {
    return (
      <div className="space-y-4">
        <div className="flex flex-col items-center gap-2 p-3.5 rounded-2xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)] max-w-[236px] mx-auto">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[var(--kq-muted)]">
              Original → Turn {payload.rotatedDegree}° CW
            </span>
            {disabled && (
              <button
                onClick={() => setPreviewRotated((v) => !v)}
                className="px-2 py-0.5 rounded-lg bg-[#5C11ED]/12 text-[#5C11ED] dark:text-[#CEF818] text-[10px] font-bold flex items-center gap-1"
              >
                <RotateCw className="w-3 h-3" /> {previewRotated ? '0°' : `${payload.rotatedDegree}°`}
              </button>
            )}
          </div>
          <div className="p-2 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)]">
            <div
              style={{
                transform: disabled && previewRotated ? `rotate(${payload.rotatedDegree}deg)` : 'rotate(0deg)',
                transition: 'transform 550ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <PolyominoSvg cells={payload.targetShape} size={72} highlightColor="#5C11ED" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {payload.optionShapes.map((shape, idx) => {
            const selected = answerState.selectedMcqIndex === idx;
            const isCorrect = disabled && idx === question.correctIndex;
            const isWrongSelected = disabled && selected && idx !== question.correctIndex;
            return (
              <button
                key={idx}
                disabled={disabled}
                onClick={() => onChange({ ...answerState, selectedMcqIndex: idx })}
                className={`min-h-[88px] p-2.5 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-1 ${
                  isCorrect
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : isWrongSelected
                      ? 'border-amber-500 bg-amber-500/10'
                      : selected
                        ? 'border-[#5C11ED] bg-[#5C11ED]/10'
                        : 'border-[var(--kq-border)] bg-[var(--kq-surface)] hover:border-[#5C11ED]/60'
                }`}
              >
                <PolyominoSvg cells={shape} size={58} highlightColor="#B455FC" />
                <span className="text-[11px] font-bold text-[var(--kq-muted)]">{question.options[idx]}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (question.type === 'MEMORY_GRID' && payload?.kind === 'MemoryGrid') {
    const totalCells = payload.gridSize * payload.gridSize;
    const canPeek = memoryPeeksRemaining === undefined || memoryPeeksRemaining > 0;
    return (
      <div className="space-y-3.5 flex flex-col items-center">
        <div className="w-full max-w-[260px] space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[var(--kq-muted)] tabular-nums">
              {memoryFlashVisible
                ? 'Memorize the glowing tiles...'
                : `Selected ${answerState.selectedGridIndices.length} / ${payload.highlightedCells.length}`}
            </span>
            {!memoryFlashVisible && !disabled && (
              <button
                disabled={!canPeek}
                onClick={onReplayMemoryFlash}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--kq-surface-tint)] text-[#5C11ED] dark:text-[#B79CFF] disabled:opacity-45 flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" />
                {memoryPeeksRemaining !== undefined
                  ? canPeek
                    ? `Peek (${memoryPeeksRemaining})`
                    : 'No peeks left'
                  : 'Peek again'}
              </button>
            )}
          </div>
          {memoryFlashVisible && (
            <div className="h-1.5 w-full rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
              <div
                className="h-full bg-[#5C11ED] dark:bg-[#CEF818] rounded-full transition-[width] duration-75"
                style={{ width: `${Math.max(0, Math.min(100, memoryFlashProgress))}%` }}
              />
            </div>
          )}
        </div>
        <div
          className="grid gap-2 p-2.5 rounded-2xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)]"
          style={{ gridTemplateColumns: `repeat(${payload.gridSize}, minmax(54px, 64px))` }}
        >
          {Array.from({ length: totalCells }, (_, idx) => {
            const isHighlighted = payload.highlightedCells.includes(idx);
            const isSelected = answerState.selectedGridIndices.includes(idx);
            const showLit = memoryFlashVisible ? isHighlighted : isSelected;
            const isCorrectHit = disabled && isHighlighted && isSelected;
            const isWrongTap = disabled && !isHighlighted && isSelected;
            const isMissed = disabled && isHighlighted && !isSelected;

            return (
              <button
                key={idx}
                disabled={disabled || memoryFlashVisible}
                onClick={() => {
                  const exists = answerState.selectedGridIndices.includes(idx);
                  const next = exists
                    ? answerState.selectedGridIndices.filter((x) => x !== idx)
                    : [...answerState.selectedGridIndices, idx];
                  onChange({ ...answerState, selectedGridIndices: next });
                }}
                className={`aspect-square rounded-xl border-2 flex items-center justify-center transition-all ${
                  isCorrectHit
                    ? 'bg-emerald-500 border-emerald-300 text-white'
                    : isWrongTap
                      ? 'bg-rose-500/20 border-rose-500 text-rose-500'
                      : isMissed
                        ? 'bg-amber-400/35 border-amber-500 text-amber-700 dark:text-amber-300'
                        : showLit
                          ? 'bg-[#5C11ED] border-[#CEF818] shadow-md scale-[0.98]'
                          : 'bg-[var(--kq-surface)] border-[var(--kq-border)] hover:border-[#5C11ED]/50'
                }`}
                aria-label={`Grid cell ${idx + 1}`}
              >
                {isCorrectHit && <Check className="w-5 h-5" />}
                {isWrongTap && <X className="w-5 h-5" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (question.type === 'ORDER_SEQUENCE' && payload?.kind === 'Sequence') {
    const remaining = payload.itemsToOrder.filter((item) => !answerState.selectedOrderList.includes(item));
    return (
      <div className="space-y-3.5">
        <div className="min-h-[54px] p-2.5 rounded-2xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)] flex flex-wrap items-center justify-center gap-2">
          {answerState.selectedOrderList.length === 0 ? (
            <span className="text-xs sm:text-sm text-[var(--kq-muted)]">
              Tap items below in order (or type digits on keyboard)...
            </span>
          ) : (
            answerState.selectedOrderList.map((val, idx) => (
              <button
                key={`${val}_${idx}`}
                disabled={disabled}
                onClick={() => {
                  const next = answerState.selectedOrderList.filter((_, i) => i !== idx);
                  onChange({ ...answerState, selectedOrderList: next });
                }}
                title="Tap to remove"
                className="px-3 py-1.5 rounded-xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white font-bold text-sm sm:text-base tabular-nums flex items-center gap-1 disabled:hover:bg-[#5C11ED]"
              >
                <span>{val}</span>
                {!disabled && <X className="w-3 h-3 opacity-75" />}
              </button>
            ))
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          {remaining.map((val) => (
            <button
              key={val}
              disabled={disabled}
              onClick={() =>
                onChange({ ...answerState, selectedOrderList: [...answerState.selectedOrderList, val] })
              }
              className="min-h-[46px] min-w-[52px] px-3.5 py-2 rounded-xl bg-[var(--kq-surface)] border-2 border-[var(--kq-border)] hover:border-[#5C11ED] text-base font-bold text-[var(--kq-text)] tabular-nums"
            >
              {val}
            </button>
          ))}
          {!disabled && answerState.selectedOrderList.length > 0 && (
            <button
              onClick={() => onChange({ ...answerState, selectedOrderList: [] })}
              className="min-h-[46px] px-3 py-2 rounded-xl border border-[var(--kq-border)] text-xs font-bold text-[var(--kq-muted)] flex items-center gap-1 hover:bg-[var(--kq-surface-tint)]"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Clear
            </button>
          )}
        </div>
      </div>
    );
  }

  if (question.type === 'SYMBOL_SEARCH' && payload?.kind === 'SymbolSearch') {
    return (
      <div className="space-y-3 flex flex-col items-center">
        <p className="text-xs font-bold text-[var(--kq-muted)] tabular-nums">
          Selected {answerState.selectedGridIndices.length} of {payload.targetIndices.length} matching{' '}
          <span className="text-sm text-[#5C11ED] dark:text-[#CEF818]">{payload.targetSymbol}</span>
        </p>
        <div className="grid grid-cols-4 gap-2 max-w-[288px] w-full">
          {payload.gridSymbols.map((sym, idx) => {
            const selected = answerState.selectedGridIndices.includes(idx);
            const isTarget = payload.targetIndices.includes(idx);
            const isHit = disabled && isTarget && selected;
            const isMissed = disabled && isTarget && !selected;
            const isDecoyTap = disabled && !isTarget && selected;
            return (
              <button
                key={idx}
                disabled={disabled}
                onClick={() => {
                  const exists = answerState.selectedGridIndices.includes(idx);
                  const next = exists
                    ? answerState.selectedGridIndices.filter((x) => x !== idx)
                    : [...answerState.selectedGridIndices, idx];
                  onChange({ ...answerState, selectedGridIndices: next });
                }}
                className={`min-h-[52px] rounded-xl border-2 text-xl flex items-center justify-center transition-all ${
                  isHit
                    ? 'border-emerald-500 bg-emerald-500/18 text-emerald-700 dark:text-emerald-300'
                    : isMissed
                      ? 'border-amber-500 bg-amber-400/20 text-amber-700 dark:text-amber-300'
                      : isDecoyTap
                        ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                        : selected
                          ? 'border-[#5C11ED] bg-[#5C11ED]/15 text-[#5C11ED] dark:text-[#CEF818]'
                          : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-text)] hover:border-[#5C11ED]/50'
                }`}
              >
                {sym}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (question.type === 'PAIRS_MATCH' && payload?.kind === 'Pairs') {
    const linkedLeftByRight: Record<number, number> = {};
    for (const [lKey, rVal] of Object.entries(answerState.selectedPairs)) {
      linkedLeftByRight[rVal] = Number(lKey);
    }

    return (
      <div className="space-y-3">
        <p className="text-xs font-semibold text-[var(--kq-muted)] text-center">
          Tap a word on the left, then its matching partner on the right (tap a matched left item to unlink).
        </p>
        <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
          <div className="space-y-2">
            {payload.leftItems.map((word, lIdx) => {
              const matchedRightIdx = answerState.selectedPairs[lIdx];
              const isActive = activeLeftPair === lIdx;
              const badgeColor = PAIR_BADGE_COLORS[lIdx % PAIR_BADGE_COLORS.length];
              return (
                <button
                  key={word}
                  disabled={disabled}
                  onClick={() => {
                    if (matchedRightIdx !== undefined && activeLeftPair !== lIdx) {
                      const nextPairs = { ...answerState.selectedPairs };
                      delete nextPairs[lIdx];
                      onChange({ ...answerState, selectedPairs: nextPairs });
                      setActiveLeftPair(lIdx);
                    } else {
                      setActiveLeftPair(lIdx);
                    }
                  }}
                  className={`w-full min-h-[46px] px-3 py-2 rounded-xl border-2 text-xs sm:text-sm font-bold text-left flex items-center justify-between gap-1.5 transition-all ${
                    isActive
                      ? 'border-[#5C11ED] bg-[#5C11ED] text-white'
                      : matchedRightIdx !== undefined
                        ? 'border-emerald-500/70 bg-emerald-500/10 text-[var(--kq-text)]'
                        : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-text)]'
                  }`}
                >
                  <span className="truncate">{word}</span>
                  {matchedRightIdx !== undefined && (
                    <span className={`w-5 h-5 rounded-md text-[11px] font-bold flex items-center justify-center shrink-0 ${badgeColor}`}>
                      {lIdx + 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="space-y-2">
            {payload.rightItems.map((word, rIdx) => {
              const linkedLeft = linkedLeftByRight[rIdx];
              const isLinked = linkedLeft !== undefined;
              const badgeColor = isLinked
                ? PAIR_BADGE_COLORS[linkedLeft % PAIR_BADGE_COLORS.length]
                : '';
              return (
                <button
                  key={word}
                  disabled={disabled || activeLeftPair === null}
                  onClick={() => {
                    if (activeLeftPair === null) return;
                    const nextPairs = { ...answerState.selectedPairs };
                    // Ensure 1-to-1 bijection by clearing any previous left item pointing to rIdx
                    for (const [k, v] of Object.entries(nextPairs)) {
                      if (v === rIdx) delete nextPairs[Number(k)];
                    }
                    nextPairs[activeLeftPair] = rIdx;
                    onChange({ ...answerState, selectedPairs: nextPairs });
                    setActiveLeftPair(null);
                  }}
                  className={`w-full min-h-[46px] px-3 py-2 rounded-xl border-2 text-xs sm:text-sm font-bold flex items-center justify-between gap-1.5 transition-all ${
                    isLinked
                      ? 'border-[#5C11ED]/60 bg-[#5C11ED]/10 text-[var(--kq-text)]'
                      : activeLeftPair !== null
                        ? 'border-[#5C11ED] bg-[var(--kq-surface)] text-[var(--kq-text)] hover:bg-[#5C11ED]/10'
                        : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-muted)]'
                  }`}
                >
                  <span className="truncate">{word}</span>
                  {isLinked && (
                    <span className={`w-5 h-5 rounded-md text-[11px] font-bold flex items-center justify-center shrink-0 ${badgeColor}`}>
                      {linkedLeft + 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {question.options.map((opt, idx) => {
        const selected = answerState.selectedMcqIndex === idx;
        const isCorrect = disabled && idx === question.correctIndex;
        const isWrongSelected = disabled && selected && idx !== question.correctIndex;
        const isFifth = question.options.length === 5 && idx === 4;
        return (
          <button
            key={idx}
            disabled={disabled}
            onClick={() => onChange({ ...answerState, selectedMcqIndex: idx })}
            className={`min-h-[48px] px-3 py-2.5 rounded-2xl border-2 text-left font-semibold text-sm sm:text-[0.95rem] transition-all flex items-center gap-2.5 ${
              isFifth ? 'sm:col-span-2' : ''
            } ${
              isCorrect
                ? 'border-emerald-500 bg-emerald-500/10 text-[var(--kq-text)]'
                : isWrongSelected
                  ? 'border-amber-500 bg-amber-500/10 text-[var(--kq-text)]'
                  : selected
                    ? 'border-[#5C11ED] bg-[#5C11ED]/10 text-[var(--kq-text)] shadow-sm'
                    : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-text)] hover:border-[#5C11ED]/60'
            }`}
          >
            <span
              className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-bold shrink-0 ${
                selected ? 'bg-[#5C11ED] text-white' : 'bg-[var(--kq-surface-tint)] text-[var(--kq-muted)]'
              }`}
            >
              {String.fromCharCode(65 + idx)}
            </span>
            <span className="leading-snug">{opt}</span>
          </button>
        );
      })}
    </div>
  );
};
