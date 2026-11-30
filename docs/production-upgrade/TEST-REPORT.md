# Pawfies Web — Test & QA Report

## 1. Automated Unit & Regression Suite (`npm test`)

Command: `npm test` (`node --test tests/*.test.js`)  
Result: **29 / 29 PASS** (`0` failed, `0` skipped, `295.56 ms`)

- `tests/core.test.js`: Verifies all 120 era pet asset files, merge queue transitions, wild/top-tier ascension rules, triangular + combo/shiny scoring, drop cooldown/pause, danger timer, unique daily/era rewards, daily chest uniqueness, wallet balance protection, and mutator config.
- `tests/android-ads.test.js`: Verifies Android-only AdMob initialization, UMP consent gating, rewarded completion/dismissal rules, failure/timeout safety, interstitial spacing, and privacy choice refresh.
- `tests/web-ads.test.js`: Verifies web demo isolation and H5 callback error handling.
- `tests/regression.test.js`: Verifies Capacitor 8 `SystemBars` config, Android 13+ monochrome launcher icon wiring, `styles.xml` `#FFF8EE` window background, SVG sprite & zoom accessibility in `index.html`, Unicode/emoji removal & offline ad/audio suspend guards in `web-ui.js`, hidden HUD & offline revive guards in `Game.js`/`WebGame.js`, and template asset exclusion in `build-web.mjs`.

## 2. Multi-Viewport Headless Chromium CDP QA (`pw_after_qa.py`)

Verified across **10 viewports**: `320x568`, `360x640`, `360x800`, `375x667`, `390x844`, `412x915`, `430x932`, `768x1024`, `1280x720`, `1920x1080` (`home` & `game` on all 10 + `collection`, `daily`, `goals`, `settings`, `privacy`, `pause` on `390x844`):
- **Horizontal Overflow (`overflowX`):** `false` across all viewports/screens.
- **Undersized Touch Targets (`< 44x44` px):** `[]` across all viewports/screens (down from 11 failures at baseline).
- **Footer Hint Clipping / HUD Overlap (`hintClipped`, `hudOverlap`):** `false` across all viewports.
- **Functional E2E Flow (`390x844`):**
  - Daily offline check: `daily-double` absent offline (`true`); claiming Day 1 updates wallet from `0 coins` to `500 coins`.
  - Privacy Notice modal: `#privacy-open` opens `"Game privacy notice"` dialog inline without navigating WebView off `index.html`.
  - Settings persistence: toggling Sound off survives full `Page.reload()` (`soundSettingPersisted: true`), then toggled back on cleanly.
  - Real touch gameplay: 6 swipe/drop gestures merged & stacked pets (`scoreAfterDrops` `"9"`, `"Combo x2! +10"`, and post-action `Best 29`), `#boost-shake` spent `100` coins cleanly (`coinsAfterShakeBooster: "400"`), and `Save & home` enabled `Continue adventure`.
  - Runtime exceptions: `0`.

## 3. Android Build & Binary Verification

- `npm run android:sync`: Exited `0` (synced `@capacitor/app@8.1.2`, `@capacitor-community/admob@8.4.2`).
- `npm run android:apk` -> `D:\GameStudio\APK\PawfiesWeb-v1.2.0-debug.apk`:
  - Size: `25,256,494` bytes | SHA-256: `DB46882B4DB9E1DBCB825ED860BB56DD092D410279E8783752F11AA647FD28C0`
  - `apksigner verify`: Verified (APK Signature Scheme v2)
  - `zipalign -c -P 16 -v 4`: `Verification successful`
  - `aapt2 dump badging`: `package: name='com.pawfies.game' versionCode='10200' versionName='1.2.0'`, `minSdkVersion:'24'`, `targetSdkVersion:'36'`, `compileSdkVersion='36'`
- `.\gradlew.bat bundleRelease` -> `android\app\build\outputs\bundle\release\app-release.aab`:
  - `:app:lintVitalRelease` & `bundleRelease`: **BUILD SUCCESSFUL**
  - Size: `16,391,229` bytes | SHA-256: `1712EED155FA45D82F9B13DA2A0394EDFA13D6136B8D170817AF96C779681BF6`
  - ELF 16 KB alignment (`arm64-v8a` & `x86_64` `libnative_ui_png.so`): `p_align = 16384` (`16KB_OK = True`)
  - Contains `ic_launcher_monochrome.xml` and adaptive launcher XMLs; excludes raw template generator files from `www/assets/`.
- **Not Verified Yet (Hardware/Signing):** No physical Android device (`adb`) or Android emulator/AVD is present on the host, and no release upload keystore exists in `D:\GameStudio\Keystore\`.
