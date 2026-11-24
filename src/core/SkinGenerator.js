import { ErasConfigData } from '../config/index.js';
export class SkinGenerator {
    static toRoman(num) {
        const lookup = {
            M: 1000,
            CM: 900,
            D: 500,
            CD: 400,
            C: 100,
            XC: 90,
            L: 50,
            XL: 40,
            X: 10,
            IX: 9,
            V: 5,
            IV: 4,
            I: 1
        };
        let roman = '';
        let n = num;
        for (const i of Object.keys(lookup)) {
            const q = Math.floor(n / lookup[i]);
            n -= q * lookup[i];
            roman += i.repeat(q);
        }
        return roman;
    }
    /**
     * Generates or retrieves the EraSkin definition for era n.
     * Eras 1 to 10 use handmade skins from config.
     * Eras 11+ are procedurally generated using the Section 5.4 deterministic formula.
     */
    static getEraSkin(n) {
        const eraNumber = Math.max(1, Math.floor(n));
        // Handmade eras (1 to 10)
        const handmade = ErasConfigData.handmade.find((h) => h.era === eraNumber);
        if (handmade) {
            return {
                ...handmade,
                adjective: handmade.name
            };
        }
        // Procedural generation (Era 9 and beyond)
        const p = ErasConfigData.procedural;
        const hueShift = (eraNumber * 47) % 360;
        const saturation = 0.85 + 0.15 * Math.sin(eraNumber);
        const glowStrength = Math.min(0.25 + 0.03 * eraNumber, 0.8);
        const accessory = p.accessories[eraNumber % p.accessories.length];
        const particle = p.particles[(eraNumber * 3) % p.particles.length];
        const prefixIdx = eraNumber % p.prefixes.length;
        const suffixIdx = Math.floor(eraNumber / p.prefixes.length) % p.suffixes.length;
        const prefix = p.prefixes[prefixIdx];
        const suffix = p.suffixes[suffixIdx];
        // Check for repetition count
        const repeatCycle = Math.floor(eraNumber / (p.prefixes.length * p.suffixes.length));
        const name = repeatCycle > 0
            ? `${prefix} ${suffix} ${this.toRoman(repeatCycle + 1)}`
            : `${prefix} ${suffix}`;
        const bgBase = p.bgPalettes[eraNumber % p.bgPalettes.length];
        const background = `bg_proc_${eraNumber}_${bgBase.replace('#', '')}`;
        // Procedural tint colors and glow
        const tintColor = `hsl(${hueShift}, ${Math.round(saturation * 80)}%, 75%)`;
        const glowColor = `hsl(${hueShift}, 100%, 85%)`;
        const jarTint = `hsl(${hueShift}, 60%, 92%)`;
        return {
            era: eraNumber,
            name,
            adjective: prefix,
            hueShift,
            saturation,
            brightness: 1.0,
            tintColors: [tintColor],
            glowColor,
            glowStrength,
            accessory,
            particle,
            background,
            jarTint
        };
    }
    /**
     * Returns formatted pet display name e.g. "Golden Kitten" or "Lunar Dragon"
     */
    static getPetDisplayName(tierName, era) {
        const skin = this.getEraSkin(era);
        return `${skin.adjective} ${tierName}`;
    }
}
