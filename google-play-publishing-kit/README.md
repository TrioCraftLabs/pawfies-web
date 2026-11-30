# Pawfies — Google Play Publishing Kit (`com.pawfies.game`)

Prepared release & store package for **Pawfies** (`v1.2.0`, `versionCode 10200`).

## Contents
- `release/BUILD-INFO.md` — Verified Android build specs, SDK versions, 16 KB page-alignment proof, and keystore signing blocker status.
- `release/CHECKSUMS.sha256` — SHA-256 checksums for the verified debug APK (`PawfiesWeb-v1.2.0-debug.apk`), unsigned release AAB (`app-release.aab`), and store art assets.
- `store-listing/STORE-LISTING.md` — Ready-to-paste Google Play store title, short & full descriptions, category, tags, and store asset inventory.
- `store-listing/RELEASE-NOTES.md` — Play Console `"What's new"` release notes.
- `store-listing/app-icon-512.png` — `512x512` 32-bit PNG store icon (`342,427` bytes).
- `store-listing/feature-graphic-1024x500.png` — `1024x500` PNG feature graphic (`381,912` bytes).
- `store-listing/screenshots/` — 5 portrait phone screenshots (`1170x2532` PNG).
- `policy/PRIVACY-POLICY.md` — Draft hostable Privacy Policy matching actual SDK/storage behavior.
- `policy/DATA-SAFETY-WORKSHEET.md` — Play Console Data Safety questionnaire guidance (covering local storage & AdMob/UMP declarations).
- `policy/APP-CONTENT-WORKSHEET.md` — Ads, Target Audience / Families warning (`ANDROID-ADMOB.md`), IARC Content Rating, and App Access worksheet.
- `testing/GOOGLE-PLAY-CHECKLIST.md` & `testing/TESTER-INSTRUCTIONS.md` — Internal testing track instructions and pre-submission gate checklist.

## Blocking Items Before Production Rollout
1. **Release Upload Keystore Missing:** `D:\GameStudio\Keystore\` is empty; build/sign a release AAB with the owner's upload keystore before Play Console upload.
2. **AdMob Audience & Live Units:** Current config uses Google test ad IDs (`mode: 'test'`, `audienceReviewed: false`). Review child/family audience rules and swap in verified live AdMob + UMP settings before shipping monetized production builds.
3. **Physical Device Smoke Pass:** Verify `PawfiesWeb-v1.2.0-debug.apk` on physical Android hardware.
