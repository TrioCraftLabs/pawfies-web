# Closed / Internal Testing Instructions — Pawfies (`v1.2.0`)

## Installation
- Sideload `PawfiesWeb-v1.2.0-debug.apk` onto Android 7.0+ (`API 24+`) devices (or upload signed AAB to Google Play **Internal testing** track once upload keystore is configured).

## What to Test
1. **Cold Launch & Splash Screen:** Verify light cream splash transitions smoothly to Home with dark status-bar icons visible against the cream background.
2. **Offline Gameplay & Merging:** Toggle Airplane Mode, tap **Play now**, drag across the jar to aim, release to drop, verify smooth pet stacking, combo popups, and zero `"Watch ad"` dead-end buttons on boosters or Daily Rewards.
3. **Boosters & Coin Economy:** Claim Day 1 reward (`500 coins`), enter game, verify **Shake jar** (`100 coins`), **Pop small** (`150 coins`), and **Upgrade** (`200 coins`) trigger effects and deduct wallet balance cleanly.
4. **Pause, Backgrounding & Android Back Button:** Press Android hardware back button during gameplay (opens Pause dialog), press Back in Settings/Privacy Notice (returns cleanly to previous screen), switch apps mid-run (pauses game audio cleanly), and reopen via **Continue adventure**.
5. **Layout & Rotation/Display Cutouts:** Inspect HUD spacing, evolution chain strip, and footer instructions on compact phones, tall cutout displays, and tablets.
