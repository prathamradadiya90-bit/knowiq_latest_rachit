import React, { useEffect, useState } from 'react';
import { Check, Lightbulb, Sparkles, Star } from 'lucide-react';

export type QuoExpression =
  | 'WELCOME'
  | 'THINKING'
  | 'CORRECT'
  | 'CELEBRATE'
  | 'ENCOURAGE'
  | 'HINT'
  | 'REST'
  | 'PROUD';

const EXPRESSION_IMAGE: Record<QuoExpression, string> = {
  WELCOME: '/assets/knowiq/img_quo_welcome.jpg',
  THINKING: '/assets/knowiq/knowiq_logo.png',
  PROUD: '/assets/knowiq/knowiq_logo.png',
  CORRECT: '/assets/knowiq/img_quo_celebrate.jpg',
  CELEBRATE: '/assets/knowiq/img_quo_celebrate.jpg',
  ENCOURAGE: '/assets/knowiq/img_quo_encourage.jpg',
  HINT: '/assets/knowiq/img_quo_encourage.jpg',
  REST: '/assets/knowiq/img_quo_rest.png',
};

export const QuoMascot: React.FC<{
  expression?: QuoExpression;
  size?: number;
  animate?: boolean;
  className?: string;
}> = ({ expression = 'WELCOME', size = 80, animate = true, className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const badge = (() => {
    if (expression === 'CORRECT') return <Check className="w-3.5 h-3.5 text-[#1E0B5C]" strokeWidth={3} />;
    if (expression === 'CELEBRATE' || expression === 'PROUD')
      return <Star className="w-3.5 h-3.5 text-[#1E0B5C] fill-[#1E0B5C]" />;
    if (expression === 'HINT' || expression === 'ENCOURAGE')
      return <Lightbulb className="w-3.5 h-3.5 text-[#1E0B5C]" />;
    if (expression === 'WELCOME') return <Sparkles className="w-3.5 h-3.5 text-[#1E0B5C]" />;
    return null;
  })();

  const radius = Math.round(size * 0.28);

  return (
    <div
      className={`relative shrink-0 select-none ${animate ? 'animate-kq-float' : ''} ${className}`}
      style={{ width: size, height: size }}
      aria-label={`Quo ${expression.toLowerCase()}`}
    >
      <div
        className="w-full h-full overflow-hidden bg-[#1E0B5C] border-2 border-[#B455FC]/70 shadow-md"
        style={{ borderRadius: radius }}
      >
        {!imgFailed ? (
          <img
            src={EXPRESSION_IMAGE[expression]}
            alt={`Quo mascot (${expression.toLowerCase()})`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#5C11ED] to-[#1E0B5C] text-2xl font-display font-bold text-[#CEF818]">
            Q
          </div>
        )}
      </div>
      {badge && size >= 52 && (
        <div
          className="absolute -top-1 -right-1 rounded-full bg-[#CEF818] border-2 border-[#1E0B5C] flex items-center justify-center shadow-sm"
          style={{
            width: Math.max(22, Math.min(30, size * 0.32)),
            height: Math.max(22, Math.min(30, size * 0.32)),
          }}
        >
          {badge}
        </div>
      )}
    </div>
  );
};

export const QuoSpeechBubble: React.FC<{
  message: string;
  expression?: QuoExpression;
  quoSize?: number;
  className?: string;
}> = ({ message, expression = 'WELCOME', quoSize = 68, className = '' }) => {
  return (
    <div className={`flex items-center gap-3.5 ${className}`}>
      <QuoMascot expression={expression} size={quoSize} />
      <div className="flex-1 rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] px-4 py-3 shadow-sm">
        <p className="text-sm sm:text-base font-bold text-[var(--kq-text)] leading-snug">{message}</p>
      </div>
    </div>
  );
};

export const InfinitePathQuoRunner: React.FC<{
  caption?: string;
  reduceMotion?: boolean;
}> = ({ caption = 'Path Runner', reduceMotion = false }) => {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    let frame = 0;
    let start: number | null = null;
    const step = (ts: number) => {
      if (start === null) start = ts;
      const elapsed = (ts - start) % 3200;
      setPhase((elapsed / 3200) * Math.PI * 2);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [reduceMotion]);

  const w = 280;
  const h = 140;
  const cx = w / 2;
  const cy = h / 2;
  const a = w * 0.35;

  const pointAt = (t: number) => {
    const sinT = Math.sin(t);
    const cosT = Math.cos(t);
    const denom = 1 + sinT * sinT;
    return {
      x: cx + (a * cosT) / denom,
      y: cy + ((a * sinT * cosT) / denom) * 1.15,
    };
  };

  const pathPoints = Array.from({ length: 72 }, (_, i) => {
    const p = pointAt((i / 72) * Math.PI * 2);
    return `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }).join(' ') + ' Z';

  const runner = pointAt(phase);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: w, height: h }}>
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full overflow-visible">
          <path d={pathPoints} fill="none" stroke="#5C11ED" strokeOpacity={0.45} strokeWidth={12} strokeLinecap="round" />
          <path d={pathPoints} fill="none" stroke="#CEF818" strokeOpacity={0.9} strokeWidth={4.5} strokeLinecap="round" />
          {[1, 2, 3, 4].map((t) => {
            const p = pointAt(phase - t * 0.25);
            return (
              <circle
                key={t}
                cx={p.x}
                cy={p.y}
                r={Math.max(2, 7 - t * 1.3)}
                fill="#CEF818"
                fillOpacity={Math.max(0.15, 0.85 - t * 0.18)}
              />
            );
          })}
        </svg>
        <div
          className="absolute rounded-2xl overflow-hidden bg-[#1E0B5C] border-2 border-[#CEF818] shadow-lg"
          style={{
            width: 56,
            height: 56,
            left: runner.x - 28,
            top: runner.y - 28,
          }}
        >
          <img
            src="/assets/knowiq/knowiq_logo.png"
            alt="KnowIQ Quo Runner"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
      {caption && <span className="text-sm font-bold text-[#CEF818] tracking-wide">{caption}</span>}
    </div>
  );
};
