import { SkinGenerator } from './SkinGenerator.js';
import { GameConfig } from '../config/index.js';
export class EraSystem {
    currentEra = 1;
    constructor(startingEra = 1) {
        this.currentEra = Math.max(1, Math.floor(startingEra));
    }
    getCurrentEra() {
        return this.currentEra;
    }
    getCurrentSkin() {
        return SkinGenerator.getEraSkin(this.currentEra);
    }
    /**
     * Performs Ascension logic:
     * Increments Era, calculates bonuses, determines cleansed tiers.
     */
    triggerAscension() {
        const previousEra = this.currentEra;
        this.currentEra += 1;
        const newEra = this.currentEra;
        const scoreBonus = GameConfig.gameplay.ascensionScoreBonusPerEra * newEra;
        const coinsBonus = GameConfig.gameplay.ascensionCoinsBonus;
        const skin = SkinGenerator.getEraSkin(newEra);
        // Cleanse all tiers 1 to 4 as defined in Section 6.3
        const maxCleanseTier = GameConfig.gameplay.ascensionCleanseMaxTier;
        const cleansedTiers = [];
        for (let t = 1; t <= maxCleanseTier; t++) {
            cleansedTiers.push(t);
        }
        return {
            previousEra,
            newEra,
            scoreBonus,
            coinsBonus,
            skin,
            cleansedTiers
        };
    }
    /**
     * Calculates the score awarded for cleansing a given pet tier.
     * Section 6.3: "each gives its normal merge score once"
     */
    static calculateCleanseScore(tier) {
        return (tier * (tier + 1)) / 2;
    }
    reset(startingEra = 1) {
        this.currentEra = Math.max(1, Math.floor(startingEra));
    }
    /**
     * Coin cost to checkpoint-start at an already unlocked Era.
     * Era 1 is always free; Era 2+ scale linearly up to 600 Coins.
     */
    static getEraJumpCost(era) {
        const safeEra = Math.max(1, Math.floor(Number(era) || 1));
        if (safeEra <= 1) return 0;
        return Math.min(600, (safeEra - 1) * 100);
    }
    static getAvailableJumpEras(bestEra = 1) {
        const maxEra = Math.max(1, Math.floor(Number(bestEra) || 1));
        const eras = [];
        for (let e = 1; e <= maxEra; e++) {
            eras.push(e);
        }
        return eras;
    }
}
