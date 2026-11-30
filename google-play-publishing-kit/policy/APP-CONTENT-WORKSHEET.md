# Play Console App Content & Store Policy Worksheet — Pawfies

## 1. Ads Declaration
- **Contains ads?** **Yes** (AdMob plugin `@capacitor-community/admob@8.4.2` is integrated for optional rewarded revive/double/boosters and game-over interstitials).
- **Current Build State:** Test mode (`mode: 'test'`, Google demo IDs, `audienceReviewed: false`). Do **not** push to production track in test mode or flip to live mode until audience & privacy review completes.

## 2. Target Audience & Children / Families Warning (CRITICAL)
- **Visual Theme Risk:** Pawfies depicts cute pastel cartoon animals (`Egg`, `Chick`, `Bunny`, `Panda`, `Unicorn`). Under Google Play policy, apps whose art style or theme primarily or unintentionally appeals to children trigger **Target Audience and Content** scrutiny even if marketed to adults.
- **Required Owner Decision:**
  - **Option A (Ages 13+ / Older Audiences, non-Families):** Ensure store listing copy/screenshots do not market directly to young children, or implement a neutral age screen (`>= 13` / UMP `underAgeOfConsent` handling) if mixed audience risk exists.
  - **Option B (Mixed Audience / Includes Children Under 13):** Must comply strictly with Google Play **Families Policy** and Google Mobile Ads Families Self-Certified SDK requirements (`childDirected: true`, personalized ads disabled, verified Play Families settings).

## 3. Content Rating (IARC)
- Violence / Fear / Sexuality / Gambling / User-generated content: **None**.
- Expected Rating: **Everyone / PEGI 3 / USK 0** (subject to official IARC questionnaire submission in Play Console).

## 4. App Access
- **All functionality available without special access?** **Yes** — offline play requires no login or test credentials.
