# Privacy Policy — Pawfies (`com.pawfies.game`)

*Template draft for studio review and hosting at a public HTTPS URL before Play Console production release.*

## 1. Local Storage & Offline Gameplay
Pawfies does not require user accounts, login credentials, or cloud sync. Game progress, saved runs, coin wallet balance, pet collection unlocks, daily streak status, and accessibility/audio settings are stored locally on your device (`localStorage` key `pet_evolution_save_v1`).

## 2. Advertising & Consent (Google Mobile Ads & UMP)
- **Current Build Configuration (`v1.2.0`):** Configured in **Google AdMob test mode** (`mode: 'test'`, `audienceReviewed: false`) using Google's public Android demo ad unit IDs. No live revenue ads are served in this build.
- **When Advertising SDK Is Initialized (Online & Consent Permitted):** The integrated Google Mobile Ads SDK (`@capacitor-community/admob`) and User Messaging Platform (UMP) may process technical identifiers (such as Android Advertising ID / `AD_ID` where permitted, IP address, app interaction events, and crash/diagnostic telemetry) strictly for ad delivery, fraud prevention, and consent state enforcement. Players can review privacy preferences in **Settings -> Ad privacy options** when a UMP privacy form is available.
- **Children's Privacy:** Before publishing to a general or child/mixed audience on Google Play, the publisher must complete Play Console's Target Audience and Designed for Families compliance review and configure child-directed flags (`tagForChildDirectedTreatment` / `maxAdContentRating`) consistently.

## 3. Contact
Add verified developer support email and legal entity address before hosting on a public URL.
