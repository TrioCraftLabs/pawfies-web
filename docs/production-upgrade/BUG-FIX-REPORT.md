# Pawfies Web — Bug Fix Report

## Fixed Issues

1. **`PW-01` — Splash & Adaptive Icon Packaging**
   - Replaced unpolished raw-square paste in `assets/splash.png` (`2732x2732`) with a cream-to-sage radial splash and rounded-squircle medallion sized safely inside Android 12+ SplashScreen inner circle bounds.
   - Added `android/app/src/main/res/drawable/ic_launcher_monochrome.xml`, updated `scripts/configure-android.mjs` to emit `<monochrome>` inside `ic_launcher.xml` / `ic_launcher_round.xml`, and added `android:windowBackground="#FFF8EE"` / `windowSplashScreenBackground="#FFF8EE"` in `res/values/styles.xml`.

2. **`PW-02` — Capacitor 8 Light Status Bar Contrast & Safe-Area Insets**
   - Configured `capacitor.config.json` with `plugins.SystemBars: { insetsHandling: "css", style: "LIGHT" }` so dark system bar icons remain legible over Pawfies' light cream header.
   - Added horizontal `env(safe-area-inset-left/right)` handling on `#page`, `.game-top-stack`, and `.game-bottom`.

3. **`PW-03` — Viewport Clipping, HUD Overlap & Tutorial Visual**
   - Fixed `.game-bottom` footer clipping at `320x568`, `390x844`, and `1280x720`, and fixed `.game-status` / spawn pet overlap on `16:9` viewports.
   - Rebuilt `Game.js` `createGhostHandTutorial()` graphic and aligned `Theme.js` font stack to bundled system fallbacks.

4. **`PW-04` — Audio Lifecycle & Background Suspend**
   - Added `autoPlayBgm = true` override (`false` in `WebGame`) so Phaser `AudioService.playBgm()` does not collide with `web-ui.js` calm music playback during scene creation.
   - Added `AudioService.suspend()` / `resume()`, `window` `blur`/`focus` listeners, and WebAudio context pause/resume in `web-ui.js`.

5. **`PW-05` — Offline Ad Dead Ends & WebView Navigation Leak**
   - Guarded `WebGame.showReviveOffer()` and `web-ui.js` (`daily()`, `leaveOver()`, `refreshHUD()`) with `ads.isReady()`. When offline (`!ads.isReady()`), `WebGame` routes straight to Game Over instead of a dead-end rewarded-ad dialog, `Daily` hides unfillable ad multipliers, and gameplay boosters show clear coin requirements (`Need 100 / 150 / 200`).
   - Replaced `<a href="privacy.html">` WebView navigation with an in-app Privacy Notice modal (`#privacy-open`) supporting Android hardware back navigation.

6. **`PW-06` — Touch Targets, Asset Packaging Bloat & Dev Server Port**
   - Resolved all `< 44px` touch targets across all 10 breakpoints.
   - Excluded unused Android generator source templates (`icon-background.png`, `icon-foreground.png`, `icon-only.png`, `splash.png`, `icon_512.jpg`) from `www/assets/` in `scripts/build-web.mjs`, and added configurable `PORT` + `.svg`/`.webp` MIME types in `serve.mjs`.
