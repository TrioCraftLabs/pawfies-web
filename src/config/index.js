import gameJson from './game.data.js';
import tiersJson from './tiers.data.js';
import erasJson from './eras.data.js';
import mutatorsJson from './mutators.data.js';
import economyJson from './economy.data.js';
import adsJson from './ads.data.js';
import accessoryAnchorsJson from './accessory_anchors.data.js';
import { getEraPetInfo, EraPetRosters } from './eraPets.js';
export { getEraPetInfo, EraPetRosters };
export const GameConfig = gameJson;
export const TiersConfig = tiersJson;
export const ErasConfigData = erasJson;
export const MutatorsConfigData = mutatorsJson;
export const EconomyConfigData = economyJson;
export const AdsConfigData = adsJson;
export const AccessoryAnchorsConfigData = accessoryAnchorsJson;
export function getTierConfig(tier, era = 1) {
    const cfg = TiersConfig.find((t) => t.tier === tier);
    if (!cfg) {
        throw new Error(`Tier config not found for tier: ${tier}`);
    }
    const eraInfo = getEraPetInfo(tier, era);
    return {
        ...cfg,
        id: eraInfo.id,
        name: eraInfo.name,
        color: eraInfo.color,
        textColor: eraInfo.textColor,
        description: eraInfo.description
    };
}
