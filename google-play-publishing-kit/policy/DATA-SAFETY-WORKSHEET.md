# Play Console Data Safety Worksheet — Pawfies (`com.pawfies.game`)

*Verified against merged Android manifest (`aapt2 dump badging`), `src/ads/android-config.js`, and `src/core/SaveManager.js`.*

## App Collection & Sharing Assessment
- **Account Creation / Authentication:** **No** (no accounts, logins, or passwords exist).
- **Direct Studio Backend / Analytics Server:** **No** (progress stored locally via `SaveManager`; no studio server uploads).
- **Third-Party SDKs Present in APK/AAB:**
  - `@capacitor-community/admob@8.4.2` (Google Mobile Ads SDK + UMP).
  - Manifest permissions merged: `INTERNET`, `ACCESS_NETWORK_STATE`, `com.google.android.gms.permission.AD_ID`, `ACCESS_ADSERVICES_AD_ID`, `ACCESS_ADSERVICES_ATTRIBUTION`, `ACCESS_ADSERVICES_TOPICS`, `WAKE_LOCK`, `FOREGROUND_SERVICE`.

## Recommended Data Safety Responses (With Live AdMob Enabled)
> If shipping **without** live ads (removing AdMob plugin) -> declare **Does your app collect or share any of the required user data types? No**.  
> With AdMob SDK integrated:
- **Device or other IDs (Advertising ID / `AD_ID`):** Collected/Shared by Google Mobile Ads SDK for Advertising or marketing, Analytics, Fraud prevention (subject to UMP consent and child-directed settings).
- **App interactions & Diagnostics (Crash logs / performance diagnostics / ad impressions):** Processed by Google Mobile Ads SDK for Functionality, Analytics, and Advertising.
- **Ephemeral vs Encrypted in Transit:** Google Mobile Ads communicates over HTTPS/TLS (`allowMixedContent: false`).
- **Account Deletion Mechanism:** N/A (no user accounts created).

*Important: Re-verify Play Console's latest Google Mobile Ads Data Safety guide whenever switching from `mode: 'test'` to live ad units.*
