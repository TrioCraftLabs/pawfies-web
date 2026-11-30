# Pawfies Web (`com.pawfies.game`) — Release Readiness

**Current Version:** `1.2.0` (`versionCode 10200`)  
**Release Verdict:** **READY EXCEPT FOR UPLOAD KEYSTORE SIGNING, AD UNIT PRODUCTION CONFIGURATION, PRIVACY POLICY URL HOSTING & PHYSICAL DEVICE/FAMILIES COMPLIANCE CHECK**

## Gate Summary

| Area | Status | Notes |
|---|---|---|
| Web & Logic Tests | **PASS** | `29 / 29` (`npm test`) |
| Multi-Viewport Responsive & Touch Targets | **PASS** | 10 viewports verified, `0` `<44px` targets, `0` overflows, `0` clipping |
| Visual UI / SVG / Splash / Adaptive Icons | **PASS** | Inline SVG sprite, Android 13+ monochrome layer, `#FFF8EE` splash/window background, `SystemBars` `LIGHT` |
| Debug APK Verification | **PASS** | `25,256,494` bytes, v2 signed (`Android Debug`), 16 KB `zipalign` OK, SDK 24–36 |
| Unsigned Release AAB + `lintVitalRelease` | **PASS** | `16,391,229` bytes, 16 KB ELF aligned (`arm64-v8a`, `x86_64`) |
| Signed Upload AAB | **BLOCKED** | Upload keystore missing in `D:\GameStudio\Keystore\` |
| AdMob / Child Audience Readiness | **OWNER ACTION REQUIRED** | Uses Google test IDs (`mode: 'test'`, `audienceReviewed: false`). Because Pawfies features cute cartoon pets appealing to children/families, complete Google Play Families & child-directed AdMob review (or age gating) before switching `mode` to `'live'`. |
| Physical Device Smoke Test | **NOT TESTED** | No Android emulator/AVD or USB device connected on host. |

## Required Before Uploading to Google Play
1. Supply or generate the release upload keystore (`release-keystore.jks`) with owner approval and build a signed `:app:bundleRelease`.
2. Decide monetization audience policy (`ANDROID-ADMOB.md` / Play Console Target Audience & Families compliance) and replace demo AdMob IDs only after explicit owner review (`audienceReviewed: true`).
3. Host the public `PRIVACY-POLICY.md` URL and complete Play Console Data Safety (`AD_ID` / AdMob disclosures), Content Rating (IARC), and App Access forms.
4. Sideload `PawfiesWeb-v1.2.0-debug.apk` or an internal test track AAB onto at least one physical Android 14/15/16 phone to confirm edge-to-edge status bar contrast, audio focus, and hardware back button flow.
