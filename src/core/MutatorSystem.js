import { MutatorsConfigData } from '../config/index.js';
import { Mulberry32 } from './Rng.js';
export class MutatorSystem {
    /**
     * Retrieves the active mutator IDs for a given era.
     * Eras 1 to 7 follow the handmade schedule in config.
     * Eras 8 to 12 include M1-M7 plus feature mutators.
     * Eras 13+ use a deterministic seeded selection of 5 mutators.
     */
    static CHAOS_POOL = ['M1', 'M2', 'M3', 'M4', 'M6', 'M7'];
    static getDailyChaosMutators(now = new Date()) {
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        const dateStr = `${y}-${m}-${d}`;
        const seed = y * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
        const firstIdx = seed % this.CHAOS_POOL.length;
        let secondIdx = (Math.floor(seed / 7) + 1) % this.CHAOS_POOL.length;
        if (secondIdx === firstIdx) {
            secondIdx = (firstIdx + 2) % this.CHAOS_POOL.length;
        }
        const ids = [this.CHAOS_POOL[firstIdx], this.CHAOS_POOL[secondIdx]];
        const mutators = MutatorsConfigData.mutators.filter((item) => ids.includes(item.id));
        return { dateStr, ids, mutators };
    }
    static getActiveMutatorIds(era, options = {}) {
        const eraNum = Math.max(1, Math.floor(era));
        let ids = [];
        if (eraNum <= 7) {
            const scheduled = MutatorsConfigData.schedule[String(eraNum)];
            ids = scheduled ? [...scheduled] : [];
        }
        else if (eraNum <= 12) {
            const base = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7'];
            // One feature mutator from M8 or M9
            const feature = eraNum % 2 === 0 ? 'M8' : 'M9';
            ids = [...base, feature];
        }
        else {
            // Era 13+: seeded random 5 mutators from M1 to M9
            const rng = new Mulberry32(eraNum * 1337);
            const all = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9'];
            const shuffled = [...all].sort(() => rng.next() - 0.5);
            ids = shuffled.slice(0, 5);
        }
        if (options?.mode === 'chaos') {
            const extra = Array.isArray(options.chaosMutators) && options.chaosMutators.length > 0
                ? options.chaosMutators
                : this.getDailyChaosMutators().ids;
            for (const mId of extra) {
                if (!ids.includes(mId)) {
                    ids.push(mId);
                }
            }
        }
        return ids;
    }
    /**
     * Gets details and calculated intensities for active mutators in an era.
     */
    static getActiveMutators(era, options = {}) {
        const activeIds = this.getActiveMutatorIds(era, options);
        return activeIds.map((id) => {
            const cfg = MutatorsConfigData.mutators.find((m) => m.id === id);
            const intensity = this.calculateIntensity(id, era);
            return {
                id,
                name: cfg?.name ?? id,
                description: cfg?.description ?? '',
                intensity
            };
        });
    }
    static calculateIntensity(id, era) {
        switch (id) {
            case 'M1': // Lucky pet chance: 3% + 0.5% per era, cap 10%
                return Math.min(0.03 + 0.005 * era, 0.10);
            case 'M2': // Bomb pet chance: 1% + 0.3% per era, cap 4%
                return Math.min(0.01 + 0.003 * era, 0.04);
            case 'M3': // Wild pet chance: 1%, cap 2%
                return 0.01;
            case 'M4': // Heavy gravity: 1.10 + 0.03 per era, cap 1.50
                return Math.min(1.10 + 0.03 * era, 1.50);
            case 'M5': // Faster danger: 2000 ms - 60 ms per era, cap 1200 ms
                return Math.max(2000 - 60 * era, 1200);
            case 'M6': // Breeze force: 0.00003 + 0.000005 per era, cap 0.0001
                return Math.min(0.00003 + 0.000005 * era, 0.0001);
            case 'M7': // Sticky pet chance: 6%, cap 12%
                return 0.06;
            default:
                return 1.0;
        }
    }
    static getGravityY(era, options = {}) {
        const active = this.getActiveMutatorIds(era, options);
        if (!active.includes('M4')) {
            return 1.10;
        }
        return this.calculateIntensity('M4', era);
    }
    static getDangerLimitMs(era, options = {}) {
        const active = this.getActiveMutatorIds(era, options);
        if (!active.includes('M5')) {
            return 2000;
        }
        return this.calculateIntensity('M5', era);
    }
    /**
     * Evaluates wind force pulse for M6 Breeze.
     * Gentle horizontal wind pulses every 8s for 2s.
     */
    static getBreezeWind(era, timeMs, options = {}) {
        const active = this.getActiveMutatorIds(era, options);
        if (!active.includes('M6'))
            return 0;
        const cycle = timeMs % 8000;
        if (cycle < 2000) {
            // Wind active for 2 seconds
            const maxForce = this.calculateIntensity('M6', era);
            // Gentle sine curve during the 2s pulse
            const phase = (cycle / 2000) * Math.PI;
            // Alternate direction based on era
            const direction = era % 2 === 0 ? 1 : -1;
            return Math.sin(phase) * maxForce * direction;
        }
        return 0;
    }
    /**
     * Rolls for a mutation on spawn based on active mutator chances.
     */
    static rollMutation(era, rng, options = {}) {
        const active = this.getActiveMutatorIds(era, options);
        if (active.includes('M2')) {
            const bombChance = this.calculateIntensity('M2', era);
            if (rng.next() < bombChance)
                return 'bomb';
        }
        if (active.includes('M3')) {
            const wildChance = this.calculateIntensity('M3', era);
            if (rng.next() < wildChance)
                return 'wild';
        }
        if (active.includes('M1')) {
            const luckyChance = this.calculateIntensity('M1', era);
            if (rng.next() < luckyChance)
                return 'lucky';
        }
        if (active.includes('M7')) {
            const stickyChance = this.calculateIntensity('M7', era);
            if (rng.next() < stickyChance)
                return 'sticky';
        }
        return null;
    }
}
