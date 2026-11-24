export class ScoreSystem {
    currentScore = 0;
    lastMergeTimestamp = 0;
    currentCombo = 0;
    comboWindowMs;
    maxCombo;
    constructor(comboWindowMs = 700, maxCombo = 5) {
        this.comboWindowMs = comboWindowMs;
        this.maxCombo = maxCombo;
    }
    /**
     * Calculates points for a new merged tier and updates internal state.
     */
    registerMerge(options) {
        const { tierNew, era = 1, isShiny = false, isLucky = false, timestamp = Date.now() } = options;
        if (this.lastMergeTimestamp > 0 && timestamp - this.lastMergeTimestamp <= this.comboWindowMs) {
            this.currentCombo = Math.min(this.currentCombo + 1, this.maxCombo);
        }
        else {
            this.currentCombo = 1;
        }
        this.lastMergeTimestamp = timestamp;
        const mergeScore = (tierNew * (tierNew + 1)) / 2;
        const eraBonus = 1 + 0.1 * (Math.max(1, era) - 1);
        const shinyBonus = isShiny ? 3 : 1;
        const luckyBonus = isLucky ? 2 : 1;
        const points = Math.round(mergeScore * this.currentCombo * eraBonus * shinyBonus * luckyBonus);
        this.currentScore += points;
        return {
            points,
            mergeScore,
            combo: this.currentCombo,
            eraBonus,
            shinyBonus,
            luckyBonus,
            isCombo: this.currentCombo > 1
        };
    }
    addDirectPoints(points) {
        this.currentScore += points;
    }
    getScore() {
        return this.currentScore;
    }
    getCurrentCombo() {
        return this.currentCombo;
    }
    resetCombo() {
        this.currentCombo = 0;
        this.lastMergeTimestamp = 0;
    }
    reset() {
        this.currentScore = 0;
        this.resetCombo();
    }
    /**
     * Static formula calculation without mutating state.
     */
    static calculatePoints(tierNew, combo = 1, era = 1, isShiny = false, isLucky = false) {
        const mergeScore = (tierNew * (tierNew + 1)) / 2;
        const clampedCombo = Math.max(1, Math.min(5, combo));
        const eraBonus = 1 + 0.1 * (Math.max(1, era) - 1);
        const shinyBonus = isShiny ? 3 : 1;
        const luckyBonus = isLucky ? 2 : 1;
        return Math.round(mergeScore * clampedCombo * eraBonus * shinyBonus * luckyBonus);
    }
}
