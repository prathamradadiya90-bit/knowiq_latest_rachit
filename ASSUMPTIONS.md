# KnowIQ? — Product & Engineering Assumptions

1. **Native Android First + Pure Kotlin Engine**: Built directly as a native Android Jetpack Compose + Kotlin project for Google Play release, while keeping all cognitive engine math, Elo adaptation, spaced-repetition scheduling, and seed generators in pure Kotlin (`com.example.engine`) with zero Android UI dependencies so the exact logic can be mirrored in Swift/KMP for Apple App Store release.
2. **Honesty & Clinical Boundaries**: KnowIQ? never computes, stores, or displays an IQ number. Starter Checks output a **KnowIQ Starter Profile (beta)** with 1–5 skill levels (`Strong`, `Developing`, `Needs practice`) and the mandatory non-clinical disclaimer.
3. **Child Safety (Under-13 & Unknown Age)**: Unknown age defaults to child-safe mode (`EXPLORER` rules). Under-13 profiles have zero ads, no Friends tab, no sharing, no leagues, no photo uploads by default, and no live AI calls.
4. **Local-First Persistence**: Guest play works offline out-of-the-box using Room (`KnowIqDatabase`) and DataStore Preferences (`LocalDataService`). `AuthorityService` is isolated with `// MOVE SERVER-SIDE` markers for future Supabase / backend authority verification.
5. **Languages**: English and Hindi are active (`StringsI18n`, plus adapted Hindi cognitive items and `Baloo 2` font bundled locally); Gujarati typography/i18n hook is prepared.
6. **Monetization & Ads**: Both Plus subscription and 18+ rewarded-ad unlock are local mocks with no fake countdowns, no confirm-shaming, and visible "Continue free" / "Not now" controls.
