/**
 * KnowIQ Play Store & Web Ad Configuration
 *
 * Defaults use Google's official public AdMob test ad unit IDs so testing on
 * Android/iOS/Web never triggers AdMob invalid-traffic suspensions.
 * Replace via VITE_ADMOB_* environment variables before Play Store release.
 */

export const GOOGLE_TEST_ADMOB_IDS = {
  appIdAndroid: 'ca-app-pub-3940256099942544~3347511713',
  appIdIos: 'ca-app-pub-3940256099942544~1458002511',
  rewarded: 'ca-app-pub-3940256099942544/5224354917',
  interstitial: 'ca-app-pub-3940256099942544/1033173712',
  nativeAdvanced: 'ca-app-pub-3940256099942544/2247696110',
  appOpen: 'ca-app-pub-3940256099942544/9257395921',
  adaptiveBanner: 'ca-app-pub-3940256099942544/6300978111',
} as const;

export interface KnowIQAdConfig {
  enabled: boolean;
  isTestMode: boolean;
  admobRewardedUnitId: string;
  admobInterstitialUnitId: string;
  admobNativeUnitId: string;
  admobAppOpenUnitId: string;
  admobBannerUnitId: string;
  adsenseClientId: string;
  adsenseNativeSlotId: string;
  /** Minimum completed sessions before first interstitial (protects Day-1 onboarding). */
  interstitialMinSessions: number;
  /** Show 1 interstitial every N completed sessions. */
  interstitialSessionInterval: number;
  /** Minimum cooldown between interstitials in milliseconds (3 minutes). */
  interstitialCooldownMs: number;
  /** Hard cap on interstitials per local day. */
  interstitialMaxPerDay: number;
  /** Hard cap on opt-in rewarded videos per local day. */
  rewardedMaxPerDay: number;
  /** Minimum cooldown between App Open resume ads (4 hours). */
  appOpenCooldownMs: number;
  /** Hard cap on App Open ads per local day. */
  appOpenMaxPerDay: number;
}

function readEnv(key: string): string {
  try {
    const val = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.[key];
    return typeof val === 'string' ? val.trim() : '';
  } catch {
    return '';
  }
}

export function getAdConfig(): KnowIQAdConfig {
  const rewardedEnv = readEnv('VITE_ADMOB_REWARDED_UNIT_ID');
  const interstitialEnv = readEnv('VITE_ADMOB_INTERSTITIAL_UNIT_ID');
  const nativeEnv = readEnv('VITE_ADMOB_NATIVE_UNIT_ID');
  const appOpenEnv = readEnv('VITE_ADMOB_APP_OPEN_UNIT_ID');
  const bannerEnv = readEnv('VITE_ADMOB_BANNER_UNIT_ID');
  const adsenseClient = readEnv('VITE_ADSENSE_CLIENT_ID');
  const adsenseSlot = readEnv('VITE_ADSENSE_NATIVE_SLOT_ID');
  const disabledFlag = readEnv('VITE_ADS_DISABLED') === 'true';

  const hasProdAdmob = Boolean(
    rewardedEnv || interstitialEnv || nativeEnv || appOpenEnv || bannerEnv
  );
  const explicitTest = readEnv('VITE_ADMOB_TEST_MODE');
  const isTestMode = explicitTest ? explicitTest !== 'false' : !hasProdAdmob;

  return {
    enabled: !disabledFlag,
    isTestMode,
    admobRewardedUnitId: rewardedEnv || GOOGLE_TEST_ADMOB_IDS.rewarded,
    admobInterstitialUnitId: interstitialEnv || GOOGLE_TEST_ADMOB_IDS.interstitial,
    admobNativeUnitId: nativeEnv || GOOGLE_TEST_ADMOB_IDS.nativeAdvanced,
    admobAppOpenUnitId: appOpenEnv || GOOGLE_TEST_ADMOB_IDS.appOpen,
    admobBannerUnitId: bannerEnv || GOOGLE_TEST_ADMOB_IDS.adaptiveBanner,
    adsenseClientId: adsenseClient,
    adsenseNativeSlotId: adsenseSlot,
    interstitialMinSessions: 2,
    interstitialSessionInterval: 2,
    interstitialCooldownMs: 3 * 60 * 1000,
    interstitialMaxPerDay: 6,
    rewardedMaxPerDay: 5,
    appOpenCooldownMs: 4 * 60 * 60 * 1000,
    appOpenMaxPerDay: 2,
  };
}
