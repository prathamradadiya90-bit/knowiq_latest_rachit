export type FeedbackSoundKind =
  | 'correct'
  | 'wrong'
  | 'celebrate'
  | 'unlock'
  | 'fever'
  | 'chest'
  | 'bossHit';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  gainPeak: number,
  type: OscillatorType = 'triangle'
) {
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function triggerHaptic(pattern: number | number[] = 14) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore unsupported vibration environments
    }
  }
}

export function playFeedbackSound(
  kind: FeedbackSoundKind,
  enabled: boolean,
  comboCount = 1
) {
  if (kind === 'correct') {
    triggerHaptic(12);
  } else if (kind === 'fever' || kind === 'bossHit') {
    triggerHaptic([14, 22, 18]);
  } else if (kind === 'wrong') {
    triggerHaptic([24, 30, 24]);
  } else if (kind === 'celebrate' || kind === 'chest') {
    triggerHaptic([18, 36, 28]);
  }

  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (kind === 'correct') {
      const semitoneBoost = Math.min(7, Math.max(0, comboCount - 1));
      const root = 523.25 * Math.pow(2, semitoneBoost / 12);
      playTone(ctx, root, 0, 0.14, 0.08, 'triangle');
      playTone(ctx, root * 1.25, 0.07, 0.18, 0.08, 'triangle');
    } else if (kind === 'fever') {
      playTone(ctx, 587.33, 0, 0.11, 0.08, 'triangle');
      playTone(ctx, 739.99, 0.06, 0.12, 0.08, 'triangle');
      playTone(ctx, 880.0, 0.12, 0.22, 0.09, 'triangle');
    } else if (kind === 'bossHit') {
      playTone(ctx, 196.0, 0, 0.1, 0.09, 'sawtooth');
      playTone(ctx, 392.0, 0.05, 0.16, 0.08, 'triangle');
      playTone(ctx, 783.99, 0.11, 0.2, 0.07, 'triangle');
    } else if (kind === 'chest') {
      playTone(ctx, 440.0, 0, 0.1, 0.07, 'triangle');
      playTone(ctx, 554.37, 0.08, 0.11, 0.08, 'triangle');
      playTone(ctx, 659.25, 0.16, 0.13, 0.08, 'triangle');
      playTone(ctx, 880.0, 0.24, 0.22, 0.09, 'triangle');
      playTone(ctx, 1174.66, 0.34, 0.36, 0.09, 'triangle');
    } else if (kind === 'wrong') {
      playTone(ctx, 220, 0, 0.16, 0.06, 'sine');
      playTone(ctx, 185, 0.1, 0.22, 0.06, 'sine');
    } else if (kind === 'unlock') {
      playTone(ctx, 587.33, 0, 0.12, 0.07, 'triangle');
      playTone(ctx, 880, 0.08, 0.22, 0.08, 'triangle');
    } else if (kind === 'celebrate') {
      playTone(ctx, 523.25, 0, 0.14, 0.08, 'triangle');
      playTone(ctx, 659.25, 0.09, 0.14, 0.08, 'triangle');
      playTone(ctx, 783.99, 0.18, 0.16, 0.08, 'triangle');
      playTone(ctx, 1046.5, 0.27, 0.34, 0.09, 'triangle');
    }
  } catch {
    // Ignore audio context restrictions
  }
}
