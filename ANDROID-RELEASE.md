# Pawfies — Android Release & Signed AAB Guide

Pawfies (`com.pawfies.game`, version `1.2.0`, `versionCode` `10200`) packages the offline Phaser 3.90.0 + Matter.js HTML5 game (`www/`), 159 original visual/audio assets, adaptive launcher icons, splash screen, portrait orientation lock, and Android-only AdMob integration (`@capacitor-community/admob` 8.4.2) using Capacitor 8.6.2 and Gradle 8.14.3.

## First-Time Local Setup on Windows

Double-click `SETUP.bat` or run in PowerShell:

```powershell
$env:JAVA_HOME = "D:\GameStudio\JDK21"
$env:ANDROID_HOME = "D:\GameStudio\AndroidSDK"
$env:GRADLE_USER_HOME = "D:\GameStudio\Gradle"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"

npm install
npm test
npm run android:init
```

`npm run android:init` builds `www/`, creates `android/` if missing, configures the local Gradle 8.14.3 wrapper, generates icons/splashes with `@capacitor/assets`, applies portrait lock + AdMob manifest ID + version + full-bleed 108dp adaptive icons via `scripts/configure-android.mjs`, and runs `npx cap sync android`.

## Building a Debug APK

Double-click `BUILD-APK.bat` or run:

```powershell
npm run android:apk
```

- Gradle output: `android\app\build\outputs\apk\debug\app-debug.apk`
- `BUILD-APK.bat` copies the verified debug APK to `D:\GameStudio\APK\PawfiesWeb-v1.2.0-debug.apk`.
- Install on a USB-connected phone via `adb install -r "D:\GameStudio\APK\PawfiesWeb-v1.2.0-debug.apk"`.

## Release Checklist Before Generating a Signed AAB

1. **Application ID:** Confirm whether you are publishing under `com.pawfies.game` or a previously published ID (`capacitor.config.json`). Changing `appId` creates a distinct Play Store listing.
2. **Version:** Update `version` in `package.json` and run `npm run android:sync` so `versionCode` and `versionName` in `android/app/build.gradle` increment above any prior Play upload.
3. **AdMob & Families Compliance:** AdMob is in `test` mode (`src/ads/android-config.js`). Before production, either set `mode: 'off'` or configure approved live IDs + UMP consent + target-audience / Google Play Families review as documented in [ANDROID-ADMOB.md](ANDROID-ADMOB.md).
4. **Privacy Policy:** Replace the development draft `privacy.html` and Play Console Data Safety disclosures with your complete app-specific legal policy.

## Generating a Signed Release AAB Locally

### Option 1: Android Studio (Recommended)

1. Run `OPEN-ANDROID.bat` (or `npm run android:open`).
2. Wait for Gradle sync (confirm Gradle JDK is `D:\GameStudio\JDK21`).
3. Choose **Build > Generate Signed Bundle / APK... > Android App Bundle**.
4. Select or create an upload keystore inside `D:\GameStudio\Keystore\`, choose the **release** variant, and export to `D:\GameStudio\AAB\PawfiesWeb-v1.2.0-release.aab`.

### Option 2: PowerShell + Gradle CLI + `jarsigner`

1. Create an upload keystore once (if you do not already have one):
   ```powershell
   & "D:\GameStudio\JDK21\bin\keytool.exe" -genkeypair -v `
     -keystore "D:\GameStudio\Keystore\pawfies-upload.jks" `
     -alias pawfies-upload -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Build the release bundle using Java 21:
   ```powershell
   $env:JAVA_HOME = "D:\GameStudio\JDK21"
   $env:ANDROID_HOME = "D:\GameStudio\AndroidSDK"
   $env:GRADLE_USER_HOME = "D:\GameStudio\Gradle"
   $env:Path = "$env:JAVA_HOME\bin;$env:Path"

   npm run android:sync
   Push-Location android
   .\gradlew.bat bundleRelease
   Pop-Location
   ```
3. Sign a copy into `D:\GameStudio\AAB\` and verify:
   ```powershell
   & "D:\GameStudio\JDK21\bin\jarsigner.exe" `
     -keystore "D:\GameStudio\Keystore\pawfies-upload.jks" `
     -signedjar "D:\GameStudio\AAB\PawfiesWeb-v1.2.0-release.aab" `
     "android\app\build\outputs\bundle\release\app-release.aab" pawfies-upload
   & "D:\GameStudio\JDK21\bin\jarsigner.exe" -verify -verbose -certs "D:\GameStudio\AAB\PawfiesWeb-v1.2.0-release.aab"
   ```
4. **Never** upload an unsigned `.aab` or commit `.jks` / `.keystore` / `keystore.properties` files to Git. Keep encrypted offline backups of your upload keystore and passwords.

See [LOCAL-BUILD.md](LOCAL-BUILD.md) for Windows toolchain details and troubleshooting.
