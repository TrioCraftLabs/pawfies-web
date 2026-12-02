import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { SaveManager, createDefaultSaveData, migrateSaveData } from '../src/core/SaveManager.js';
import { GardenSystem } from '../src/core/GardenSystem.js';
import { EraSystem } from '../src/core/EraSystem.js';
import { MutatorSystem } from '../src/core/MutatorSystem.js';
import { RunManager } from '../src/core/RunManager.js';
import { AdPolicy } from '../src/core/AdPolicy.js';
import { CollectionSystem } from '../src/core/CollectionSystem.js';
import en from '../src/i18n/en.data.js';
import gu from '../src/i18n/gu.data.js';
import hi from '../src/i18n/hi.data.js';

const read = (rel) => fs.readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

test('SaveManager defaults and migration preserve legacy v1 saves while adding v1.3 fields', () => {
  const def = createDefaultSaveData();
  assert.equal(def.profile.chaosBestScore, 0);
  assert.equal(def.profile.chaosBestEra, 1);
  assert.ok(Array.isArray(def.garden.unlockedItems));
  assert.ok(def.garden.unlockedItems.includes('blanket'));
  assert.deepEqual(def.garden.featuredPet, { era: 1, tier: 1 });
  assert.equal(def.garden.lastCollectDate, null);

  const migrated = migrateSaveData({
    version: 1,
    profile: { coins: 340, bestScore: 1500, bestEra: 4 },
    settings: { sound: false, music: true }
  });
  assert.equal(migrated.profile.coins, 340);
  assert.equal(migrated.profile.bestScore, 1500);
  assert.equal(migrated.profile.bestEra, 4);
  assert.equal(migrated.profile.chaosBestScore, 0);
  assert.equal(migrated.profile.chaosBestEra, 1);
  assert.equal(migrated.settings.sound, false);
  assert.ok(migrated.garden.unlockedItems.includes('blanket'));

  const sm = new SaveManager();
  sm.reset();
  sm.recordRunResults(920, 3, 18, 'chaos');
  assert.equal(sm.getSave().profile.chaosBestScore, 920);
  assert.equal(sm.getSave().profile.chaosBestEra, 3);
  assert.equal(sm.getSave().profile.bestEra, 3);
});

test('GardenSystem handles catalog purchases, decor toggle, companion showcase, and daily harvest', () => {
  const save = createDefaultSaveData();
  const catalog = GardenSystem.getCatalog();
  assert.ok(catalog.length >= 6);
  assert.equal(catalog[0].id, 'blanket');
  assert.equal(catalog[0].cost, 0);

  const baseYield = GardenSystem.getDailyHarvestCoins(save.garden, save.collection);
  assert.ok(baseYield >= 50);

  // Cannot buy without coins
  assert.equal(GardenSystem.buyItem(save, 'mushroom_lamp'), false);

  save.profile.coins = 500;
  assert.equal(GardenSystem.buyItem(save, 'mushroom_lamp'), true);
  assert.ok(save.profile.coins < 500);
  assert.ok(save.garden.unlockedItems.includes('mushroom_lamp'));
  assert.ok(save.garden.placedItems.includes('mushroom_lamp'));
  assert.equal(GardenSystem.buyItem(save, 'mushroom_lamp'), false);

  const improvedYield = GardenSystem.getDailyHarvestCoins(save.garden, save.collection);
  assert.ok(improvedYield > baseYield);

  // Toggle placement only works for unlocked items
  assert.equal(GardenSystem.togglePlaceItem(save.garden, 'mushroom_lamp'), true);
  assert.ok(!save.garden.placedItems.includes('mushroom_lamp'));
  assert.equal(GardenSystem.togglePlaceItem(save.garden, 'crown_perch'), false);

  // Companion showcase requires pet unlock
  assert.equal(GardenSystem.setFeaturedPet(save.garden, save.collection, 2, 5), false);
  CollectionSystem.unlockPet(save.collection, 2, 5);
  assert.equal(GardenSystem.setFeaturedPet(save.garden, save.collection, 2, 5), true);
  assert.deepEqual(save.garden.featuredPet, { era: 2, tier: 5 });

  // Daily collection once per day, supports 2x rewarded bonus
  const day1 = new Date(2026, 11, 2, 10);
  const currentYield = GardenSystem.getDailyHarvestCoins(save.garden, save.collection);
  assert.equal(GardenSystem.canCollectToday(save.garden, day1), true);
  const coinsBefore = save.profile.coins;
  const collected = GardenSystem.collectDaily(save, true, day1);
  assert.equal(collected, currentYield * 2);
  assert.equal(save.profile.coins, coinsBefore + currentYield * 2);
  assert.equal(GardenSystem.canCollectToday(save.garden, day1), false);
  assert.equal(GardenSystem.collectDaily(save, false, day1), 0);
});

test('EraSystem provides Era Jump checkpoint pricing and MutatorSystem + RunManager support Chaos mode', () => {
  assert.equal(EraSystem.getEraJumpCost(1), 0);
  assert.equal(EraSystem.getEraJumpCost(2), 100);
  assert.equal(EraSystem.getEraJumpCost(3), 200);
  assert.equal(EraSystem.getEraJumpCost(10), 600);
  assert.deepEqual(EraSystem.getAvailableJumpEras(1), [1]);
  assert.deepEqual(EraSystem.getAvailableJumpEras(4), [1, 2, 3, 4]);

  const daily = MutatorSystem.getDailyChaosMutators(new Date(2026, 11, 2));
  assert.equal(daily.dateStr, '2026-12-02');
  assert.equal(daily.mutators.length, 2);
  assert.notEqual(daily.mutators[0].id, daily.mutators[1].id);

  // Classic defaults must stay unchanged
  assert.deepEqual(MutatorSystem.getActiveMutatorIds(1), []);
  assert.equal(MutatorSystem.getGravityY(1), 1.1);

  const chaosIds = MutatorSystem.getActiveMutatorIds(1, { mode: 'chaos', chaosMutators: ['M2', 'M4'] });
  assert.ok(chaosIds.includes('M2'));
  assert.ok(chaosIds.includes('M4'));
  assert.ok(MutatorSystem.getGravityY(1, { mode: 'chaos', chaosMutators: ['M4'] }) > 1.1);

  const run = new RunManager(3, { mode: 'chaos', chaosMutators: ['M2', 'M6'] });
  assert.equal(run.getCurrentEra(), 3);
  assert.equal(run.getMode(), 'chaos');
  assert.ok(run.getActiveMutators().some((m) => m.id === 'M6'));

  run.restoreState(4, 2200, 2, 3, { mode: 'chaos', chaosMutators: ['M2', 'M6'] });
  assert.equal(run.getCurrentEra(), 4);
  assert.equal(run.getMode(), 'chaos');
  assert.ok(run.getActiveMutators().some((m) => m.id === 'M2'));
});

test('AdPolicy authorizes new v1.3 rewarded placements strictly', () => {
  assert.equal(AdPolicy.canShowRewarded('double_over_coins', { earnedCoins: 25, alreadyDoubledOverCoins: false }), true);
  assert.equal(AdPolicy.canShowRewarded('double_over_coins', { earnedCoins: 0, alreadyDoubledOverCoins: false }), false);
  assert.equal(AdPolicy.canShowRewarded('double_over_coins', { earnedCoins: 25, alreadyDoubledOverCoins: true }), false);

  assert.equal(AdPolicy.canShowRewarded('era_jump', { era: 3, maxUnlockedEra: 4 }), true);
  assert.equal(AdPolicy.canShowRewarded('era_jump', { era: 1, maxUnlockedEra: 4 }), false);
  assert.equal(AdPolicy.canShowRewarded('era_jump', { era: 5, maxUnlockedEra: 4 }), false);

  assert.equal(AdPolicy.canShowRewarded('garden_double', { canCollectGarden: true }), true);
  assert.equal(AdPolicy.canShowRewarded('garden_double', { canCollectGarden: false }), false);
});

test('All i18n keys in en exist and are non-empty across gu and hi', () => {
  const keys = Object.keys(en);
  assert.ok(keys.includes('garden'));
  assert.ok(keys.includes('mode_classic'));
  assert.ok(keys.includes('mode_chaos'));
  assert.ok(keys.includes('mode_erajump'));
  assert.ok(keys.includes('double_over_coins'));
  assert.ok(keys.includes('share_score'));
  for (const key of keys) {
    assert.ok(typeof gu[key] === 'string' && gu[key].length > 0, `Missing Gujarati key ${key}`);
    assert.ok(typeof hi[key] === 'string' && hi[key].length > 0, `Missing Hindi key ${key}`);
  }
});

test('Play Store lobby, Garden UI, fluid clamp CSS, and SVG sprite icons are wired', () => {
  const ui = read('src/ui/web-ui.js');
  const css = read('styles/main.css');
  assert.match(ui, /lobby-stage/);
  assert.match(ui, /mode-pill/);
  assert.match(ui, /id="garden"/);
  assert.match(ui, /lang-select/);
  assert.match(ui, /over-2x-coins/);
  assert.match(ui, /share-run/);
  assert.match(css, /\.lobby-dock/);
  assert.match(css, /\.lobby-rail-btn/);
  assert.match(css, /clamp\(/);
});
