# Source ZIP analysis and conversion report

## What the source actually contains

The archive contains a project named Pawfies (Pet Evolution), original editable TypeScript modules, a Vite production `dist` build, Capacitor Android project, public assets, documentation and Git history. It is already a web-based game rather than a Unity or Godot project. The dependency is declared as Phaser ^3.88.2; the lockfile resolves 3.90.0. TypeScript ^5.8.2, Vite ^6.2.0, Capacitor ^7.0.0. Native plugins include Haptics and Preferences. The archive has 159 canonical assets under `public/assets/`: 151 PNG, 7 WAV and 1 JPG. Duplicate compiled/Android asset copies are not necessary for a static web conversion. Git metadata and native build artifacts are deliberately not copied.

## Original game rules

A 720×1280 portrait physics canvas; aim and drop pets into a jar. Identical tiers merge into the next tier. There are twelve tiers per era and ten handcrafted eras (Forest, Ocean, Prehistoric, Galaxy, Rainbow, Cyber, Volcano, Glacier, Desert, Olympus), with procedural era skins beyond these. Two tier-12 pets ascend to the next era. Spawn weights, shiny/rare mutation logic, cooldown, combo scoring, danger checks, coins and power-up costs come from the existing configuration/modules. Original graphics and audio remain identical on disk. Runtime texture effects already present in the source continue to work.

## Conversion decisions

- Retain original Phaser/Matter engine instead of approximating collision physics. Extract it from the supplied production build, not from a network CDN. Transpile original TypeScript gameplay modules to native ES modules and replace JSON imports with JS data modules.
- Replace home, splash/loading, gameplay HUD, booster controls, collection, daily goals, rewards, settings, pause, revive and results screens with responsive semantic HTML and CSS. Use a cream, sage green and pastel garden palette, clearer typography, contrast and touch controls. Preserve jar, pets, backgrounds, audio and original canvas gameplay effects.
- Browser localStorage and supported vibration replace native plugins. Keep original test reward behavior, label it explicitly. Retain original translations but use English for redesigned UI. Expose existing daily chest reward rule. Do not add monetization or store packaging.
- Fix the hidden-to-visible canvas sizing, preserve best score in the HUD, pause on visibility change, stop background music during dialogs, reset danger timer after revive, and use new-run scene restart instead of the old partial reset path. These are integration/lifecycle changes, not new merge rules.

## Validation

Every canonical asset compared byte-for-byte against the original ZIP and SHA-256 hashes recorded. All 12 Node regression tests passed. Chromium mobile browser checks passed in a test harness with in-memory modules and assets due to navigation restrictions: reward claim, collection, settings toggle, touch drop and actual collision/merge (score 3), 100-coin booster deduction, pause/resume, saved run restore, forced game-over and retry, responsive 320×568 and 390×844 layout. No uncaught JS errors. Native mobile testing, long-run era transitions, real ad integrations and end-to-end local HTTP navigation remain unverified in this environment.
