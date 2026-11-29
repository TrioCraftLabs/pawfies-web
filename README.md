> **Current Android AdMob update:** See [ANDROID-ADMOB.md](ANDROID-ADMOB.md) for the Android-only native SDK, test IDs, build steps and production consent setup. Existing web ad configuration stays in [WEB-ADS.md](WEB-ADS.md). Older instructions below describe previous versions.

# Pawfies — Pet Evolution | HTML5 redesign

A browser-first conversion of the supplied Pet Evolution ZIP. No npm packages, TypeScript compiler, Vite, or internet access are required to play from a local static server. Phaser 3.90.0 (the version in the supplied lockfile and extracted from the supplied production bundle) and its Matter physics are retained locally. Phaser is MIT-licensed. The original game assets and source remain subject to the original project's rights; the supplied README states all rights reserved. Verify distribution rights before publication.

## Start

1. Extract this archive into a folder.
2. Open a terminal in `pawfies-web` (the directory containing `index.html`).
3. With Node.js 18 or newer, run `npm start`.
4. Open `http://127.0.0.1:8765` in Chrome, Firefox, or Safari. No `npm install` is needed.

Alternatively use `python -m http.server 8765` from this directory or upload the folder to any static host. Opening `index.html` directly as a file is not supported because it uses ES modules. To run on a phone, host the folder on a web server reachable from the phone. No remote font or asset downloads are required. This is not a service-worker PWA or an APK.

## Controls

- Touch/mouse: press and slide horizontally inside the play area, then release to drop. Identical pets merge. Do not let settled pets reach the danger line.
- Keyboard: Left/Right to aim, Space to drop, Escape to pause/resume.
- Three original boosters: Shake Jar (100 coins), Pop Small (150), Upgrade (200). If the wallet is short, the original test-reward path is available, explicitly labeled as a test.
- Daily reward, daily goals, collection, and settings are accessible from Home. Pause > Save & home saves a run; Continue restores it.

## Structure

- `index.html` — responsive HTML application shell.
- `styles/main.css` — new garden visual design and responsive menus/game HUD/dialogs.
- `src/main.js` — Phaser initialization and boot/loading screen.
- `src/scenes/Boot.js`, `Game.js` — original scene implementation transpiled into JavaScript.
- `src/scenes/WebGame.js` — adapter connecting original gameplay to the redesigned DOM interface.
- `src/ui/web-ui.js` — screen navigation, game HUD, dialogs, collection, rewards, goals and settings.
- `src/core/` — original game systems (merge, score, spawn, era, danger, save, economy, collection, etc.) as JavaScript modules.
- `src/config/` — original configurations exported as JavaScript data modules.
- `src/services/` — original services and browser-native adapter.
- `src/i18n/` — original translations retained as data modules; the redesigned interface is English only.
- `assets/` — 159 original assets, unchanged. `asset-manifest.json` records SHA-256 checksums.
- `vendor/phaser.js` — original bundled Phaser engine, extracted from the source ZIP. Do not edit it for UI changes.
- `tests/core.test.js` — twelve conversion regression tests using Node's built-in test runner.
- `ANALYSIS.md` — source analysis, conversion decisions, tests, and limitations.

## Tests

Run `npm test`. Twelve tests cover the roster, merges, wild pets, ascension, score, cooldown/pause, danger, daily claims, collection rewards, daily chest, wallet/snapshot and economy.

Browser smoke checks in a headless Chromium mobile viewport, using an in-memory bundle of these modules and the unchanged asset bytes (navigation to local URLs was blocked by the test environment): home, daily reward claim, collection, settings, real two-pet physics merge, coin-funded Shake Jar, pause/resume, save/continue, simulated game-over/retry, 390×844 to 320×568 resize. No uncaught browser errors were reported. The game-over flow was triggered via test state, not a complete natural long run. Real Android/iOS devices and every late-era mechanic have not been tested. The original 94-test claim is from the supplied README; those Vitest tests were not rerun here.

## Release limitations

Original rewarded-ad mocks remain development-only; no actual ads, payment or network analytics integration is added. Web progress is stored in localStorage using the original save key; native Capacitor Preferences data will not migrate automatically. Browser haptics depend on device support. Daily chest uses the existing source rule, now exposed in the UI; individual goal coin payouts are not added. Native Android build and store assets are not part of this conversion. Check the original privacy notice for accuracy before publishing. The supplied game assets (including audio) were not modified.


## Local Windows Android Build (APK & AAB)

All Android builds run locally on Windows using Node.js 22+, Microsoft OpenJDK 21 (`D:\GameStudio\JDK21`), Android SDK (`D:\GameStudio\AndroidSDK`), Gradle 8.14.3 (`D:\GameStudio\Gradle`), and Capacitor 8.6.2.

One-click batch files in the project root:

- `SETUP.bat` — installs dependencies (if missing), runs `npm test`, and initializes `android/` (`npm run android:init`).
- `BUILD-APK.bat` — runs `npm test`, compiles the debug APK (`npm run android:apk`), and copies it to `D:\GameStudio\APK\PawfiesWeb-v1.2.0-debug.apk`.
- `BUILD-AAB.bat` — builds a signed release AAB (`npm run android:aab`) when release signing is configured and copies it to `D:\GameStudio\AAB\PawfiesWeb-v1.2.0-release.aab`.
- `OPEN-ANDROID.bat` — opens `android\` in Android Studio (`npm run android:open`).

npm commands:

- `npm install` — install Capacitor, `@capacitor/assets`, and `@capacitor-community/admob`.
- `npm test` — run all automated Node.js unit tests (`tests/*.test.js`).
- `npm run build` — bundle offline web assets and `vendor/phaser.js` into `www/`.
- `npm run android:init` — build `www/`, initialize `android/` (if missing), generate icons/splash screens, configure portrait/AdMob/version/adaptive icons, and sync Capacitor.
- `npm run android:sync` — rebuild `www/`, run `scripts/configure-android.mjs`, and sync Capacitor plugins.
- `npm run android:open` — open `android/` in Android Studio.
- `npm run android:apk` — run `npm run android:sync` and compile `android\app\build\outputs\apk\debug\app-debug.apk`.
- `npm run android:aab` — run `npm run android:sync` and compile a verified signed release AAB (requires release signing configuration).

See [LOCAL-BUILD.md](LOCAL-BUILD.md), [ANDROID-RELEASE.md](ANDROID-RELEASE.md), and [ANDROID-ADMOB.md](ANDROID-ADMOB.md) for full Windows setup, signed AAB instructions, and AdMob configuration.

## Web advertising update
See [WEB-ADS.md](WEB-ADS.md) for local demo mode, approved Google H5 ads setup, consent and release requirements. Live ads are disabled by default. Native Android AdMob integration is documented in [ANDROID-ADMOB.md](ANDROID-ADMOB.md).
