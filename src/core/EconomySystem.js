import { EconomyConfigData } from '../config/index.js';
export class EconomySystem {
    /**
     * Calculates the coins earned for a completed run per Section 7.4:
     * coins = floor(score / 100) + 20 per Ascension
     */
    static calculateRunCoins(score, ascensionsCount) {
        const divisor = EconomyConfigData.coins?.scoreDivisor || 100;
        const ascensionBonus = EconomyConfigData.coins?.ascensionBonus || 20;
        const fromScore = Math.floor(Math.max(0, score) / divisor);
        const fromAscensions = Math.max(0, ascensionsCount) * ascensionBonus;
        return fromScore + fromAscensions;
    }
    /**
     * Calculates reward for completing an era page in Collection Book.
     */
    static calculateEraPageCompletionCoins(era) {
        const mult = EconomyConfigData.coins?.eraPageCompletionMultiplier || 50;
        return Math.max(1, era) * mult;
    }
}
