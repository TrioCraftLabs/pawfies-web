import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GameConfig, TiersConfig, EraPetRosters } from '../src/config/index.js';
import { MergeSystem } from '../src/core/MergeSystem.js';
import { RunManager } from '../src/core/RunManager.js';
import { ScoreSystem } from '../src/core/ScoreSystem.js';
import { DangerSystem } from '../src/core/DangerSystem.js';
import { CollectionSystem as C } from '../src/core/CollectionSystem.js';
import { DailyRewardSystem as D } from '../src/core/DailyRewardSystem.js';
import { GoalsSystem as G } from '../src/core/GoalsSystem.js';
import { SaveManager, createDefaultSaveData } from '../src/core/SaveManager.js';
import { EconomySystem } from '../src/core/EconomySystem.js';
import { MutatorSystem } from '../src/core/MutatorSystem.js';

const body = (id, tier, mutation = null) => ({
  id,
  tier,
  x: 100,
  y: 500,
  vx: 0,
  vy: 0,
  isShiny: false,
  mutation,
  dead: false,
  createdAt: 0,
});

test('all 120 original era pet files exist', () => {
  assert.equal(TiersConfig.length, 12);
  assert.equal(Object.keys(EraPetRosters).length, 10);
  for (const roster of Object.values(EraPetRosters)) {
    for (const p of roster) {
      assert.ok(fs.existsSync(new URL('../assets/pets/' + p.fileId + '.png', import.meta.url)), p.fileId);
    }
  }
});

test('matching pets merge once to next tier', () => {
  const m = new MergeSystem();
  const a = body('a', 2);
  const b = body('b', 2);
  assert.equal(m.handleCollision(a, b), true);
  assert.equal(m.handleCollision(a, b), false);
  assert.equal(m.processQueue()[0].newTier, 3);
});

test('unequal tiers do not merge; wild can merge one tier above', () => {
  const m = new MergeSystem();
  assert.equal(m.handleCollision(body('a', 2), body('b', 3)), false);
  assert.equal(m.handleCollision(body('c', 2, 'wild'), body('d', 3)), true);
  assert.equal(m.processQueue()[0].newTier, 4);
});

test('two top-tier pets trigger ascension', () => {
  const m = new MergeSystem();
  m.handleCollision(body('a', 12), body('b', 12));
  assert.equal(m.processQueue()[0].isAscension, true);
  const r = new RunManager();
  r.triggerAscension();
  assert.equal(r.getCurrentEra(), 2);
});

test('score preserves triangular points, combo and shiny/lucky bonuses', () => {
  assert.equal(ScoreSystem.calculatePoints(3, 2, 1, true, true), 72);
  const s = new ScoreSystem();
  assert.equal(s.registerMerge({ tierNew: 2, timestamp: 1000 }).points, 3);
  assert.equal(s.registerMerge({ tierNew: 2, timestamp: 1200 }).points, 6);
});

test('drop cooldown and pause', () => {
  const r = new RunManager();
  r.startDrop();
  assert.equal(r.canDrop(), false);
  r.pause();
  r.update(1000, []);
  assert.equal(r.getState(), 'PAUSED');
  r.resume();
  r.update(GameConfig.gameplay.dropCooldownMs, []);
  assert.equal(r.canDrop(), true);
});

test('danger timer requires settled pet above line', () => {
  const d = new DangerSystem();
  const pet = { id: 'a', y: 450, radius: 30, speed: 0, ageMs: 2000, dead: false };
  assert.equal(d.update([pet], 1000).isGameOver, false);
  assert.equal(d.update([pet], 1000).isGameOver, true);
  d.reset();
  assert.equal(d.update([], 1000).isGameOver, false);
});

test('daily rewards cannot be claimed twice', () => {
  const s = createDefaultSaveData();
  const now = new Date(2026, 5, 15, 10);
  assert.equal(D.claim(s.daily, false, now).coinsAwarded, 500);
  assert.equal(D.claim(s.daily, false, now).coinsAwarded, 0);
});

test('collection unlock and era rewards are unique', () => {
  const s = createDefaultSaveData();
  for (let t = 1; t <= 12; t++) C.unlockPet(s.collection, 1, t);
  assert.equal(C.getEraStatus(s.collection, 1).unlockedCount, 12);
  assert.equal(C.claimEraReward(s.collection, 1), 50);
  assert.equal(C.claimEraReward(s.collection, 1), 0);
});

test('daily chest can be claimed only once', () => {
  const s = createDefaultSaveData();
  G.syncDailyGoals(s.goals, 1, 0, new Date(2026, 5, 15));
  s.goals.items.forEach((g) => {
    g.completed = true;
  });
  assert.equal(G.claimChest(s.goals), 1000);
  assert.equal(G.claimChest(s.goals), 0);
});

test('wallet prevents spending more than balance and saves snapshots', async () => {
  const s = new SaveManager();
  s.addCoins(500);
  assert.equal(s.spendCoins(100), true);
  assert.equal(s.spendCoins(1000), false);
  const snap = { era: 1, score: 12, current: 1, next: 2, pets: [] };
  s.setRunSnapshot(snap);
  await s.save();
  await s.load();
  assert.equal(s.getSave().profile.coins, 400);
  assert.equal(s.getRunSnapshot().score, 12);
});

test('original economy and mutator config', () => {
  assert.equal(EconomySystem.calculateRunCoins(900, 2), 49);
  assert.equal(MutatorSystem.getGravityY(1), 1.1);
});
