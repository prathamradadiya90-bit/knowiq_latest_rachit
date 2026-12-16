# Play Store & App Store Release Checklist

## Google Play Store (Active Android Build)
- **Adaptive Icon**: Configured in `res/drawable/ic_launcher_foreground.xml` (72dp safe zone) & `ic_launcher_background.xml` (`#5C11ED`), plus density PNG fallbacks in `mipmap-*`.
- **Permissions**: Least-privilege (`VIBRATE` only). Media selection uses the zero-permission Android Photo Picker (`PickVisualMedia`).
- **Privacy & Child Safety**:
  - Neutral age selection with no default and no age-upsell nudging.
  - Under-13 / unknown age blocks Friends, sharing, leagues, photo upload (unless parent-approved), and rewarded ads.
  - Parent Gate (`Adult check`) protects Parent Area & child settings.
- **Release Hardening**: `isMinifyEnabled = true` and `isShrinkResources = true` enabled for `release` builds with R8/ProGuard rules in `app/proguard-rules.pro`.
- **In-App Account & Data Deletion & Privacy Policy**: Available in `Me -> Delete Account & All Local Data` (wipes Room + DataStore) and `Me -> Privacy & Child Safety Policy` (plus hostable `public/privacy.html`).
- **Play Billing & Ads**: Mock paywall toggles, mock rewarded ads, and Developer Lab are gated to `BuildConfig.DEBUG` so release builds ship cleanly as 100% free. Integrate Google Play Billing Library (`BillingClient`) before launching paid tiers.

## Apple App Store (Cross-Platform Handoff Notes)
- **Shared Core**: Port pure Kotlin files under `com.example.engine` directly via Kotlin Multiplatform (KMP) or mirror into Swift (`SeededRng`, `EloEngine`, `Generators`, `RevisionScheduler`, `SessionPlanner`, `AuthorityService`).
- **StoreKit 2 & RevenueCat**: Connect `KnowIqPaywallDialog` and `Restore Purchase` to StoreKit 2.
- **App Icon**: Export `knowiq_icon_square.png` at 1024×1024 RGB (no alpha transparency) for Xcode Asset Catalog.
- **Widgets**: Implement native `WidgetKit` (SwiftUI) and `GlanceAppWidget` (Kotlin) matching the small streak and medium week-ring previews in `Me -> Home-Screen Widget Previews`.
- **Account Deletion**: Required by App Store Review Guideline 5.1.1(v) — already implemented in-app.
