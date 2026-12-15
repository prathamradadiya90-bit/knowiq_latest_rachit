import React, { useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { AreaProgress, COGNITIVE_AREAS, CognitiveAreaId } from '../types/knowiq';

interface RadarAxis {
  id: string;
  label: string;
  areas: CognitiveAreaId[];
}

const RADAR_AXES: RadarAxis[] = [
  { id: 'logic', label: 'Logic', areas: ['fluid', 'logic'] },
  { id: 'spatial', label: 'Spatial', areas: ['visual_spatial'] },
  { id: 'memory', label: 'Memory', areas: ['working_memory', 'short_term', 'long_term'] },
  { id: 'numbers', label: 'Numbers', areas: ['quantitative'] },
  { id: 'speed', label: 'Speed', areas: ['processing_speed'] },
  {
    id: 'verbal',
    label: 'Verbal & EQ',
    areas: ['verbal', 'crystallized', 'creativity', 'family_relations', 'social_iq'],
  },
];

function ratingToNorm(rating: number): number {
  return Math.max(0.18, Math.min(1, (rating - 700) / 500));
}

function ratingToDisplayScore(rating: number): number {
  return Math.max(60, Math.round(100 + (rating - 840) * 0.25));
}

export const CognitiveRadarChart: React.FC<{
  areaProgress: Record<CognitiveAreaId, AreaProgress>;
  onDrillArea?: (area: CognitiveAreaId, title: string) => void;
}> = ({ areaProgress, onDrillArea }) => {
  const [selectedIdx, setSelectedIdx] = useState<number>(0);

  const axisData = useMemo(() => {
    return RADAR_AXES.map((axis) => {
      const currentAvg =
        axis.areas.reduce((sum, id) => sum + (areaProgress[id]?.rating ?? 840), 0) /
        axis.areas.length;
      const baselineAvg =
        axis.areas.reduce(
          (sum, id) => sum + (areaProgress[id]?.historyRatings?.[0] ?? 840),
          0
        ) / axis.areas.length;
      const weakestAreaId = [...axis.areas].sort(
        (a, b) => (areaProgress[a]?.rating ?? 840) - (areaProgress[b]?.rating ?? 840)
      )[0];
      const weakestMeta = COGNITIVE_AREAS.find((a) => a.id === weakestAreaId) ?? COGNITIVE_AREAS[0];
      const totalAttempts = axis.areas.reduce(
        (sum, id) => sum + (areaProgress[id]?.totalAttempts ?? 0),
        0
      );

      return {
        ...axis,
        currentScore: ratingToDisplayScore(currentAvg),
        baselineScore: ratingToDisplayScore(baselineAvg),
        delta: ratingToDisplayScore(currentAvg) - ratingToDisplayScore(baselineAvg),
        currentNorm: ratingToNorm(currentAvg),
        baselineNorm: ratingToNorm(baselineAvg),
        weakestAreaId,
        weakestTitle: weakestMeta.title,
        weakestShort: weakestMeta.shortTitle,
        totalAttempts,
      };
    });
  }, [areaProgress]);

  const cx = 140;
  const cy = 128;
  const maxR = 82;

  const pointFor = (idx: number, norm: number): [number, number] => {
    const angle = -Math.PI / 2 + (idx * Math.PI * 2) / RADAR_AXES.length;
    return [cx + Math.cos(angle) * maxR * norm, cy + Math.sin(angle) * maxR * norm];
  };

  const currentPoly = axisData
    .map((d, i) => pointFor(i, d.currentNorm).map((n) => n.toFixed(1)).join(','))
    .join(' ');
  const baselinePoly = axisData
    .map((d, i) => pointFor(i, d.baselineNorm).map((n) => n.toFixed(1)).join(','))
    .join(' ');

  const activeAxis = axisData[selectedIdx] ?? axisData[0];

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
      <div className="md:col-span-6 flex justify-center">
        <svg
          viewBox="0 0 280 256"
          className="w-full max-w-[270px] h-auto select-none"
          role="img"
          aria-label="6-axis cognitive profile radar chart"
        >
          {/* Concentric mastery hexagons */}
          {[0.35, 0.65, 1].map((ring) => {
            const pts = RADAR_AXES.map((_, i) =>
              pointFor(i, ring).map((n) => n.toFixed(1)).join(',')
            ).join(' ');
            return (
              <polygon
                key={ring}
                points={pts}
                fill="none"
                stroke="var(--kq-border)"
                strokeWidth="1"
              />
            );
          })}

          {/* Spokes */}
          {RADAR_AXES.map((_, i) => {
            const [x, y] = pointFor(i, 1);
            return (
              <line
                key={i}
                x1={cx}
                y1={cy}
                x2={x}
                y2={y}
                stroke="var(--kq-border)"
                strokeWidth="1"
              />
            );
          })}

          {/* Baseline dashed polygon */}
          <polygon
            points={baselinePoly}
            fill="none"
            stroke="var(--kq-muted)"
            strokeOpacity="0.45"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />

          {/* Current mastery polygon */}
          <polygon
            points={currentPoly}
            fill="#5C11ED"
            fillOpacity="0.2"
            stroke="#5C11ED"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Interactive vertices & axis labels */}
          {axisData.map((d, i) => {
            const [vx, vy] = pointFor(i, d.currentNorm);
            const [lx, ly] = pointFor(i, 1.24);
            const isSelected = i === selectedIdx;
            return (
              <g
                key={d.id}
                onClick={() => setSelectedIdx(i)}
                className="cursor-pointer"
              >
                <circle
                  cx={vx}
                  cy={vy}
                  r={isSelected ? 6.5 : 4.5}
                  fill={isSelected ? '#CEF818' : '#5C11ED'}
                  stroke="#1E0B5C"
                  strokeWidth="2"
                />
                <text
                  x={lx}
                  y={ly + 3}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={isSelected ? '800' : '700'}
                  fill={isSelected ? '#5C11ED' : 'var(--kq-muted)'}
                  className={isSelected ? 'dark:fill-[#CEF818]' : ''}
                >
                  {d.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Axis Readout & Direct Drill Action */}
      <div className="md:col-span-6 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {axisData.map((d, i) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setSelectedIdx(i)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                selectedIdx === i
                  ? 'bg-[#5C11ED] text-white'
                  : 'bg-[var(--kq-bg)] border border-[var(--kq-border)] text-[var(--kq-muted)] hover:text-[var(--kq-text)]'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        <div className="p-3.5 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[var(--kq-muted)]">Selected Axis</p>
              <h3 className="text-base font-display font-bold text-[var(--kq-text)]">
                {activeAxis.label}
              </h3>
            </div>
            <div className="text-right tabular-nums">
              <p className="text-xl font-display font-bold text-[#5C11ED] dark:text-[#CEF818] leading-none">
                {activeAxis.currentScore}
              </p>
              <p className="text-[11px] font-bold text-[var(--kq-muted)] mt-0.5">
                {activeAxis.delta > 0
                  ? `+${activeAxis.delta} vs baseline`
                  : activeAxis.delta < 0
                    ? `${activeAxis.delta} vs baseline`
                    : `${activeAxis.totalAttempts} puzzles solved`}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--kq-muted)] pt-1 border-t border-[var(--kq-border)]">
            <span>Solid: Current Rating</span>
            <span>Dashed: Starting Baseline</span>
          </div>

          {onDrillArea && (
            <button
              type="button"
              onClick={() => onDrillArea(activeAxis.weakestAreaId, activeAxis.weakestTitle)}
              className="w-full min-h-[40px] px-3.5 rounded-xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white font-bold text-xs flex items-center justify-between transition-colors"
            >
              <span>Boost {activeAxis.weakestShort}</span>
              <Play className="w-3.5 h-3.5 fill-current" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
