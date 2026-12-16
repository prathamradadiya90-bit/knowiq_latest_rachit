# Google Play Console Publishing Guide — KnowIQ

This guide covers everything needed to build a signed Android App Bundle (`.aab`) and publish **KnowIQ** to Google Play Console.

---

## 1. App Identity & Build Config
- **Native Android App (`app/build.gradle.kts`)**:
  - `applicationId`: `com.aistudio.knowiq.mrrizu`
  - `minSdk`: `24` (Android 7.0)
  - `targetSdk`: `36`
  - `versionCode`: `1`
  - `versionName`: `"1.0"`
- **Capacitor Web-Wrapper Config (`capacitor.config.json`)**:
  - `appId`: `com.knowiq.app`
  - `appName`: `KnowIQ`

> **Note:** Before uploading to Google Play Console, make sure `applicationId` in `app/build.gradle.kts` matches the package name you register in Play Console, and increment `versionCode` for every new upload.

---

## 2. Generate Your Upload Keystore (One-Time Setup)

Google Play Console requires your `.aab` to be signed with a permanent **Upload Key**. Never commit the `.jks` file or passwords to Git (`.gitignore` already ignores `*.jks`? Add `*.jks` if needed; keep it backed up safely offline).

Run this on your machine (requires `keytool`, included with macOS/JDK):

```bash
keytool -genkeypair -v \
  -keystore my-upload-key.jks \
  -alias upload \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

### Option A: Build `.aab` via GitHub Actions (Recommended if JDK/Android SDK isn't installed locally)
1. Encode your keystore to Base64:
   ```bash
   base64 -i my-upload-key.jks | pbcopy
   ```
2. In your GitHub repository (**Settings → Secrets and variables → Actions**), add:
   - `UPLOAD_KEYSTORE_BASE64`: the Base64 string from step 1
   - `STORE_PASSWORD`: your keystore password
   - `KEY_PASSWORD`: your key password
3. Trigger the **Build KnowIQ Android AAB (Play Console)** workflow (`.github/workflows/build-android-aab.yml`) from the **Actions** tab (or push changes under `app/`).
4. Download `KnowIQ-release.aab` from the workflow run's **Artifacts** section.

### Option B: Build `.aab` Locally (Requires JDK 17+ & Android SDK)
```bash
export KEYSTORE_PATH="$PWD/my-upload-key.jks"
export STORE_PASSWORD="your-store-password"
export KEY_PASSWORD="your-key-password"
./gradlew bundleRelease
```
Output file: `app/build/outputs/bundle/release/app-release.aab`

---

## 3. Store Listing Copy (Ready to Paste)

- **App Name** (max 30 chars):
  `KnowIQ — Brain & Skill Games`
- **Short Description** (max 80 chars):
  `Daily 1–3 min cognitive practice with adaptive puzzles, streaks, and Quo.`
- **Full Description** (max 4000 chars):
  ```text
  KnowIQ? — Small challenges. Visible progress.

  Build sharper thinking in just 1–3 minutes a day. KnowIQ? is a daily cognitive-skills practice app designed for learners of all ages (3 to 60+), combining adaptive difficulty with a calm, encouraging experience.

  KEY FEATURES:
  • 10 Cognitive Practice Areas: Logic, pattern recognition, memory, arithmetic, spatial reasoning, language, and more.
  • Adaptive Elo Engine: Automatically calibrates challenge difficulty to target ~80% success—challenging enough to grow, never frustrating.
  • Forgiving Streak System: Stay consistent with streak freezes, pause mode, and 48-hour streak repair.
  • Mistakes Notebook: Spaced-repetition review turns past misses into lasting mastery.
  • Meet Quo & Custom Avatars: Practice alongside Quo the brain mascot and personalize your 9-trait Cartoon Avatar.
  • Child-Safe by Design: Neutral age selection, strict under-13 protections (no social features, sharing, or rewarded ads), and a Parent Gate for adult settings.
  • Works Offline & On-Device: Local progress stored securely on your device with optional cloud sync.
  ```
- **Category**: `Education`
- **Tags**: `Brain training`, `Puzzle`, `Education`, `Logic`

---

## 4. Graphic Assets (Generated in `play-store-assets/`)

Ready-to-upload assets generated in `play-store-assets/`:
- **App Icon (512 × 512 PNG)**: `play-store-assets/app-icon-512x512.png`
- **Feature Graphic (1024 × 500 PNG)**: `play-store-assets/feature-graphic-1024x500.png`

- **Privacy Policy**:
  - In-app Privacy & Child Safety Policy dialog available under **Me → Privacy & Child Safety Policy**.
  - Static HTML policy ready to host at `public/privacy.html` — deploy it to a public HTTPS URL and paste that URL under **App content → Privacy policy**.
- **Phone Screenshots** (at least 2, recommended 4–8): 16:9 or 9:16 PNG/JPG, min 320px, max 3840px (e.g., `1080×1920`). Capture from an Android emulator or device showing Onboarding, Home (Brain Path), Active Session, and Growth Radar.
- **Firebase Config (`app/google-services.json`)**: Replace the placeholder `app/google-services.json` with your real Firebase project config for `com.aistudio.knowiq.mrrizu` before enabling cloud sign-in in production.

---

## 5. Play Console App Content & Compliance Checklist

- **Target Audience & Families Policy**:
  - Neutral age screen with no default age and no age-upsell nudging.
  - Under-13 / unknown age disables Friends, sharing, leagues, photo upload (unless parent-approved), and rewarded ads.
  - Adult-gated Parent Area (`Parent Gate`).
- **Permissions**:
  - Only `VIBRATE` is requested. Media selection uses Android's zero-permission Photo Picker (`PickVisualMedia`).
- **Data Safety Form**:
  - **Account Deletion**: Implemented in-app at **Me → Delete Account & All Local Data** (wipes Room + DataStore).
  - **Data Collected**: Optional account/profile info (Firebase Auth/Firestore if enabled) and local learning progress.
- **In-App Purchases / Billing**:
  - Mock paywall toggles, mock rewarded ads, and Developer Lab are automatically disabled in release builds (`!BuildConfig.DEBUG`). Release builds run cleanly as 100% free without mock purchase dialogs. Integrate Google Play Billing Library (`BillingClient`) when ready to launch paid subscriptions.
