# Google Play Pre-Submission Checklist — Pawfies (`v1.2.0` / `10200`)

- [x] Application ID unique (`com.pawfies.game`) and matches Play Console package.
- [x] `minSdkVersion 24`, `targetSdkVersion 36`, `compileSdkVersion 36`.
- [x] 16 KB ELF page-size alignment verified (`libnative_ui_png.so` `arm64-v8a` & `x86_64`: `16384`).
- [x] `:app:lintVitalRelease` and `:app:bundleRelease` succeed with 0 errors.
- [x] Adaptive icon (`ic_launcher`, `ic_launcher_round`), Android 13+ `<monochrome>`, and `#FFF8EE` SplashScreen configured.
- [x] Capacitor 8 `SystemBars` set to `LIGHT` with `css` insets handling for bright cream UI.
- [x] Store graphics generated (`512x512` PNG icon, `1024x500` feature graphic, `5` phone screenshots).
- [x] Automated unit + regression tests (`29 / 29`) and 10-viewport CDP QA passed.
- [ ] **[BLOCKED]** Release upload keystore supplied and `:app:bundleRelease` signed.
- [ ] **[OWNER ACTION]** Public Privacy Policy hosted on HTTPS and Play Data Safety / Families audience questionnaire completed.
- [ ] **[OWNER ACTION]** Decide AdMob live transition vs ad-free / Families-compliant configuration (`ANDROID-ADMOB.md`).
- [ ] **[NOT TESTED]** Smoke test APK/AAB on physical Android phone(s) (Android 14–16).
