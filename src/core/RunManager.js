import { ScoreSystem } from './ScoreSystem.js';
import { SpawnSystem } from './SpawnSystem.js';
import { DangerSystem } from './DangerSystem.js';
import { EraSystem } from './EraSystem.js';
import { MutatorSystem } from './MutatorSystem.js';
import { GameConfig } from '../config/index.js';
export class RunManager {
    state = 'READY';
    previousState = 'READY';
    scoreSystem;
    spawnSystem;
    dangerSystem;
    eraSystem;
    bestScore = 0;
    coins = 0;
    dropCooldownTimerMs = 0;
    totalMerges = 0;
    startingEra = 1;
    mode = 'classic';
    chaosMutators = [];
    constructor(startingEra = 1, options = {}) {
        const safeEra = Math.max(1, Math.floor(Number(startingEra) || 1));
        this.startingEra = safeEra;
        this.mode = options?.mode === 'chaos' ? 'chaos' : 'classic';
        this.chaosMutators = Array.isArray(options?.chaosMutators) ? [...options.chaosMutators] : [];
        const opts = this.getRunOptions();
        this.scoreSystem = new ScoreSystem(GameConfig.gameplay.comboWindowMs, GameConfig.gameplay.maxCombo);
        this.spawnSystem = new SpawnSystem(undefined, safeEra, opts);
        const dangerLimitMs = MutatorSystem.getDangerLimitMs(safeEra, opts);
        this.dangerSystem = new DangerSystem(GameConfig.jar.dangerLineY, GameConfig.gameplay.dangerSettledAgeMs, GameConfig.gameplay.dangerSettledSpeed, dangerLimitMs);
        this.eraSystem = new EraSystem(safeEra);
    }
    getState() {
        return this.state;
    }
    setState(newState) {
        this.previousState = this.state;
        this.state = newState;
    }
    pause() {
        if (this.state !== 'PAUSED' && this.state !== 'GAME_OVER') {
            this.previousState = this.state;
            this.state = 'PAUSED';
        }
    }
    resume() {
        if (this.state === 'PAUSED') {
            this.state = this.previousState;
        }
    }
    canDrop() {
        return this.state === 'READY' || this.state === 'DANGER';
    }
    startDrop(petsInJarTiers) {
        if (!this.canDrop()) {
            throw new Error(`Cannot drop pet in state: ${this.state}`);
        }
        const item = this.spawnSystem.consumeCurrent(petsInJarTiers);
        this.dropCooldownTimerMs = GameConfig.gameplay.dropCooldownMs;
        this.state = 'DROPPING';
        return item;
    }
    update(dtMs, pets) {
        if (this.state === 'PAUSED' || this.state === 'GAME_OVER') {
            return {
                state: this.state,
                danger: {
                    isDanger: false,
                    dangerTimerMs: this.dangerSystem.getDangerTimer(),
                    isGameOver: this.state === 'GAME_OVER',
                    dangerPets: []
                },
                combo: this.scoreSystem.getCurrentCombo(),
                score: this.scoreSystem.getScore()
            };
        }
        // Cooldown management
        if (this.state === 'DROPPING') {
            this.dropCooldownTimerMs -= dtMs;
            if (this.dropCooldownTimerMs <= 0) {
                this.dropCooldownTimerMs = 0;
                this.state = 'READY';
            }
        }
        // Danger check
        const danger = this.dangerSystem.update(pets, dtMs);
        if (danger.isGameOver) {
            this.state = 'GAME_OVER';
            if (this.scoreSystem.getScore() > this.bestScore) {
                this.bestScore = this.scoreSystem.getScore();
            }
        }
        else if (danger.isDanger && this.state !== 'DROPPING' && this.state !== 'ASCENDING') {
            this.state = 'DANGER';
        }
        else if (!danger.isDanger && this.state === 'DANGER') {
            this.state = 'READY';
        }
        return {
            state: this.state,
            danger,
            combo: this.scoreSystem.getCurrentCombo(),
            score: this.scoreSystem.getScore()
        };
    }
    registerMerge(tierNew, isShiny = false, isLucky = false) {
        this.totalMerges++;
        this.spawnSystem.registerDropOutcome(true);
        const res = this.scoreSystem.registerMerge({
            tierNew,
            era: this.eraSystem.getCurrentEra(),
            isShiny,
            isLucky,
            timestamp: Date.now()
        });
        if (this.scoreSystem.getScore() > this.bestScore) {
            this.bestScore = this.scoreSystem.getScore();
        }
        return res.points;
    }
    registerNonMergeDrop() {
        this.spawnSystem.registerDropOutcome(false);
    }
    triggerAscension() {
        const result = this.eraSystem.triggerAscension();
        const opts = this.getRunOptions();
        this.spawnSystem.setEra(result.newEra, opts);
        this.scoreSystem.addDirectPoints(result.scoreBonus);
        this.coins += result.coinsBonus;
        // Update danger system with Mutator M5 adjusted danger limit
        const dangerLimitMs = MutatorSystem.getDangerLimitMs(result.newEra, opts);
        this.dangerSystem = new DangerSystem(GameConfig.jar.dangerLineY, GameConfig.gameplay.dangerSettledAgeMs, GameConfig.gameplay.dangerSettledSpeed, dangerLimitMs);
        if (this.scoreSystem.getScore() > this.bestScore) {
            this.bestScore = this.scoreSystem.getScore();
        }
        return result;
    }
    getActiveMutators() {
        return MutatorSystem.getActiveMutators(this.eraSystem.getCurrentEra(), this.getRunOptions());
    }
    addCleanseScore(points) {
        this.scoreSystem.addDirectPoints(points);
        if (this.scoreSystem.getScore() > this.bestScore) {
            this.bestScore = this.scoreSystem.getScore();
        }
    }
    getScore() {
        return this.scoreSystem.getScore();
    }
    getCoins() {
        return this.coins;
    }
    getBestScore() {
        return this.bestScore;
    }
    setBestScore(score) {
        this.bestScore = Math.max(this.bestScore, score);
    }
    getCurrentEra() {
        return this.eraSystem.getCurrentEra();
    }
    getCurrentSkin() {
        return this.eraSystem.getCurrentSkin();
    }
    getTotalMerges() {
        return this.totalMerges;
    }
    getCurrentPet() {
        return this.spawnSystem.getCurrentPet();
    }
    getNextPet() {
        return this.spawnSystem.getNextPet();
    }
    upgradeCurrentPet() {
        const cur = this.spawnSystem.getCurrentPet();
        if (cur.tier >= 6)
            return null;
        const upgraded = {
            tier: cur.tier + 1,
            isShiny: cur.isShiny,
            mutation: cur.mutation,
        };
        this.spawnSystem.setCurrentPet(upgraded);
        return upgraded;
    }
    getMode() {
        return this.mode || 'classic';
    }
    getChaosMutators() {
        return Array.isArray(this.chaosMutators) ? [...this.chaosMutators] : [];
    }
    getRunOptions() {
        return {
            mode: this.getMode(),
            chaosMutators: this.getChaosMutators()
        };
    }
    restoreState(era, score, currentSpec, nextSpec, options = {}) {
        const opts = {
            mode: options?.mode === 'chaos' ? 'chaos' : 'classic',
            chaosMutators: Array.isArray(options?.chaosMutators) ? [...options.chaosMutators] : []
        };
        const toPet = (spec) =>
            spec && typeof spec === 'object'
                ? { tier: spec.tier || 1, isShiny: Boolean(spec.isShiny), mutation: spec.mutation || null }
                : { tier: Number(spec) || 1, isShiny: false, mutation: null };
        this.mode = opts.mode;
        this.chaosMutators = opts.chaosMutators;
        this.eraSystem = new EraSystem(era);
        this.spawnSystem.setEra(era, opts);
        this.spawnSystem.setCurrentPet(toPet(currentSpec));
        this.spawnSystem.setNextPet(toPet(nextSpec));
        this.coins = Math.max(0, Math.floor(Number(options?.coins) || 0));
        this.totalMerges = Math.max(0, Math.floor(Number(options?.totalMerges) || 0));
        this.scoreSystem = new ScoreSystem(GameConfig.gameplay.comboWindowMs, GameConfig.gameplay.maxCombo);
        this.scoreSystem.addDirectPoints(score);
        if (score > this.bestScore) {
            this.bestScore = score;
        }
        const dangerLimitMs = MutatorSystem.getDangerLimitMs(era, opts);
        this.dangerSystem = new DangerSystem(GameConfig.jar.dangerLineY, GameConfig.gameplay.dangerSettledAgeMs, GameConfig.gameplay.dangerSettledSpeed, dangerLimitMs);
        this.state = 'READY';
    }
    reset(startingEra = 1, options = {}) {
        const safeEra = Math.max(1, Math.floor(Number(startingEra) || 1));
        this.mode = options?.mode === 'chaos' ? 'chaos' : 'classic';
        this.chaosMutators = Array.isArray(options?.chaosMutators) ? [...options.chaosMutators] : [];
        this.startingEra = safeEra;
        this.state = 'READY';
        this.previousState = 'READY';
        this.scoreSystem.reset();
        const opts = this.getRunOptions();
        const dangerLimitMs = MutatorSystem.getDangerLimitMs(safeEra, opts);
        this.dangerSystem = new DangerSystem(GameConfig.jar.dangerLineY, GameConfig.gameplay.dangerSettledAgeMs, GameConfig.gameplay.dangerSettledSpeed, dangerLimitMs);
        this.eraSystem.reset(safeEra);
        this.coins = 0;
        this.dropCooldownTimerMs = 0;
        this.spawnSystem = new SpawnSystem(undefined, safeEra, opts);
    }
}
