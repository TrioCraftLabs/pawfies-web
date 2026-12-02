import { CollectionSystem } from './CollectionSystem.js';
import { DailyRewardSystem } from './DailyRewardSystem.js';
import { getTierConfig } from '../config/index.js';
import { SkinGenerator } from './SkinGenerator.js';

export const GARDEN_ITEMS = [
  { id: 'blanket', nameKey: 'garden_item_blanket', fallbackName: 'Cozy Blanket', icon: 'paw', cost: 0, dailyBonus: 10, tone: '#fde2cf' },
  { id: 'mushroom_lamp', nameKey: 'garden_item_lamp', fallbackName: 'Glow Shroom Lamp', icon: 'bolt', cost: 150, dailyBonus: 15, tone: '#ffeaa7' },
  { id: 'berry_bush', nameKey: 'garden_item_bush', fallbackName: 'Sweet Berry Bush', icon: 'leaf', cost: 250, dailyBonus: 25, tone: '#d8f3dc' },
  { id: 'cushion_nest', nameKey: 'garden_item_nest', fallbackName: 'Cloud Cushion Nest', icon: 'gift', cost: 400, dailyBonus: 35, tone: '#e2d9f3' },
  { id: 'pond_fountain', nameKey: 'garden_item_fountain', fallbackName: 'Crystal Fountain', icon: 'compass', cost: 650, dailyBonus: 50, tone: '#cfe8ff' },
  { id: 'star_lantern', nameKey: 'garden_item_lantern', fallbackName: 'Starlight Arch', icon: 'target', cost: 950, dailyBonus: 70, tone: '#fff3bf' },
  { id: 'crown_perch', nameKey: 'garden_item_perch', fallbackName: 'Royal Meadow Perch', icon: 'check', cost: 1400, dailyBonus: 100, tone: '#f8d7da' }
];

export function createDefaultGarden() {
  return {
    unlockedItems: ['blanket'],
    placedItems: ['blanket'],
    featuredPet: { era: 1, tier: 1 },
    lastCollectDate: null
  };
}

export class GardenSystem {
  static getCatalog() {
    return GARDEN_ITEMS;
  }

  static getItem(itemId) {
    return GARDEN_ITEMS.find((item) => item.id === itemId) || null;
  }

  static ensureGarden(rawGarden) {
    const def = createDefaultGarden();
    if (!rawGarden || typeof rawGarden !== 'object') return def;
    const unlocked = Array.isArray(rawGarden.unlockedItems) && rawGarden.unlockedItems.length
      ? Array.from(new Set(['blanket', ...rawGarden.unlockedItems]))
      : [...def.unlockedItems];
    const placed = Array.isArray(rawGarden.placedItems)
      ? rawGarden.placedItems.filter((id) => unlocked.includes(id))
      : [...def.placedItems];
    const fp = rawGarden.featuredPet && typeof rawGarden.featuredPet === 'object'
      ? {
          era: Math.max(1, Math.floor(Number(rawGarden.featuredPet.era) || 1)),
          tier: Math.max(1, Math.min(12, Math.floor(Number(rawGarden.featuredPet.tier) || 1)))
        }
      : { ...def.featuredPet };
    return {
      unlockedItems: unlocked,
      placedItems: placed,
      featuredPet: fp,
      lastCollectDate: typeof rawGarden.lastCollectDate === 'string' ? rawGarden.lastCollectDate : null
    };
  }

  static countUnlockedPets(collection) {
    if (!collection || typeof collection !== 'object') return 1;
    let total = 0;
    for (const [key, list] of Object.entries(collection)) {
      if (!/^\d+$/.test(key) || !Array.isArray(list)) continue;
      total += list.length;
    }
    return Math.max(1, total);
  }

  static getDailyHarvestCoins(garden, collection) {
    const safeGarden = this.ensureGarden(garden);
    let decorBonus = 0;
    for (const id of safeGarden.unlockedItems) {
      const item = this.getItem(id);
      if (item) decorBonus += item.dailyBonus;
    }
    const petBonus = this.countUnlockedPets(collection) * 5;
    return 45 + decorBonus + petBonus;
  }

  static canCollectToday(garden, now = new Date()) {
    const safeGarden = this.ensureGarden(garden);
    if (!safeGarden.lastCollectDate) return true;
    return DailyRewardSystem.getDayDifference(safeGarden.lastCollectDate, now) >= 1;
  }

  static buyItem(save, itemId) {
    const item = this.getItem(itemId);
    if (!item || !save?.profile) return false;
    save.garden = this.ensureGarden(save.garden);
    if (save.garden.unlockedItems.includes(itemId)) return false;
    if (save.profile.coins < item.cost) return false;
    save.profile.coins -= item.cost;
    save.garden.unlockedItems.push(itemId);
    if (!save.garden.placedItems.includes(itemId)) {
      save.garden.placedItems.push(itemId);
    }
    return true;
  }

  static togglePlaceItem(garden, itemId) {
    if (!garden || !Array.isArray(garden.unlockedItems)) return false;
    if (!garden.unlockedItems.includes(itemId)) return false;
    if (!Array.isArray(garden.placedItems)) garden.placedItems = [];
    const idx = garden.placedItems.indexOf(itemId);
    if (idx >= 0) {
      garden.placedItems.splice(idx, 1);
    } else {
      garden.placedItems.push(itemId);
    }
    return true;
  }

  static setFeaturedPet(garden, collection, era, tier) {
    if (!garden || !CollectionSystem.isPetUnlocked(collection, era, tier)) {
      return false;
    }
    garden.featuredPet = { era, tier };
    return true;
  }

  static collectDaily(save, doubleReward = false, now = new Date()) {
    if (!save?.profile) return 0;
    save.garden = this.ensureGarden(save.garden);
    if (!this.canCollectToday(save.garden, now)) return 0;
    const base = this.getDailyHarvestCoins(save.garden, save.collection);
    const awarded = doubleReward ? base * 2 : base;
    save.profile.coins += awarded;
    save.garden.lastCollectDate = DailyRewardSystem.formatDate(now);
    return awarded;
  }

  static getUnlockedPets(collection, bestEra = 1) {
    const list = [];
    const maxEra = Math.max(1, bestEra);
    for (let era = 1; era <= maxEra; era++) {
      const tiers = collection?.[String(era)];
      if (!Array.isArray(tiers)) continue;
      const skin = SkinGenerator.getEraSkin(era);
      for (const tier of tiers) {
        const cfg = getTierConfig(tier, era);
        const eraTitle = (era >= 2 && era <= 10) ? cfg.name : `${skin.name} ${cfg.name}`;
        list.push({
          era,
          tier,
          name: eraTitle,
          eraName: skin.name,
          fileId: cfg.fileId || `pet_${String(tier).padStart(2, '0')}_${cfg.id}`,
          isShiny: CollectionSystem.isShinyUnlocked(collection, era, tier)
        });
      }
    }
    if (list.length === 0) {
      const cfg = getTierConfig(1, 1);
      list.push({
        era: 1,
        tier: 1,
        name: cfg.name,
        eraName: SkinGenerator.getEraSkin(1).name,
        fileId: cfg.fileId || 'pet_01_egg',
        isShiny: false
      });
    }
    return list;
  }
}
