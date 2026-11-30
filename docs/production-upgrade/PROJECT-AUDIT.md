# Pawfies Web (`com.pawfies.game`) — Project Audit (Baseline `v1.2.0`)

**Package:** `com.pawfies.game`  
**Version:** `1.2.0` (`versionCode 10200`)  
**Stack:** HTML5 + Phaser `3.x` (`vendor/phaser.js` `1.48 MB`) + Matter physics + Capacitor `8.6.2` (`@capacitor/app@8.1.2`, `@capacitor-community/admob@8.4.2`)  
**Recovery Checkpoint:** `D:\GameStudio\.backups\pawfies-web-baseline-v1.2.0` (Git `HEAD` `611b3f3a814da891d2abdc5476ecaaf2074ed0ed`)

---

## 1. Baseline Health Snapshot

| Check | Baseline Observation |
|---|---|
| Unit Tests (`npm test`) | **23 / 23 PASS** (`tests/core.test.js`) |
| `npx cap doctor` | `[success] Android looking great!` (`8.6.2`) |
| Baseline Debug APK | `android/app/build/outputs/apk/debug/app-debug.apk` (`25,256,820` bytes) |
| SDK Versions (`aapt2`) | `minSdkVersion 24`, `targetSdkVersion 36`, `compileSdkVersion 36` |
| Merged Permissions | `INTERNET`, `ACCESS_NETWORK_STATE`, `com.google.android.gms.permission.AD_ID` |
| Headless Chromium Errors | `0` runtime exceptions across `320x568`–`1280x720` |
| Horizontal Overflow | `0` (`overflowX: false` across all tested viewports) |
| Frame Pacing (`390x844`) | `58.0 FPS` avg (`17.23 ms` avg, `49.9 ms` max across 59 frames) |
| Touch Targets `< 44px` | Present on `320x568` (`#new`, `#pause`), `360x800` (`#modal-cancel`, `#modal-yes`), `390x844` (`#back`, `#pause`, switches, privacy link), `1280x720` (`#new`) |

---

## 2. Prioritized Issue Tracker

### High Priority

- **PW-01 — Unpolished Splash Screen, Missing Android 13+ Monochrome Icon & Window Background**
  - `assets/splash.png` (`2732x2732`) pastes a raw square `icon-only.png` onto flat `#FFF8EE`, visually disjointed compared to the cozy glass-jar brand aesthetic.
  - `android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml` and `ic_launcher_round.xml` lack `<monochrome>` drawable support for Android 13+ themed launcher icons, and `res/values/styles.xml` omits `android:windowBackground` (`#FFF8EE`).
  - `assets/ui/icon_512.jpg` is JPEG rather than the 32-bit PNG required for Google Play store listing submission.

- **PW-02 — Missing Capacitor 8 `SystemBars` Light-Theme Config & Incomplete Safe-Area Padding**
  - `capacitor.config.json` lacks `plugins.SystemBars`. Because Pawfies uses a bright cream (`#fffaf1` / `#e0ecd6`) surface, default status bar styling leaves dark-mode Android status icons nearly invisible against light surfaces.
  - Horizontal `env(safe-area-inset-left/right)` cutouts are not consistently applied to `.game-top`, `.game-bottom`, and `#page`.

- **PW-03 — Short & Landscape Viewport Clipping + Placeholder Tutorial Visual**
  - Observed in `before/game-390x844.png`, `before/game-320x568.png`, and `before/game-1280x720.png`: `.game-bottom` clips `"Merge matching pets · Keep below the danger line"` off the bottom edge, and on `1280x720` `.game-top` overlaps `"Slide to aim · release to drop"`.
  - `Game.js` (`createGhostHandTutorial`) renders a flat white rounded rectangle + small triangle (`roundRect` + `fillTriangle`) overlapping the jar rim rather than an integrated cozy gesture indicator positioned inside the safe aim zone.

- **PW-04 — Audio Lifecycle Double-Start / Background Leak & Redundant Per-Frame Text Uploads**
  - `WebGame.create()` calls `super.create()` (`Game.js` starts `audioService.playBgm()`) and then immediately stops `audioService.stopBgm()`, creating a race with HTML `<audio>` music in `web-ui.js`.
  - `web-ui.js` handles `visibilitychange` but does not pause Phaser `game.sound` / WebAudio `AudioContext` or handle `window.blur`/`focus` reliably across WebView transitions.
  - `Game.js` `update()` calls `scoreText.setText()`, `bestText.setText()`, and `coinsText.setText()` at 60 Hz even though `WebGame` hides all three Phaser HUD text objects (`scoreText.visible === false`).

- **PW-05 — Offline Ad Prompts & WebView Navigation Breakage**
  - Boosters, Daily double-reward button, and `Game.js` revive flow (`AdPolicy.canShowRewarded('revive', ...)`) display or trigger `"Watch ad"` prompts without checking `ads.isReady()` / network availability, leading to dead-end states offline.
  - Settings renders `<a href="privacy.html">` (`359x18` px), navigating the Capacitor WebView off the SPA (`index.html`), resetting game state and Android back-handler bindings.

### Medium / Low Priority

- **PW-06 — Sub-48dp Touch Targets, Raw Unicode UI Symbols & Unbundled Font Reference**
  - Baseline touch targets fail 44–48 px guidelines: `#new` (`40px` height on `320x568` & `1280x720`), `#pause` (`32x40` on `320x568`, `40x46` on `390x844`), `#back` (`69x38` on `390x844`), `#modal-cancel`/`#modal-yes` (`42px` height on `360x800`), `#set-*` toggles (`44x26` hit area), privacy link (`18px` height).
  - UI uses Unicode glyphs (`▶`, `◉`, `✿`, `✦`, `◎`, `⚙`, `↔`, `✧`, `↑`, `🎁`, `✓`, `Ⅱ`, `‹`) instead of consistent crisp vector icons.
  - `serve.mjs` hardcodes port `8765`; `Game.js` references unbundled `'Fredoka, sans-serif'`.

---

## 3. Verification Artifacts (Baseline)
- Before screenshots saved to `docs/production-upgrade/screenshots/before/`: `home-390x844.png`, `collection-390x844.png`, `daily-390x844.png`, `settings-390x844.png`, `game-390x844.png`, `pause-390x844.png`, `home-320x568.png`, `game-320x568.png`, `game-768x1024.png`, `home-1280x720.png`, `game-1280x720.png`.
- Note on Children / Families Policy: Pawfies features cute stylized animals and gentle gameplay appealing to children and families (`ANDROID-ADMOB.md` / AdMob test mode `mode: 'test'`). Store compliance worksheets will explicitly flag Google Play Families / Designed for Families declaration review before production rollout.
