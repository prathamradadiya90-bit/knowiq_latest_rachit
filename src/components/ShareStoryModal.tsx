import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, ExternalLink, Share2, X } from 'lucide-react';
import { AppLanguage, AvatarRecipe } from '../types/knowiq';
import { getCopyDeck } from '../data/i18n';
import { getMindRank } from '../engine/gamification';
import { copyTextSafely } from '../utils/clipboard';
import { AvatarPortrait } from './AvatarRenderer';

interface SocialPlatform {
  name: string;
  buildUrl: (text: string, appUrl: string) => string;
}

const PLATFORMS: SocialPlatform[] = [
  {
    name: 'WhatsApp',
    buildUrl: (t) => `https://wa.me/?text=${encodeURIComponent(t)}`,
  },
  {
    name: 'X',
    buildUrl: (t) => `https://twitter.com/intent/tweet?text=${encodeURIComponent(t)}`,
  },
  {
    name: 'LinkedIn',
    buildUrl: (t) =>
      `https://www.linkedin.com/feed/?shareActive=true&mini=true&text=${encodeURIComponent(t)}`,
  },
  {
    name: 'Telegram',
    buildUrl: (t, u) =>
      `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}`,
  },
  {
    name: 'Facebook',
    buildUrl: (t, u) =>
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}&quote=${encodeURIComponent(t)}`,
  },
  {
    name: 'Reddit',
    buildUrl: (t, u) =>
      `https://www.reddit.com/submit?url=${encodeURIComponent(u)}&title=${encodeURIComponent(t)}`,
  },
];

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

async function renderScorecardPngBlob(params: {
  nickname: string;
  chapterTitle: string;
  headline: string;
  primaryStat: string;
  calibrationLabel?: string;
  topSkill?: string;
  percentileLabel?: string;
  stat1Val: string;
  stat1Label: string;
  stat2Val: string;
  stat2Label: string;
  stat3Val: string;
  stat3Label: string;
  streakDays: number;
  inviteCode: string;
}): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
  bg.addColorStop(0, '#1B0A4E');
  bg.addColorStop(0.55, '#3A1598');
  bg.addColorStop(1, '#14083B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1350);

  // Luminous ambient radial glow
  const glow1 = ctx.createRadialGradient(880, 220, 20, 880, 220, 420);
  glow1.addColorStop(0, 'rgba(206, 248, 24, 0.22)');
  glow1.addColorStop(1, 'rgba(206, 248, 24, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, 1080, 1350);

  const glow2 = ctx.createRadialGradient(200, 1120, 20, 200, 1120, 460);
  glow2.addColorStop(0, 'rgba(180, 85, 252, 0.26)');
  glow2.addColorStop(1, 'rgba(180, 85, 252, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, 1080, 1350);

  // Outer card panel
  drawRoundedRect(ctx, 72, 92, 936, 1166, 48);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(180, 85, 252, 0.45)';
  ctx.stroke();

  // Brand header
  ctx.fillStyle = '#CEF818';
  ctx.font = '800 54px "Bricolage Grotesque", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('KnowIQ', 132, 200);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('COGNITIVE SCORECARD', 948, 194);
  ctx.textAlign = 'left';

  // Electric lime accent rule
  drawRoundedRect(ctx, 132, 232, 120, 8, 4);
  ctx.fillStyle = '#CEF818';
  ctx.fill();

  // User identity
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 56px "Bricolage Grotesque", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(params.nickname.slice(0, 22), 132, 340);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.font = '600 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`${params.headline} · ${params.chapterTitle}`.slice(0, 44), 132, 392);

  // Primary Skill Index hero box
  drawRoundedRect(ctx, 132, 448, 816, 260, 34);
  ctx.fillStyle = 'rgba(20, 8, 59, 0.55)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(206, 248, 24, 0.45)';
  ctx.stroke();

  ctx.fillStyle = '#CEF818';
  ctx.font = '800 92px "Bricolage Grotesque", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(params.primaryStat, 180, 586);

  if (params.calibrationLabel) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.font = '600 30px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(params.calibrationLabel.slice(0, 46), 180, 650);
  }

  // Strongest skill strip
  if (params.topSkill) {
    drawRoundedRect(ctx, 132, 744, 816, 94, 26);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 30px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`Strongest Skill: ${params.topSkill}`, 172, 802);

    if (params.percentileLabel) {
      ctx.fillStyle = '#CEF818';
      ctx.textAlign = 'right';
      ctx.fillText(params.percentileLabel, 908, 802);
      ctx.textAlign = 'left';
    }
  }

  // 3-column metrics row
  const statY = params.topSkill ? 876 : 780;
  const colW = 256;
  const gap = 24;
  const stats = [
    { val: params.stat1Val, label: params.stat1Label },
    { val: params.stat2Val, label: params.stat2Label },
    { val: params.stat3Val, label: params.stat3Label },
  ];

  stats.forEach((st, i) => {
    const x = 132 + i * (colW + gap);
    drawRoundedRect(ctx, x, statY, colW, 180, 28);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 44px "Bricolage Grotesque", "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(st.val, x + colW / 2, statY + 88);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(st.label, x + colW / 2, statY + 136);
  });
  ctx.textAlign = 'left';

  // Footer
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(132, 1126);
  ctx.lineTo(948, 1126);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    params.inviteCode
      ? `${params.streakDays}d Streak · Invite Code: ${params.inviteCode}`
      : `${params.streakDays}d Streak · Safe Explorer Keepsake`,
    132,
    1178
  );

  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Personal cognitive tracking · Not a clinical IQ test', 132, 1218);

  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
}

export const ShareStoryModal: React.FC<{
  nickname: string;
  avatarRecipe: AvatarRecipe;
  xp: number;
  streakDays: number;
  chapterTitle: string;
  inviteCode: string;
  accuracyPct?: number;
  bestCombo?: number;
  starsEarned?: number;
  sessionTimeLabel?: string;
  headline?: string;
  iqIndex?: number;
  knowledgeLevel?: number;
  tasksCompleted?: number;
  leagueName?: string;
  calibrationLabel?: string;
  topSkill?: string;
  percentileLabel?: string;
  language?: AppLanguage;
  isChildSafe?: boolean;
  onClose: () => void;
}> = ({
  nickname,
  avatarRecipe,
  xp,
  streakDays,
  chapterTitle,
  inviteCode,
  accuracyPct,
  bestCombo,
  starsEarned,
  sessionTimeLabel,
  headline,
  iqIndex,
  knowledgeLevel,
  tasksCompleted,
  leagueName,
  calibrationLabel,
  topSkill,
  percentileLabel,
  language = 'en',
  isChildSafe = false,
  onClose,
}) => {
  const copy = getCopyDeck(language);
  const mindRank = getMindRank(xp);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const appUrl = typeof window !== 'undefined' ? window.location.origin : 'https://knowiq.app';

  const statsBits = [
    iqIndex !== undefined
      ? `Skill Index ${iqIndex}${calibrationLabel ? ` (${calibrationLabel})` : ''}`
      : null,
    knowledgeLevel !== undefined ? `${copy.knowledgeLabel} ${knowledgeLevel}` : null,
    tasksCompleted !== undefined ? `${tasksCompleted} ${copy.tasksLabel}` : null,
    topSkill ? `${copy.strongestLabel}: ${topSkill}${percentileLabel ? ` (${percentileLabel})` : ''}` : null,
    leagueName ?? null,
    `${xp} ${copy.xpLabel}`,
    `${streakDays}d ${copy.streakLabel}`,
    accuracyPct !== undefined ? `${accuracyPct}% ${copy.accuracyLabel}` : null,
    starsEarned !== undefined ? `${starsEarned}/3 ★` : null,
    sessionTimeLabel ? `${sessionTimeLabel}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const shareText = `KnowIQ — ${nickname} (${chapterTitle}): ${statsBits}! ${copy.inviteCodeLabel}: ${inviteCode}`;

  const showNotice = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 2600);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const copySummary = (platformName?: string) => {
    void copyTextSafely(shareText);
    showNotice(platformName ? `${copy.copiedLabel} (${platformName})` : copy.copiedLabel);
  };

  const stat1Val =
    accuracyPct !== undefined
      ? `${accuracyPct}%`
      : knowledgeLevel !== undefined
        ? `${knowledgeLevel}`
        : `${streakDays}d`;
  const stat1Label =
    accuracyPct !== undefined
      ? copy.accuracyLabel
      : knowledgeLevel !== undefined
        ? copy.knowledgeLabel
        : copy.streakLabel;
  const stat2Val =
    bestCombo !== undefined
      ? `${bestCombo}x`
      : tasksCompleted !== undefined
        ? `${tasksCompleted}`
        : `${xp} ${copy.xpLabel}`;
  const stat2Label =
    bestCombo !== undefined
      ? 'Combo'
      : tasksCompleted !== undefined
        ? copy.tasksLabel
        : copy.xpLabel;
  const stat3Val = sessionTimeLabel ?? `${xp} ${copy.xpLabel}`;
  const stat3Label = sessionTimeLabel ? 'Time' : copy.xpLabel;

  const generatePng = async () => {
    return renderScorecardPngBlob({
      nickname,
      chapterTitle,
      headline: `${mindRank.title} · ${headline ?? leagueName ?? 'Cognitive Scorecard'}`,
      primaryStat: iqIndex !== undefined ? `Skill Index ${iqIndex}` : `${xp} XP`,
      calibrationLabel,
      topSkill,
      percentileLabel,
      stat1Val,
      stat1Label,
      stat2Val,
      stat2Label,
      stat3Val,
      stat3Label,
      streakDays,
      inviteCode: isChildSafe ? '' : inviteCode,
    });
  };

  const handleDownloadPng = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const blob = await generatePng();
      if (!blob) {
        showNotice('Could not generate image');
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const safeName = nickname.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'explorer';
      link.href = url;
      link.download = `knowiq-scorecard-${safeName}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showNotice('PNG scorecard saved!');
    } finally {
      setExporting(false);
    }
  };

  const handleNativeShare = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const blob = await generatePng();
      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };
      if (blob && typeof nav.share === 'function') {
        const file = new File([blob], 'knowiq-scorecard.png', { type: 'image/png' });
        if (typeof nav.canShare === 'function' && nav.canShare({ files: [file] })) {
          await nav.share({ files: [file], title: 'KnowIQ Scorecard', text: shareText });
          showNotice('Shared scorecard!');
          return;
        }
        await nav.share({ title: 'KnowIQ Scorecard', text: shareText, url: appUrl });
        showNotice('Shared scorecard!');
        return;
      }
      // Graceful fallback on desktop browsers without Web Share API
      await handleDownloadPng();
      void copyTextSafely(shareText);
      showNotice('PNG saved & text copied!');
    } catch {
      // User cancelled native share sheet — stay silent
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={copy.myScorecard}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-4 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-[var(--kq-text)]">{copy.myScorecard}</h2>
          <button
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[var(--kq-muted)] hover:bg-[var(--kq-surface-tint)]"
            aria-label={copy.closeLabel}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Rich Adaptive Scorecard Preview */}
        <div className="rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-[#2B126E] via-[#3B1896] to-[#1E0B5C] text-white space-y-3 border border-[#B455FC]/40">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <AvatarPortrait recipe={avatarRecipe} size={44} roundedSquare xp={xp} showLevelBadge />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#CEF818] truncate">
                  {mindRank.title} · {headline ?? leagueName ?? 'Cognitive Scorecard'}
                </p>
                <p className="text-xs text-white/80 truncate">
                  {nickname} · {chapterTitle}
                </p>
              </div>
            </div>
            <span className="text-[10px] font-bold text-white/80 shrink-0 uppercase tracking-wider">
              KnowIQ
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2 flex-wrap">
            <div>
              <p className="text-xl sm:text-2xl font-display font-bold tabular-nums">
                {iqIndex !== undefined ? `Skill Index ${iqIndex}` : `${xp} XP`}
              </p>
              {calibrationLabel && (
                <p className="text-[11px] font-semibold text-[#CEF818]/90">{calibrationLabel}</p>
              )}
            </div>
            {starsEarned !== undefined ? (
              <span className="text-sm font-bold text-[#FFB020] tabular-nums">
                {'★'.repeat(starsEarned)}
                {'☆'.repeat(3 - starsEarned)} {starsEarned}/3
              </span>
            ) : knowledgeLevel !== undefined ? (
              <span className="text-xs font-bold text-[#CEF818] tabular-nums">
                Knowledge {knowledgeLevel}
              </span>
            ) : null}
          </div>

          {topSkill && (
            <div className="px-3 py-1.5 rounded-xl bg-white/10 flex items-center justify-between text-xs font-bold">
              <span className="text-white/85">Strongest: {topSkill}</span>
              {percentileLabel && <span className="text-[#CEF818]">{percentileLabel}</span>}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 pt-1 text-center">
            <div className="p-2 rounded-xl bg-white/10">
              <p className="text-xs font-bold tabular-nums">{stat1Val}</p>
              <p className="text-[10px] text-white/75">{stat1Label}</p>
            </div>
            <div className="p-2 rounded-xl bg-white/10">
              <p className="text-xs font-bold tabular-nums">{stat2Val}</p>
              <p className="text-[10px] text-white/75">{stat2Label}</p>
            </div>
            <div className="p-2 rounded-xl bg-white/10">
              <p className="text-xs font-bold tabular-nums">{stat3Val}</p>
              <p className="text-[10px] text-white/75">{stat3Label}</p>
            </div>
          </div>

          <div className="pt-2 border-t border-white/15 flex items-center justify-between text-[10px] text-white/75">
            <span>{streakDays}d {copy.streakLabel} · Personal Skill Tracking</span>
            <span>{isChildSafe ? 'Safe Explorer' : inviteCode}</span>
          </div>
        </div>

        {/* Primary Export Actions: PNG Download (+ Native Share for 13+) */}
        {isChildSafe ? (
          <div className="space-y-2.5">
            <button
              disabled={exporting}
              onClick={handleDownloadPng}
              className="w-full min-h-[44px] px-4 rounded-2xl bg-[#5C11ED] hover:bg-[#3A0AA8] disabled:opacity-50 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors"
            >
              <Download className="w-4 h-4" /> Save Offline PNG Keepsake
            </button>
            <p className="text-[11px] text-[var(--kq-muted)] text-center leading-relaxed">
              Safe Explorer Mode hides external social links and invite codes for learners under 13.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                disabled={exporting}
                onClick={handleDownloadPng}
                className="min-h-[44px] px-3 rounded-2xl bg-[#5C11ED] hover:bg-[#3A0AA8] disabled:opacity-50 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-4 h-4" /> Save PNG Card
              </button>
              <button
                disabled={exporting}
                onClick={handleNativeShare}
                className="min-h-[44px] px-3 rounded-2xl bg-[#CEF818] hover:bg-[#b8e20e] disabled:opacity-50 text-[#1E0B5C] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors"
              >
                <Share2 className="w-4 h-4" /> Share Image
              </button>
            </div>

            {statusNotice && (
              <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 text-center">
                {statusNotice}
              </p>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <p className="text-xs font-bold text-[var(--kq-muted)]">Share link &amp; text</p>
              <button
                onClick={() => copySummary()}
                className="px-3 py-1.5 rounded-lg bg-[var(--kq-surface-tint)] text-xs font-bold text-[var(--kq-text)] flex items-center gap-1"
              >
                {statusNotice ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copy.copyLabel}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {PLATFORMS.map((p) => (
                <a
                  key={p.name}
                  href={p.buildUrl(shareText, appUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => copySummary(p.name)}
                  className="min-h-[40px] px-3 py-2 rounded-xl bg-[var(--kq-bg)] border border-[var(--kq-border)] hover:border-[#5C11ED] text-xs font-bold text-[var(--kq-text)] flex items-center justify-between transition-colors"
                >
                  <span className="truncate">{p.name}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[var(--kq-muted)] shrink-0" />
                </a>
              ))}
            </div>
          </>
        )}

        {isChildSafe && statusNotice && (
          <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 text-center">
            {statusNotice}
          </p>
        )}

        <button
          onClick={onClose}
          className="w-full min-h-[42px] rounded-xl text-xs sm:text-sm font-bold text-[#5C11ED] dark:text-[#CEF818] hover:bg-[var(--kq-surface-tint)]"
        >
          {copy.closeLabel}
        </button>
      </div>
    </div>
  );
};
