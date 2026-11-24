import { getTierConfig, EconomyConfigData } from '../config/index.js';
import { SkinGenerator } from './SkinGenerator.js';
export class CollectionSystem {
    static TIERS_PER_ERA = 12;
    /**
     * Unlocks a pet tier in a specific era.
     * Returns whether this was a new tier unlock in this era and/or a new shiny unlock.
     */
    static unlockPet(collection, era, tier, isShiny = false) {
        if (tier < 1 || tier > 12 || era < 1) {
            return { isNewEraUnlock: false, isNewShiny: false };
        }
        const eraKey = era.toString();
        const existingTiers = collection[eraKey] || [];
        let isNewEraUnlock = false;
        if (!existingTiers.includes(tier)) {
            collection[eraKey] = [...existingTiers, tier].sort((a, b) => a - b);
            isNewEraUnlock = true;
        }
        let isNewShiny = false;
        if (isShiny) {
            const shinyKey = `${era}-${tier}`;
            const shinies = collection.shiny || [];
            if (!shinies.includes(shinyKey)) {
                collection.shiny = [...shinies, shinyKey];
                isNewShiny = true;
            }
        }
        return { isNewEraUnlock, isNewShiny };
    }
    static isPetUnlocked(collection, era, tier) {
        const eraKey = era.toString();
        const existingTiers = collection[eraKey] || [];
        return existingTiers.includes(tier);
    }
    static isShinyUnlocked(collection, era, tier) {
        const shinyKey = `${era}-${tier}`;
        const shinies = collection.shiny || [];
        return shinies.includes(shinyKey);
    }
    static getUnlockedCountInEra(collection, era) {
        const eraKey = era.toString();
        const existingTiers = collection[eraKey] || [];
        return existingTiers.length;
    }
    static isEraCompleted(collection, era) {
        return this.getUnlockedCountInEra(collection, era) >= this.TIERS_PER_ERA;
    }
    static hasClaimedEraReward(collection, era) {
        const claimed = collection.claimedEraRewards || [];
        return claimed.includes(era);
    }
    static calculateEraRewardCoins(era) {
        const multiplier = EconomyConfigData.coins.eraPageCompletionMultiplier || 50;
        return multiplier * era;
    }
    /**
     * Claims the completion reward for an era page.
     * Returns the coins awarded, or 0 if not eligible or already claimed.
     */
    static claimEraReward(collection, era) {
        if (!this.isEraCompleted(collection, era)) {
            return 0;
        }
        if (this.hasClaimedEraReward(collection, era)) {
            return 0;
        }
        if (!collection.claimedEraRewards) {
            collection.claimedEraRewards = [];
        }
        collection.claimedEraRewards.push(era);
        return this.calculateEraRewardCoins(era);
    }
    static getEraStatus(collection, era) {
        const unlockedCount = this.getUnlockedCountInEra(collection, era);
        const isComplete = unlockedCount >= this.TIERS_PER_ERA;
        const isRewardClaimed = this.hasClaimedEraReward(collection, era);
        const rewardCoins = this.calculateEraRewardCoins(era);
        return {
            era,
            unlockedCount,
            totalCount: this.TIERS_PER_ERA,
            isComplete,
            isRewardClaimed,
            rewardCoins
        };
    }
    static getEraPets(collection, era) {
        const skin = SkinGenerator.getEraSkin(era);
        const pets = [];
        for (let t = 1; t <= this.TIERS_PER_ERA; t++) {
            const cfg = getTierConfig(t, era);
            const unlocked = this.isPetUnlocked(collection, era, t);
            const isShiny = this.isShinyUnlocked(collection, era, t);
            const name = (era >= 2 && era <= 10) ? cfg.name : `${skin.name} ${cfg.name}`;
            pets.push({
                tier: t,
                era,
                name,
                eraName: skin.name,
                radius: cfg.radius,
                unlocked,
                isShiny,
                color: cfg.color
            });
        }
        return pets;
    }
    static getTotalUnlockedPets(collection) {
        let total = 0;
        for (const key of Object.keys(collection)) {
            if (key !== 'shiny' && key !== 'claimedEraRewards') {
                const tiers = collection[key];
                if (Array.isArray(tiers)) {
                    total += tiers.length;
                }
            }
        }
        return total;
    }
}
