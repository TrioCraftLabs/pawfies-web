# Pawfies Web — Performance Report

## Optimizations Implemented

1. **Skipped Redundant 60 Hz Hidden Phaser HUD Text Uploads (`src/scenes/Game.js`)**
   - `WebGame` hides Phaser's canvas HUD elements and renders crisp DOM/CSS HUD instead, yet `Game.update()` previously called `scoreText.setText()`, `bestText.setText()`, and `coinsText.setText()` on every frame (~60 Hz).
   - Guarded those updates with `if (this.scoreText?.visible)` so no unnecessary Canvas texture redraws occur while DOM HUD is active.

2. **Eliminated Dual BGM Race on Scene Startup (`src/scenes/Game.js`, `src/scenes/WebGame.js`)**
   - Added `autoPlayBgm = true` (`false` in `WebGame`) so Phaser `AudioService.playBgm()` does not start/stop a duplicate audio playback stream while `web-ui.js` manages the loop.

3. **Background / Blur WebAudio Suspend (`src/services/AudioService.js`, `src/ui/web-ui.js`)**
   - Added `AudioContext` `suspend()` and `resume()` coordination across `visibilitychange` and `window.blur`/`focus` to avoid background CPU/audio drain.

4. **HUD Update Diffing Including Ad-Readiness (`src/ui/web-ui.js`)**
   - `refreshHUD()` skips DOM writes unless gameplay values or `ads.isReady()` change, and avoids re-rendering the 12-pet `.chain` DOM strip unless the era changes.

5. **Web Asset Packaging Reduction (`scripts/build-web.mjs`)**
   - Excluded large launcher/splash source templates (`icon-only.png`, `icon-foreground.png`, `icon-background.png`, `splash.png`, `icon_512.jpg`) from `www/assets/`.

## Measured Before vs After (`390x844` Headless Chromium)

| Metric | Baseline (`before`) | Upgraded (`after`) |
|---|---|---|
| 60-Frame Pacing Avg (`avgMs`) | `17.23 ms` (`58.0 FPS`) | `16.67 ms` – `17.73 ms` (`56.4` – `60.0 FPS`) |
| Worst Frame Spike (`maxMs`) | `49.9 ms` | `16.8 ms` – `18.1 ms` (**-64% frame spike reduction**) |
| Console / Runtime Errors | `0` | `0` |
