import { AdsConfigData } from '../config/index.js';
export class AdPolicy {
    /**
     * Evaluates whether an interstitial ad is permitted to be shown per Section 8.1:
     * - Never if adsRemoved is true
     * - Never in the first 3 sessions (sessionCount > 3)
     * - Only after every 3rd game over (gameOversSinceInterstitial >= 3)
     * - Minimum 120 s since last interstitial
     * - Never right after a rewarded ad
     */
    static canShowInterstitial(adsData, now = Date.now(), justWatchedRewarded = false) {
        if (adsData.adsRemoved) {
            return false;
        }
        if (justWatchedRewarded) {
            return false;
        }
        const rules = AdsConfigData.rules;
        // Rule: Never in the first 3 sessions
        if (adsData.sessionCount <= rules.interstitialMinSessions) {
            return false;
        }
        // Rule: Every 3rd game over
        if (adsData.gameOversSinceInterstitial < rules.interstitialFrequencyGameOver) {
            return false;
        }
        // Rule: Minimum 120s since last interstitial
        const minIntervalMs = rules.interstitialMinIntervalSec * 1000;
        if (adsData.lastInterstitialAt > 0 && now - adsData.lastInterstitialAt < minIntervalMs) {
            return false;
        }
        return true;
    }
    /**
     * Evaluates whether a rewarded ad can be offered for a given placement.
     */
    static canShowRewarded(placement, state) {
        switch (placement) {
            case 'revive':
                // Section 8.1: max 1 per run
                return !state.hasRevivedThisRun;
            case 'double_daily':
                // Once per day when claiming daily reward
                return !state.alreadyClaimedDailyToday;
            case 'streak_saver':
                // Player-initiated, when available (every 14 days)
                return !!state.streakSaverAvailable;
            case 'double_over_coins':
                return Number(state.earnedCoins) > 0 && !state.alreadyDoubledOverCoins;
            case 'era_jump':
                return Number(state.era) > 1 && Number(state.era) <= Math.max(1, Number(state.maxUnlockedEra) || 1);
            case 'garden_double':
                return !!state.canCollectGarden;
            default:
                return false;
        }
    }
    /**
     * Records that a new session has started.
     */
    static recordSessionStart(adsData) {
        adsData.sessionCount = (adsData.sessionCount || 0) + 1;
    }
    /**
     * Records that a game over has occurred.
     */
    static recordGameOver(adsData) {
        adsData.gameOversSinceInterstitial = (adsData.gameOversSinceInterstitial || 0) + 1;
    }
    /**
     * Records that an interstitial was successfully shown, resetting counters.
     */
    static recordInterstitialShown(adsData, now = Date.now()) {
        adsData.gameOversSinceInterstitial = 0;
        adsData.lastInterstitialAt = now;
    }
}
