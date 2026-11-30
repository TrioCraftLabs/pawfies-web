# Changelog — Pawfies Web (`1.2.0` Production Upgrade)

## Changed
- Configured Capacitor 8 `SystemBars` (`insetsHandling: "css"`, `style: "LIGHT"`) in `capacitor.config.json` and `#FFF8EE` splash/window background in `res/values/styles.xml`.
- Rebuilt `assets/splash.png` (`2732x2732`), regenerated Android splash & adaptive mipmaps via `@capacitor/assets`, added `res/drawable/ic_launcher_monochrome.xml` for Android 13+ themed icons, and updated `scripts/configure-android.mjs`.
- Updated `scripts/build-web.mjs` to exclude unreferenced launcher template images (`icon-only.png`, `icon-foreground.png`, `icon-background.png`, `splash.png`, `icon_512.jpg`) from `www/assets/`.
- Replaced Unicode symbol glyphs across `index.html`, `styles/main.css`, and `src/ui/web-ui.js` with a 14-icon inline vector SVG sprite (`#pw-*`).
- Standardized interactive buttons, boosters, modal buttons, and toggle switches (`52x44px` hit box) to `>= 44-48px` touch targets; fixed `.game-bottom` footer clipping and `.game-status` / spawn pet overlap on short (`320x568`) and landscape (`1280x720`) screens.
- Replaced `Game.js` raw rectangular tutorial indicator with a styled slide guide below the jar rim and aligned `Theme.js` font fallbacks.
- Guarded `Game.update()` hidden Phaser HUD `setText()` redraws, skipped duplicate `playBgm()` in `WebGame`, and added WebAudio `suspend()`/`resume()` across `visibilitychange`/`blur`/`focus`.
- Guarded offline `"Watch ad"` offers in `WebGame.showReviveOffer()`, Daily rewards, and HUD boosters using `ads.isReady()`, and converted the Settings privacy link into an in-app Privacy Notice modal with Android back support.
- Added configurable `PORT` and `.svg`/`.webp` MIME types to `serve.mjs`.
- Added `tests/regression.test.js` (`29 / 29` passing tests) and generated `docs/production-upgrade/` + `google-play-publishing-kit/`.
