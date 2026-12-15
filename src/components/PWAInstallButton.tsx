import React, { useEffect, useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'card' }> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showIOSGuide]);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center gap-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>KnowIQ is installed as an app on this device (offline puzzles ready).</span>
        </div>
      );
    }
    return null;
  }

  if (!isInstallable && !isIOS && variant === 'compact') {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void promptInstall();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'compact' ? (
        <button
          onClick={handleClick}
          className="w-full min-h-[40px] px-3 rounded-xl bg-[#5C11ED]/12 hover:bg-[#5C11ED]/20 text-[#5C11ED] dark:text-[#CEF818] border border-[#5C11ED]/25 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{isIOS ? 'Add KnowIQ to Home Screen' : 'Install KnowIQ App'}</span>
        </button>
      ) : (
        <div className="p-3.5 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <Smartphone className="w-4 h-4 text-[#5C11ED] dark:text-[#CEF818] mt-0.5 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--kq-text)]">Install KnowIQ (Offline App)</p>
              <p className="text-[11px] text-[var(--kq-muted)]">
                Play Daily Puzzles and 12 Worlds offline with instant launch from your home screen.
              </p>
            </div>
          </div>
          {isInstallable || isIOS ? (
            <button
              onClick={handleClick}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white text-xs font-bold flex items-center justify-center gap-1.5 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isIOS ? 'iOS Setup' : 'Install'}</span>
            </button>
          ) : (
            <span className="text-[11px] font-semibold text-[var(--kq-muted)] shrink-0">
              Use browser menu → Install app
            </span>
          )}
        </div>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Install KnowIQ on iOS"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowIOSGuide(false);
          }}
        >
          <div className="w-full max-w-sm rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-display font-bold text-[var(--kq-text)]">
                Install KnowIQ on iOS
              </h3>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-[var(--kq-muted)] hover:bg-[var(--kq-surface-tint)]"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-2.5 text-xs text-[var(--kq-text)] leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="font-bold text-[#5C11ED] dark:text-[#CEF818]">1.</span>
                <span>
                  Tap the <strong>Share</strong> icon{' '}
                  <Share className="inline w-3.5 h-3.5 text-[#5C11ED] dark:text-[#CEF818]" /> in
                  Safari&apos;s toolbar.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-[#5C11ED] dark:text-[#CEF818]">2.</span>
                <span>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-[#5C11ED] dark:text-[#CEF818]">3.</span>
                <span>
                  Tap <strong>Add</strong> to launch KnowIQ full-screen anytime, even offline.
                </span>
              </li>
            </ol>

            <button
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[42px] rounded-2xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white text-xs font-bold"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="bg-amber-500/15 border-b border-amber-500/30 text-amber-800 dark:text-amber-200 px-3 py-1.5 text-xs font-semibold flex items-center justify-center gap-2"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline mode — local puzzles &amp; progress work normally; cloud sync pauses until reconnected.</span>
    </div>
  );
};
