# Pawfies Web — Asset & Packaging Report

## Original Runtime Assets Preserved
- **120 Era Pet Sprites** (`assets/pets/` across 10 eras × 12 tiers) — verified intact by unit test (`tests/core.test.js`).
- **10 Era Backgrounds** (`assets/backgrounds/`), **4 Particles**, **8 Accessories**, **7 Audio tracks** (`assets/audio/`), and runtime UI icons (`assets/ui/icon_192.png`, `jar_glass.png`, `jar_glass_front.png`, sound/music/haptic icons) — preserved unmodified.

## Upgraded & Generated Production Assets
| Asset | Purpose | Specs & Verification |
|---|---|---|
| `assets/splash.png` | Capacitor Android splash & Android 12 launch emblem | `2732x2732` PNG (`1,120,868` bytes); rounded-squircle medallion inside central safe circle on `#FFF8EE` warm radial glow; regenerated into `res/drawable*/splash.png` via `@capacitor/assets`. |
| `android/app/src/main/res/drawable/ic_launcher_monochrome.xml` | Android 13+ themed icon monochrome layer | `108dp` VectorDrawable jar + chick + pet-ear silhouette inside `24..84` safe zone; wired into `ic_launcher.xml` and `ic_launcher_round.xml`. |
| `google-play-publishing-kit/store-listing/app-icon-512.png` | Google Play Store high-res icon | `512x512` 32-bit RGBA PNG (`342,427` bytes, converted from original `1024x1024` artwork, replaces JPG `icon_512.jpg`). |
| `google-play-publishing-kit/store-listing/feature-graphic-1024x500.png` | Google Play Feature Graphic | `1024x500` PNG (`381,912` bytes), composed from original `bg_forest.png`, `icon-only.png`, and canonical Panda/Bunny/Unicorn sprites. |
| `google-play-publishing-kit/store-listing/screenshots/01..05.png` | Google Play phone screenshots | 5 real `1170x2532` PNG captures (`390x844 @ 3x` DPR) of Home, Active Merge Gameplay, Collection, Pause Menu, and Daily Rewards. |

## Build Bundle Hygiene
- Updated `scripts/build-web.mjs` so template launcher art (`icon-background.png`, `icon-foreground.png`, `icon-only.png`, `splash.png`, `icon_512.jpg`) is omitted from `www/assets/` (`APK_EXCLUDED_CHECK: []` confirmed inside `PawfiesWeb-v1.2.0-debug.apk`).
