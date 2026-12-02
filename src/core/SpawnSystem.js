import { Mulberry32 } from './Rng.js';
import { TiersConfig } from '../config/index.js';
import { MutatorSystem } from './MutatorSystem.js';
export class SpawnSystem {
    rng;
    currentPet;
    nextPet;
    recentSpawns = [];
    maxSameInRow = 3;
    currentEra = 1;
    runOptions = {};
    consecutiveNonMerges = 0;
    constructor(rng, era = 1, options = {}) {
        this.rng = rng ?? new Mulberry32();
        this.currentEra = era;
        this.runOptions = options && typeof options === 'object' ? { ...options } : {};
        this.currentPet = this.generatePet();
        this.nextPet = this.generatePet();
    }
    setEra(era, options) {
        this.currentEra = Math.max(1, era);
        if (options && typeof options === 'object') {
            this.runOptions = { ...options };
        }
    }
    getWeightsForEra(era) {
        const weights = new Map();
        for (const t of TiersConfig) {
            if (t.spawnWeight > 0) {
                weights.set(t.tier, t.spawnWeight);
            }
        }
        if (era >= 4) {
            const shifts = Math.floor((era - 1) / 3);
            const pointsToShift = shifts * 4;
            const t1Base = weights.get(1) ?? 30;
            const t5Base = weights.get(5) ?? 8;
            const actualShift = Math.min(pointsToShift, t1Base - 12);
            if (actualShift > 0) {
                weights.set(1, t1Base - actualShift);
                weights.set(5, t5Base + actualShift);
            }
        }
        return weights;
    }
    registerDropOutcome(didMerge) {
        if (didMerge) {
            this.consecutiveNonMerges = 0;
        }
        else {
            this.consecutiveNonMerges++;
        }
    }
    getConsecutiveNonMerges() {
        return this.consecutiveNonMerges;
    }
    /**
     * Section 6.7 Pity Spawn:
     * If jar is > 75% full and last 3 drops did not merge,
     * determine if a pity tier should be picked matching the most common tier in jar.
     */
    evaluatePityTier(petsInJarTiers, jarCapacity = 20) {
        const fullness = petsInJarTiers.length / jarCapacity;
        if (fullness >= 0.75 && this.consecutiveNonMerges >= 3) {
            // Count frequency of spawnable tiers 1 to 5 in jar
            const counts = {};
            for (const t of petsInJarTiers) {
                if (t >= 1 && t <= 5) {
                    counts[t] = (counts[t] || 0) + 1;
                }
            }
            let mostFrequentTier = null;
            let maxCount = 0;
            for (const [tierStr, count] of Object.entries(counts)) {
                if (count > maxCount) {
                    maxCount = count;
                    mostFrequentTier = Number(tierStr);
                }
            }
            if (mostFrequentTier !== null && this.rng.next() < 0.75) {
                return mostFrequentTier;
            }
        }
        return null;
    }
    pickTier(pityTier) {
        if (pityTier) {
            return pityTier;
        }
        const weightsMap = this.getWeightsForEra(this.currentEra);
        const entries = Array.from(weightsMap.entries());
        const totalWeight = entries.reduce((acc, [, w]) => acc + w, 0);
        const pick = () => {
            let r = this.rng.next() * totalWeight;
            for (const [tier, weight] of entries) {
                if (r < weight) {
                    return tier;
                }
                r -= weight;
            }
            return entries[entries.length - 1][0];
        };
        let selectedTier = pick();
        // Enforce "Never spawn the same tier more than 3 times in a row"
        if (this.recentSpawns.length >= this.maxSameInRow) {
            const lastN = this.recentSpawns.slice(-this.maxSameInRow);
            if (lastN.every((t) => t === selectedTier)) {
                const filtered = entries.filter(([t]) => t !== selectedTier);
                if (filtered.length > 0) {
                    const filteredTotal = filtered.reduce((acc, [, w]) => acc + w, 0);
                    let r = this.rng.next() * filteredTotal;
                    for (const [tier, weight] of filtered) {
                        if (r < weight) {
                            selectedTier = tier;
                            break;
                        }
                        r -= weight;
                    }
                }
            }
        }
        this.recentSpawns.push(selectedTier);
        if (this.recentSpawns.length > 10) {
            this.recentSpawns.shift();
        }
        return selectedTier;
    }
    generatePet(pityTier) {
        const tier = this.pickTier(pityTier);
        // 1 in 60 spawns is shiny
        const isShiny = this.rng.next() < 1 / 60;
        // Roll for mutators (Lucky, Bomb, Wild, Sticky)
        const mutation = MutatorSystem.rollMutation(this.currentEra, this.rng, this.runOptions);
        return {
            tier,
            isShiny,
            mutation
        };
    }
    getCurrentPet() {
        return this.currentPet;
    }
    getNextPet() {
        return this.nextPet;
    }
    setCurrentPet(item) {
        this.currentPet = item;
    }
    setNextPet(item) {
        this.nextPet = item;
    }
    /**
     * Consumes current pet and advances queue with optional pity tier evaluation.
     */
    consumeCurrent(petsInJarTiers) {
        const dropped = this.currentPet;
        this.currentPet = this.nextPet;
        const pity = petsInJarTiers ? this.evaluatePityTier(petsInJarTiers) : null;
        this.nextPet = this.generatePet(pity);
        return dropped;
    }
}
