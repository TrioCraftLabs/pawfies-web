/**
 * Pure TypeScript Mulberry32 seeded Pseudo-Random Number Generator.
 * Deterministic across all platforms.
 */
export class Mulberry32 {
    state;
    constructor(seed = Date.now()) {
        this.state = seed >>> 0;
    }
    /**
     * Returns a pseudorandom number between 0 (inclusive) and 1 (exclusive).
     */
    next() {
        let t = (this.state += 0x6d2b79f5);
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    /**
     * Returns a float in [min, max).
     */
    range(min, max) {
        return min + this.next() * (max - min);
    }
    /**
     * Returns an integer in [min, max] inclusive.
     */
    rangeInt(min, max) {
        const minCeil = Math.ceil(min);
        const maxFloor = Math.floor(max);
        return Math.floor(this.next() * (maxFloor - minCeil + 1)) + minCeil;
    }
    /**
     * Picks a random item from array.
     */
    choice(array) {
        if (array.length === 0) {
            throw new Error('Cannot pick from empty array');
        }
        const index = Math.floor(this.next() * array.length);
        return array[index];
    }
    getSeedState() {
        return this.state;
    }
    setSeedState(state) {
        this.state = state >>> 0;
    }
}
