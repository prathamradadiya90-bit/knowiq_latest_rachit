import { getLocalDateKey } from '../engine/dailyPuzzle';
import { getAdConfig, KnowIQAdConfig } from './adConfig';

export type RewardedPlacementId =
  | 'session_out_of_hearts'
  | 'session_free_hint'
  | 'session_double_rewards'
  | 'home_free_sparks'
  | 'home_free_heart'
  | 'home_streak_freeze';

export type NativePlacementId = 'home_feed' | 'growth_feed' | 'friends_feed';

export type AdConsentPreference = 'personalized' | 'non_personalized';

export interface AdUsageLedger {
  dateKey: string;
  rewardedCount: number;
  interstitialCount: number;
  lastInterstitialAtMs: number;
  sessionsSinceInterstitial: number;
  appOpenCount: number;
  lastAppOpenAtMs: number;
}

export interface AdRequestContext {
  isChildSafe: boolean;
  adFree?: boolean;
  totalSessionsCompleted?: number;
  nowMs?: number;
}

export interface AdDisplayRequest {
  kind: 'rewarded' | 'interstitial';
  placement: string;
  rewardLabel?: string;
  rewardDetail?: string;
  unitId: string;
  isTestMode: boolean;
}

interface CapacitorAdMobPlugin {
  initialize: (opts: {
    requestTrackingAuthorization?: boolean;
    initializeForTesting?: boolean;
    tagForChildDirectedTreatment?: boolean;
    tagForUnderAgeOfConsent?: boolean;
  }) => Promise<void>;
  prepareRewardVideoAd: (opts: { adId: string; isTesting?: boolean; npa?: boolean }) => Promise<void>;
  showRewardVideoAd: () => Promise<{ type?: string; amount?: number }>;
  prepareInterstitial: (opts: { adId: string; isTesting?: boolean; npa?: boolean }) => Promise<void>;
  showInterstitial: () => Promise<void>;
  showBanner?: (opts: {
    adId: string;
    adSize?: string;
    position?: string;
    margin?: number;
    isTesting?: boolean;
    npa?: boolean;
  }) => Promise<void>;
  hideBanner?: () => Promise<void>;
  prepareAppOpen?: (opts: { adId: string; isTesting?: boolean; npa?: boolean }) => Promise<void>;
  showAppOpen?: () => Promise<void>;
}

interface WindowWithAdBridges extends Window {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    Plugins?: {
      AdMob?: CapacitorAdMobPlugin;
    };
  };
  adBreak?: (opts: {
    type: 'reward' | 'next' | 'browse';
    name: string;
    beforeReward?: (showAdFn: () => void) => void;
    adDismissed?: () => void;
    adViewed?: () => void;
    adBreakDone?: (info: { breakStatus?: string }) => void;
  }) => void;
}

const AD_LEDGER_STORAGE_KEY = 'knowiq_ad_ledger_v1';
const AD_CONSENT_STORAGE_KEY = 'knowiq_ad_consent_v1';
const ADSENSE_CLIENT_RE = /^ca-pub-\d{10,20}$/;

let nativeAdMobInitialized = false;
let adsenseScriptInjected = false;

export function loadAdConsent(): AdConsentPreference {
  try {
    const raw = localStorage.getItem(AD_CONSENT_STORAGE_KEY);
    if (raw === 'non_personalized' || raw === 'personalized') {
      return raw;
    }
  } catch {
    // Ignore storage access issues
  }
  return 'personalized';
}

export function saveAdConsent(pref: AdConsentPreference): void {
  try {
    localStorage.setItem(AD_CONSENT_STORAGE_KEY, pref);
  } catch {
    // Ignore storage quota issues
  }
}

export function createEmptyAdLedger(dateKey = getLocalDateKey(new Date())): AdUsageLedger {
  return {
    dateKey,
    rewardedCount: 0,
    interstitialCount: 0,
    lastInterstitialAtMs: 0,
    sessionsSinceInterstitial: 0,
    appOpenCount: 0,
    lastAppOpenAtMs: 0,
  };
}

export function loadAdLedger(now = new Date()): AdUsageLedger {
  const todayKey = getLocalDateKey(now);
  try {
    const raw = localStorage.getItem(AD_LEDGER_STORAGE_KEY);
    if (!raw) return createEmptyAdLedger(todayKey);
    const parsed = JSON.parse(raw) as Partial<AdUsageLedger>;
    if (!parsed || parsed.dateKey !== todayKey) {
      return createEmptyAdLedger(todayKey);
    }
    return {
      dateKey: todayKey,
      rewardedCount: Math.max(0, Number(parsed.rewardedCount) || 0),
      interstitialCount: Math.max(0, Number(parsed.interstitialCount) || 0),
      lastInterstitialAtMs: Math.max(0, Number(parsed.lastInterstitialAtMs) || 0),
      sessionsSinceInterstitial: Math.max(0, Number(parsed.sessionsSinceInterstitial) || 0),
      appOpenCount: Math.max(0, Number(parsed.appOpenCount) || 0),
      lastAppOpenAtMs: Math.max(0, Number(parsed.lastAppOpenAtMs) || 0),
    };
  } catch {
    return createEmptyAdLedger(todayKey);
  }
}

export function saveAdLedger(ledger: AdUsageLedger): void {
  try {
    localStorage.setItem(AD_LEDGER_STORAGE_KEY, JSON.stringify(ledger));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * COPPA & Google Play Families Policy gate:
 * Learners explicitly under 13 (Safe Explorer Mode) are never shown personalized,
 * interstitial, rewarded, app-open, banner, or native commercial ads.
 */
export function areAdsAllowed(
  ctx: AdRequestContext,
  config: KnowIQAdConfig = getAdConfig()
): boolean {
  if (!config.enabled) return false;
  if (ctx.isChildSafe) return false;
  if (ctx.adFree) return false;
  return true;
}

export function getRemainingRewardedAdsToday(
  ledger: AdUsageLedger,
  config: KnowIQAdConfig = getAdConfig()
): number {
  return Math.max(0, config.rewardedMaxPerDay - ledger.rewardedCount);
}

export function canWatchRewardedAd(
  ctx: AdRequestContext,
  ledger: AdUsageLedger,
  config: KnowIQAdConfig = getAdConfig()
): boolean {
  if (!areAdsAllowed(ctx, config)) return false;
  return getRemainingRewardedAdsToday(ledger, config) > 0;
}

export function canShowPostSessionInterstitial(
  ctx: AdRequestContext,
  ledger: AdUsageLedger,
  config: KnowIQAdConfig = getAdConfig()
): boolean {
  if (!areAdsAllowed(ctx, config)) return false;
  const totalSessions = ctx.totalSessionsCompleted ?? 0;
  if (totalSessions < config.interstitialMinSessions) return false;
  if (ledger.interstitialCount >= config.interstitialMaxPerDay) return false;

  const nextSessionsSince = ledger.sessionsSinceInterstitial + 1;
  if (nextSessionsSince < config.interstitialSessionInterval) return false;

  const nowMs = ctx.nowMs ?? Date.now();
  if (
    ledger.lastInterstitialAtMs > 0 &&
    nowMs - ledger.lastInterstitialAtMs < config.interstitialCooldownMs
  ) {
    return false;
  }
  return true;
}

export function canShowAppOpenAd(
  ctx: AdRequestContext,
  ledger: AdUsageLedger,
  config: KnowIQAdConfig = getAdConfig()
): boolean {
  if (!areAdsAllowed(ctx, config)) return false;
  const totalSessions = ctx.totalSessionsCompleted ?? 0;
  // Never interrupt brand-new learners on Day 1
  if (totalSessions < config.interstitialMinSessions) return false;
  if (ledger.appOpenCount >= config.appOpenMaxPerDay) return false;
  const nowMs = ctx.nowMs ?? Date.now();
  if (ledger.lastAppOpenAtMs > 0 && nowMs - ledger.lastAppOpenAtMs < config.appOpenCooldownMs) {
    return false;
  }
  return true;
}

export function recordCompletedSessionForAds(
  showedInterstitial: boolean,
  nowMs = Date.now()
): AdUsageLedger {
  const ledger = loadAdLedger(new Date(nowMs));
  const next: AdUsageLedger = showedInterstitial
    ? {
        ...ledger,
        interstitialCount: ledger.interstitialCount + 1,
        lastInterstitialAtMs: nowMs,
        sessionsSinceInterstitial: 0,
      }
    : {
        ...ledger,
        sessionsSinceInterstitial: ledger.sessionsSinceInterstitial + 1,
      };
  saveAdLedger(next);
  return next;
}

export function recordRewardedAdWatch(nowMs = Date.now()): AdUsageLedger {
  const ledger = loadAdLedger(new Date(nowMs));
  const next: AdUsageLedger = {
    ...ledger,
    rewardedCount: ledger.rewardedCount + 1,
  };
  saveAdLedger(next);
  return next;
}

export function recordAppOpenAdShown(nowMs = Date.now()): AdUsageLedger {
  const ledger = loadAdLedger(new Date(nowMs));
  const next: AdUsageLedger = {
    ...ledger,
    appOpenCount: ledger.appOpenCount + 1,
    lastAppOpenAtMs: nowMs,
  };
  saveAdLedger(next);
  return next;
}

/**
 * Dynamically injects Google AdSense script once when a valid public client ID
 * (`ca-pub-...`) is configured and the learner is not in Under-13 Safe Explorer Mode.
 */
export function ensureAdSenseScriptLoaded(clientId: string, isChildSafe: boolean): boolean {
  if (isChildSafe || typeof document === 'undefined') return false;
  const clean = clientId.trim();
  if (!ADSENSE_CLIENT_RE.test(clean)) return false;
  if (adsenseScriptInjected) return true;
  if (document.querySelector('script[data-knowiq-adsense="true"]')) {
    adsenseScriptInjected = true;
    return true;
  }
  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.dataset.knowiqAdsense = 'true';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clean)}`;
  document.head.appendChild(script);
  adsenseScriptInjected = true;
  return true;
}

function getCapacitorAdMob(): CapacitorAdMobPlugin | null {
  if (typeof window === 'undefined') return null;
  const w = window as WindowWithAdBridges;
  const isNative = w.Capacitor?.isNativePlatform?.() ?? false;
  if (!isNative) return null;
  return w.Capacitor?.Plugins?.AdMob ?? null;
}

export async function initializeNativeAdMobIfPresent(
  isChildSafe: boolean,
  consent: AdConsentPreference = loadAdConsent()
): Promise<void> {
  const admob = getCapacitorAdMob();
  if (!admob || nativeAdMobInitialized) return;
  const cfg = getAdConfig();
  try {
    await admob.initialize({
      requestTrackingAuthorization: !isChildSafe && consent === 'personalized',
      initializeForTesting: cfg.isTestMode,
      tagForChildDirectedTreatment: isChildSafe,
      tagForUnderAgeOfConsent: isChildSafe,
    });
    nativeAdMobInitialized = true;
  } catch {
    // Non-fatal: web fallback remains available
  }
}

export async function showAdaptiveBannerIfNative(
  isChildSafe: boolean,
  consent: AdConsentPreference = loadAdConsent()
): Promise<void> {
  if (isChildSafe) {
    await hideAdaptiveBannerIfNative();
    return;
  }
  const admob = getCapacitorAdMob();
  if (!admob?.showBanner) return;
  const cfg = getAdConfig();
  if (!cfg.enabled) return;
  try {
    await initializeNativeAdMobIfPresent(isChildSafe, consent);
    await admob.showBanner({
      adId: cfg.admobBannerUnitId,
      adSize: 'ADAPTIVE_BANNER',
      position: 'BOTTOM_CENTER',
      margin: 62,
      isTesting: cfg.isTestMode,
      npa: consent === 'non_personalized',
    });
  } catch {
    // Non-fatal on web or unsupported native build
  }
}

export async function hideAdaptiveBannerIfNative(): Promise<void> {
  const admob = getCapacitorAdMob();
  if (!admob?.hideBanner) return;
  try {
    await admob.hideBanner();
  } catch {
    // Ignore hide errors if banner not mounted
  }
}

export async function runNativeAppOpenAd(
  isChildSafe: boolean,
  consent: AdConsentPreference = loadAdConsent()
): Promise<'shown' | 'skipped'> {
  if (isChildSafe) return 'skipped';
  const admob = getCapacitorAdMob();
  if (!admob?.prepareAppOpen || !admob?.showAppOpen) return 'skipped';
  const cfg = getAdConfig();
  try {
    await initializeNativeAdMobIfPresent(isChildSafe, consent);
    await admob.prepareAppOpen({
      adId: cfg.admobAppOpenUnitId,
      isTesting: cfg.isTestMode,
      npa: consent === 'non_personalized',
    });
    await admob.showAppOpen();
    return 'shown';
  } catch {
    return 'skipped';
  }
}

/**
 * Attempts native Capacitor AdMob Rewarded Video first, then Google H5 Games Ads
 * (`window.adBreak`), and finally returns `'fallback_ui'` so the React overlay
 * handles web preview/testing cleanly.
 */
export async function runNativeOrWebRewardedAd(
  placement: RewardedPlacementId,
  isChildSafe: boolean,
  consent: AdConsentPreference = loadAdConsent()
): Promise<'rewarded' | 'dismissed' | 'fallback_ui'> {
  if (isChildSafe) return 'dismissed';
  const cfg = getAdConfig();

  const admob = getCapacitorAdMob();
  if (admob) {
    try {
      await initializeNativeAdMobIfPresent(isChildSafe, consent);
      await admob.prepareRewardVideoAd({
        adId: cfg.admobRewardedUnitId,
        isTesting: cfg.isTestMode,
        npa: consent === 'non_personalized',
      });
      await admob.showRewardVideoAd();
      return 'rewarded';
    } catch {
      return 'dismissed';
    }
  }

  const w = typeof window !== 'undefined' ? (window as WindowWithAdBridges) : null;
  if (w && typeof w.adBreak === 'function') {
    return new Promise((resolve) => {
      let settled = false;
      const done = (res: 'rewarded' | 'dismissed') => {
        if (settled) return;
        settled = true;
        resolve(res);
      };
      try {
        w.adBreak?.({
          type: 'reward',
          name: placement,
          beforeReward: (showAdFn) => showAdFn(),
          adViewed: () => done('rewarded'),
          adDismissed: () => done('dismissed'),
          adBreakDone: (info) => {
            if (!settled) {
              done(info?.breakStatus === 'viewed' ? 'rewarded' : 'dismissed');
            }
          },
        });
      } catch {
        done('dismissed');
      }
    });
  }

  return 'fallback_ui';
}

/**
 * Attempts native Capacitor AdMob Interstitial first, then Google H5 Games Ads,
 * and falls back to `'fallback_ui'` for web preview/test mode.
 */
export async function runNativeOrWebInterstitialAd(
  placement: string,
  isChildSafe: boolean,
  consent: AdConsentPreference = loadAdConsent()
): Promise<'shown' | 'skipped' | 'fallback_ui'> {
  if (isChildSafe) return 'skipped';
  const cfg = getAdConfig();

  const admob = getCapacitorAdMob();
  if (admob) {
    try {
      await initializeNativeAdMobIfPresent(isChildSafe, consent);
      await admob.prepareInterstitial({
        adId: cfg.admobInterstitialUnitId,
        isTesting: cfg.isTestMode,
        npa: consent === 'non_personalized',
      });
      await admob.showInterstitial();
      return 'shown';
    } catch {
      return 'skipped';
    }
  }

  const w = typeof window !== 'undefined' ? (window as WindowWithAdBridges) : null;
  if (w && typeof w.adBreak === 'function') {
    return new Promise((resolve) => {
      let settled = false;
      const done = (res: 'shown' | 'skipped') => {
        if (settled) return;
        settled = true;
        resolve(res);
      };
      try {
        w.adBreak?.({
          type: 'next',
          name: placement,
          adBreakDone: (info) => {
            done(
              info?.breakStatus === 'viewed' || info?.breakStatus === 'dismissed'
                ? 'shown'
                : 'skipped'
            );
          },
        });
      } catch {
        done('skipped');
      }
    });
  }

  return 'fallback_ui';
}
