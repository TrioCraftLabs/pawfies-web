# Pawfies Web — Local Windows Build Guide

This guide covers the local Windows 10 Pro (64-bit) build environment for **Pawfies** (`com.pawfies.game`, version `1.2.0`).

## 1. Local Toolchain & Directories

- **Node.js / npm:** Node.js `22+` (verified on `26.1.0`, npm `11.13.0`)
- **Java:** Microsoft OpenJDK 21 (`D:\GameStudio\JDK21`) — **required for Gradle 8.14.3** (do not use Java 25)
- **Android Studio:** `D:\GameStudio\AndroidStudio`
- **Android SDK:** `D:\GameStudio\AndroidSDK` (API 36 / 37, Build-Tools 35.0.0 / 36.0.0 / 37.0.0)
- **Capacitor:** `8.6.2` (`@capacitor/core`, `@capacitor/android`, `@capacitor/cli`), `@capacitor/app` `8.1.2`, `@capacitor/assets` `4.0.0`, `@capacitor-community/admob` `8.4.2`
- **Gradle:** `8.14.3` (`D:\GameStudio\Gradle`, distribution `D:\GameStudio\Gradle\Distributions\gradle-8.14.3-bin.zip`)
- **Output & Keystore folders:**
  - Debug APKs: `D:\GameStudio\APK\PawfiesWeb-v1.2.0-debug.apk`
  - Signed Release AABs: `D:\GameStudio\AAB\PawfiesWeb-v1.2.0-release.aab`
  - Upload Keystores: `D:\GameStudio\Keystore\`

## 2. Per-Session PowerShell Environment

```powershell
$env:JAVA_HOME = "D:\GameStudio\JDK21"
$env:ANDROID_HOME = "D:\GameStudio\AndroidSDK"
$env:GRADLE_USER_HOME = "D:\GameStudio\Gradle"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
```

The provided `.bat` files configure these variables for their own process without altering permanent Windows environment variables.

## 3. One-Click Batch Scripts

- **`SETUP.bat`** — Installs npm dependencies if `node_modules\` is missing, runs `npm test`, and runs `npm run android:init`.
- **`BUILD-APK.bat`** — Runs `npm test`, runs `npm run android:apk`, verifies `android\app\build\outputs\apk\debug\app-debug.apk`, and copies it to `D:\GameStudio\APK\PawfiesWeb-v1.2.0-debug.apk`.
- **`BUILD-AAB.bat`** — Validates release signing configuration (`android\keystore.properties` + `signingConfigs.release`), runs `npm run android:aab`, verifies the `.aab` signature, and copies it to `D:\GameStudio\AAB\PawfiesWeb-v1.2.0-release.aab`. Stops with instructions if release signing is not configured.
- **`OPEN-ANDROID.bat`** — Opens `android\` in Android Studio (`npm run android:open`).

## 4. Offline Builds After Dependency Caching

Once `npm install` and the initial Gradle build finish, `node_modules\`, `D:\GameStudio\Gradle\caches\`, and `D:\GameStudio\Gradle\Distributions\gradle-8.14.3-bin.zip` allow subsequent builds via `BUILD-APK.bat` or `npm run android:apk` without downloading Gradle or npm dependencies again.

## 5. Physical Android Phone Testing

1. Enable **USB debugging** on an Android device.
2. Install the generated APK:
   ```powershell
   & "D:\GameStudio\AndroidSDK\platform-tools\adb.exe" install -r "D:\GameStudio\APK\PawfiesWeb-v1.2.0-debug.apk"
   ```
3. Verify offline startup, Phaser physics/merge performance, audio/music/haptic toggles, adaptive launcher icon & splash screen, back-button/pause lifecycle, and test-mode AdMob flows.

## 6. Keystore Backup & Troubleshooting

- **Keystore Backup:** Always maintain offline encrypted backups of your `.jks`/`.p12` upload keystore and passwords stored in `D:\GameStudio\Keystore\`. Never commit keystores or `keystore.properties` into Git.
- **Java 25 Error in Gradle:** Ensure `JAVA_HOME=D:\GameStudio\JDK21` is active (not Android Studio's embedded JBR 25).
- **`'C:\Program' is not recognized`:** Resolved in `scripts/android-helpers.mjs` and `scripts/android-init.mjs` by executing `process.execPath` directly without shell wrapping.
- **Gradle Wrapper Download Error:** Verify `D:\GameStudio\Gradle\Distributions\gradle-8.14.3-bin.zip` exists and has SHA-256 `bd71102213493060956ec229d946beee57158dbd89d0e62b91bca0fa2c5f3531`.
- **`adb install` Signature Conflict:** Uninstall any older build signed with a different key (`adb uninstall com.pawfies.game`) before installing.
