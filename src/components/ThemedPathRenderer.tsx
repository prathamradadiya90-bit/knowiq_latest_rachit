import React from 'react';
import { AppThemeMode, ChapterPathTheme } from '../types/knowiq';

export interface PathCoord {
  x: number;
  y: number;
}

export function computeThemeNodeCoords(
  pathTheme: ChapterPathTheme,
  totalNodes: number,
  rowStepPx: number
): PathCoord[] {
  const zigzagClassic = [-54, 54, -54, 54, -54, 54];
  const waveSequence = [-48, 0, 54, 0, -48, 0];
  const circuitSteps = [-56, -56, 56, 56, -56, 56];
  const helixSteps = [-46, 46, -46, 46, -46, 46];

  return Array.from({ length: totalNodes }, (_, idx) => {
    const isLast = idx === totalNodes - 1;
    const y = 38 + idx * rowStepPx;
    if (isLast) return { x: 150, y };

    let offset = 0;
    switch (pathTheme) {
      case 'ocean':
      case 'solar':
        offset = waveSequence[idx % waveSequence.length];
        break;
      case 'computer':
      case 'cyber':
      case 'architecture':
        offset = circuitSteps[idx % circuitSteps.length];
        break;
      case 'anatomy':
      case 'science':
        offset = helixSteps[idx % helixSteps.length];
        break;
      case 'hospital':
        offset = (idx % 2 === 0 ? -46 : 46);
        break;
      default:
        offset = zigzagClassic[idx % zigzagClassic.length];
    }
    return { x: 150 + offset, y };
  });
}

function buildSegmentPath(
  pathTheme: ChapterPathTheme,
  p1: PathCoord,
  p2: PathCoord
): string {
  const midY = (p1.y + p2.y) / 2;

  switch (pathTheme) {
    case 'computer':
    case 'architecture': {
      // Crisp 45-degree chamfered PCB / metro transit geometry
      const midX = (p1.x + p2.x) / 2;
      return `M ${p1.x} ${p1.y} L ${p1.x} ${p1.y + 30} L ${midX} ${midY} L ${p2.x} ${p2.y - 30} L ${p2.x} ${p2.y}`;
    }
    case 'cyber':
    case 'cosmos': {
      // Crisp encrypted laser / constellation straight star-bridge
      return `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`;
    }
    case 'hospital': {
      // Clean corridor with authentic ECG pulse waveform in center
      const midX = (p1.x + p2.x) / 2;
      return `M ${p1.x} ${p1.y} L ${p1.x} ${midY - 26} L ${midX - 18} ${midY - 12} L ${midX - 7} ${midY - 26} L ${midX + 6} ${midY + 20} L ${midX + 18} ${midY - 8} L ${p2.x} ${midY + 24} L ${p2.x} ${p2.y}`;
    }
    case 'ancient': {
      // Stepped ziggurat / stone terrace path
      return `M ${p1.x} ${p1.y} L ${p1.x} ${midY} L ${p2.x} ${midY} L ${p2.x} ${p2.y}`;
    }
    default: {
      // Smooth curved road / river / trail / orbit
      return `M ${p1.x} ${p1.y} C ${p1.x} ${midY}, ${p2.x} ${midY}, ${p2.x} ${p2.y}`;
    }
  }
}

export const ThemedPathRenderer: React.FC<{
  pathTheme: ChapterPathTheme;
  accentColorHex: string;
  themeMode: AppThemeMode;
  coords: PathCoord[];
  segmentUnlocked: boolean[];
  svgHeight: number;
  landmarkEmojis: [string, string, string];
}> = ({
  pathTheme,
  accentColorHex,
  themeMode,
  coords,
  segmentUnlocked,
  svgHeight,
  landmarkEmojis,
}) => {
  const isDark = themeMode === 'DARK';
  const trackMuted = isDark ? 'rgba(203, 213, 225, 0.28)' : 'rgba(148, 163, 184, 0.48)';

  return (
    <svg
      viewBox={`0 0 300 ${svgHeight + 54}`}
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    >
      {/* Unit Sub-Theme Environmental Landmarks along alternating road margins */}
      {coords.map((pt, idx) => {
        if (idx === coords.length - 1 || idx % 2 !== 0) return null;
        const sideLeft = pt.x > 150;
        const emoji = landmarkEmojis[(idx / 2) % landmarkEmojis.length];
        const lx = sideLeft ? 28 : 272;
        return (
          <g key={`lm-${idx}`} opacity={0.85}>
            <circle
              cx={lx}
              cy={pt.y + 44}
              r={16}
              fill={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.55)'}
              stroke={accentColorHex}
              strokeOpacity={0.28}
              strokeWidth={1.5}
            />
            <text x={lx} y={pt.y + 50} textAnchor="middle" fontSize="16">
              {emoji}
            </text>
          </g>
        );
      })}

      {/* Theme-Specific Road / Path Rendering */}
      {coords.slice(0, -1).map((p1, i) => {
        const p2 = coords[i + 1];
        const d = buildSegmentPath(pathTheme, p1, p2);
        const unlocked = segmentUnlocked[i] ?? false;

        if (pathTheme === 'school') {
          // Asphalt school road with yellow center lane markings + subtle crosswalk bars near start
          return (
            <g key={`seg-${i}`}>
              {i === 0 && (
                <g opacity={0.85}>
                  {[-12, -4, 4, 12].map((dx) => (
                    <rect
                      key={dx}
                      x={p1.x + dx - 2}
                      y={p1.y + 22}
                      width="4"
                      height="11"
                      rx="1"
                      fill="#FFFFFF"
                    />
                  ))}
                </g>
              )}
              <path
                d={d}
                fill="none"
                stroke={isDark ? '#3F465E' : '#374151'}
                strokeWidth="22"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={d}
                fill="none"
                stroke={unlocked ? '#FBBF24' : '#94A3B8'}
                strokeWidth="3"
                strokeDasharray="10 9"
                strokeLinecap="round"
              />
            </g>
          );
        }

        if (pathTheme === 'hospital') {
          // Clinical sterile floor lane + ECG telemetry heartbeat line
          return (
            <g key={`seg-${i}`}>
              <path
                d={d}
                fill="none"
                stroke={isDark ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.85)'}
                strokeWidth="18"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={d}
                fill="none"
                stroke={unlocked ? '#E11D48' : trackMuted}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          );
        }

        if (pathTheme === 'jungle') {
          // Timber plank trail + emerald vine trim
          return (
            <g key={`seg-${i}`}>
              <path
                d={d}
                fill="none"
                stroke={isDark ? '#1B4332' : '#14532D'}
                strokeOpacity={0.35}
                strokeWidth="20"
                strokeLinecap="round"
              />
              <path
                d={d}
                fill="none"
                stroke={unlocked ? '#A16207' : trackMuted}
                strokeWidth="10"
                strokeDasharray="3 10"
                strokeLinecap="butt"
              />
              <path
                d={d}
                fill="none"
                stroke={unlocked ? '#12B886' : trackMuted}
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </g>
          );
        }

        if (pathTheme === 'anatomy') {
          // Biological double-helix twin strands curving in mirror phase
          const midY = (p1.y + p2.y) / 2;
          const mirrorD = `M ${p1.x} ${p1.y} C ${p2.x} ${midY}, ${p1.x} ${midY}, ${p2.x} ${p2.y}`;
          return (
            <g key={`seg-${i}`}>
              <path
                d={d}
                fill="none"
                stroke={unlocked ? '#DB2777' : trackMuted}
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d={mirrorD}
                fill="none"
                stroke={unlocked ? '#F472B6' : trackMuted}
                strokeWidth="3.5"
                strokeDasharray="6 6"
                strokeLinecap="round"
              />
            </g>
          );
        }

        if (pathTheme === 'computer') {
          // PCB Copper Trace with circular solder vias
          return (
            <g key={`seg-${i}`}>
              <path
                d={d}
                fill="none"
                stroke={isDark ? '#1E293B' : '#CBD5E1'}
                strokeWidth="16"
                strokeLinecap="square"
                strokeLinejoin="miter"
              />
              <path
                d={d}
                fill="none"
                stroke={unlocked ? '#4F46E5' : trackMuted}
                strokeWidth="4.5"
                strokeLinejoin="miter"
              />
              <circle
                cx={p1.x}
                cy={p1.y + 30}
                r="4"
                fill={unlocked ? '#CEF818' : '#94A3B8'}
                stroke="#312E81"
                strokeWidth="1.5"
              />
            </g>
          );
        }

        if (pathTheme === 'cyber') {
          // Dual-rail encrypted laser grid
          return (
            <g key={`seg-${i}`}>
              <path
                d={d}
                fill="none"
                stroke={unlocked ? 'rgba(16,185,129,0.22)' : 'rgba(148,163,184,0.18)'}
                strokeWidth="18"
                strokeLinecap="round"
              />
              <path
                d={d}
                fill="none"
                stroke={unlocked ? '#10B981' : trackMuted}
                strokeWidth="3.5"
                strokeDasharray="5 7"
                strokeLinecap="round"
              />
            </g>
          );
        }

        if (pathTheme === 'science') {
          // Glass laboratory conduit + prism beam core
          return (
            <g key={`seg-${i}`}>
              <path
                d={d}
                fill="none"
                stroke={isDark ? 'rgba(8,145,178,0.28)' : 'rgba(255,255,255,0.85)'}
                strokeWidth="18"
                strokeLinecap="round"
              />
              <path
                d={d}
                fill="none"
                stroke={unlocked ? '#0891B2' : trackMuted}
                strokeWidth="5"
                strokeLinecap="round"
              />
            </g>
          );
        }

        if (pathTheme === 'ocean') {
          // Flowing deep-ocean current + sonar bubble stream
          return (
            <g key={`seg-${i}`}>
              <path
                d={d}
                fill="none"
                stroke={unlocked ? 'rgba(2,132,199,0.22)' : 'rgba(148,163,184,0.18)'}
                strokeWidth="20"
                strokeLinecap="round"
              />
              <path
                d={d}
                fill="none"
                stroke={unlocked ? '#0284C7' : trackMuted}
                strokeWidth="4.5"
                strokeDasharray="2 12"
                strokeLinecap="round"
              />
            </g>
          );
        }

        if (pathTheme === 'architecture') {
          // Steel metro/bridge girder with cross-ties
          return (
            <g key={`seg-${i}`}>
              <path
                d={d}
                fill="none"
                stroke={isDark ? '#475569' : '#94A3B8'}
                strokeWidth="15"
                strokeDasharray="2 10"
              />
              <path
                d={d}
                fill="none"
                stroke={unlocked ? '#6366F1' : trackMuted}
                strokeWidth="4"
                strokeLinejoin="miter"
              />
            </g>
          );
        }

        if (pathTheme === 'ancient') {
          // Sunstone block causeway
          return (
            <g key={`seg-${i}`}>
              <path
                d={d}
                fill="none"
                stroke={isDark ? '#57422A' : '#FDE68A'}
                strokeWidth="18"
                strokeLinejoin="round"
              />
              <path
                d={d}
                fill="none"
                stroke={unlocked ? '#D97706' : trackMuted}
                strokeWidth="4"
                strokeDasharray="14 5"
              />
            </g>
          );
        }

        // solar & cosmos: Orbital rings / constellation star-lane
        return (
          <g key={`seg-${i}`}>
            <path
              d={d}
              fill="none"
              stroke={unlocked ? `${accentColorHex}38` : 'rgba(148,163,184,0.2)'}
              strokeWidth="14"
              strokeLinecap="round"
            />
            <path
              d={d}
              fill="none"
              stroke={unlocked ? accentColorHex : trackMuted}
              strokeWidth="4"
              strokeDasharray="8 8"
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </svg>
  );
};
