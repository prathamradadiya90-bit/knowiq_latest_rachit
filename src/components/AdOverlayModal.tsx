import React, { useEffect, useState } from 'react';
import { CheckCircle2, PlayCircle, ShieldCheck, Sparkles, X } from 'lucide-react';
import { AdDisplayRequest } from '../ads/adManager';

export const AdOverlayModal: React.FC<{
  request: AdDisplayRequest | null;
  onComplete: (earnedReward: boolean) => void;
}> = ({ request, onComplete }) => {
  const durationSec = request?.kind === 'rewarded' ? 5 : 3;
  const [secondsLeft, setSecondsLeft] = useState(durationSec);
  const [confirmEarlyClose, setConfirmEarlyClose] = useState(false);

  useEffect(() => {
    if (!request) return;
    setSecondsLeft(request.kind === 'rewarded' ? 5 : 3);
    setConfirmEarlyClose(false);
  }, [request]);

  useEffect(() => {
    if (!request || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [request, secondsLeft]);

  if (!request) return null;

  const isRewarded = request.kind === 'rewarded';
  const finished = secondsLeft <= 0;
  const progressPct = Math.round(((durationSec - secondsLeft) / durationSec) * 100);

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#0B061C]/95 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isRewarded ? 'Rewarded Advertisement' : 'Interstitial Advertisement'}
    >
      <div className="w-full max-w-md rounded-3xl bg-[#160F35] border border-white/15 text-white shadow-2xl overflow-hidden">
        {/* Top Disclosure + Countdown Bar */}
        <div className="px-4 py-3 bg-white/5 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2 py-0.5 rounded-md bg-amber-400 text-[#1E0B5C] text-[10px] font-extrabold uppercase tracking-wider shrink-0">
              Ad
            </span>
            <span className="text-xs font-semibold text-white/80 truncate">
              {isRewarded ? 'Sponsored · Rewarded Video' : 'Advertisement'}
            </span>
          </div>

          {finished ? (
            <button
              type="button"
              onClick={() => onComplete(isRewarded)}
              className="min-h-[34px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1 transition-colors"
              aria-label="Close advertisement"
            >
              <X className="w-3.5 h-3.5" />
              {isRewarded ? 'Claim & Close' : 'Close'}
            </button>
          ) : isRewarded ? (
            <button
              type="button"
              onClick={() => setConfirmEarlyClose(true)}
              className="min-h-[34px] px-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/75 text-[11px] font-bold tabular-nums transition-colors"
            >
              Reward in {secondsLeft}s · ✕
            </button>
          ) : (
            <span className="text-xs font-bold text-white/70 tabular-nums px-2">
              Skip in {secondsLeft}s
            </span>
          )}
        </div>

        {/* Countdown Progress Bar */}
        <div className="h-1 bg-white/10">
          <div
            className="h-full bg-[#CEF818] transition-all duration-700 ease-linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Ad Creative Container */}
        <div className="p-6 text-center space-y-5">
          {confirmEarlyClose && !finished ? (
            <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-400/35 space-y-3">
              <p className="text-sm font-bold text-white">Close video early?</p>
              <p className="text-xs text-white/80">
                If you exit before the timer ends, you won&apos;t receive{' '}
                <span className="font-bold text-[#CEF818]">{request.rewardLabel}</span>.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmEarlyClose(false)}
                  className="min-h-[40px] rounded-xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white text-xs font-bold"
                >
                  Resume Video
                </button>
                <button
                  type="button"
                  onClick={() => onComplete(false)}
                  className="min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-white/85 text-xs font-bold"
                >
                  Exit Without Reward
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#5C11ED] to-[#8C4BFF] mx-auto flex items-center justify-center shadow-lg">
                {finished && isRewarded ? (
                  <CheckCircle2 className="w-8 h-8 text-[#CEF818]" />
                ) : (
                  <PlayCircle className="w-8 h-8 text-[#CEF818]" />
                )}
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#CEF818]">
                  {request.isTestMode ? 'AdMob Test Creative Preview' : 'Sponsored Partner'}
                </p>
                <h3 className="text-lg font-display font-extrabold text-white">
                  {isRewarded
                    ? finished
                      ? `Reward Ready: ${request.rewardLabel}`
                      : `Unlocking ${request.rewardLabel}`
                    : 'Short Break Between Rounds'}
                </h3>
                <p className="text-xs text-white/75 leading-relaxed max-w-xs mx-auto">
                  {isRewarded
                    ? request.rewardDetail ||
                      'Rewarded ads keep KnowIQ free to play while giving you instant boosts.'
                    : 'Shown only at natural session breaks with frequency limits to protect your focus.'}
                </p>
              </div>

              {finished ? (
                <button
                  type="button"
                  onClick={() => onComplete(isRewarded)}
                  className="w-full min-h-[46px] rounded-2xl bg-[#CEF818] hover:bg-[#b8e20e] text-[#1E0B5C] font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  {isRewarded ? `Claim ${request.rewardLabel}` : 'Continue to KnowIQ'}
                </button>
              ) : (
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white/60">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Family-safe · Google Play AdMob compliant</span>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
