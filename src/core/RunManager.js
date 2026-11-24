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
    constructor() {
        this.scoreSystem = new ScoreSystem(GameConfig.gameplay.comboWindowMs, GameConfig.gameplay.maxCombo);
        this.spawnSystem = new SpawnSystem();
        this.dangerSystem = new DangerSystem(GameConfig.jar.dangerLineY, GameConfig.gameplay.dangerSettledAgeMs, GameConfig.gameplay.dangerSettledSpeed, GameConfig.gameplay.dangerTimerLimitMs);
        this.eraSystem = new EraSystem(1);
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
        this.spawnSystem.setEra(result.newEra);
        this.scoreSystem.addDirectPoints(result.scoreBonus);
        this.coins += result.coinsBonus;
        // Update danger system with Mutator M5 adjusted danger limit
        const dangerLimitMs = MutatorSystem.getDangerLimitMs(result.newEra);
        this.dangerSystem = new DangerSystem(GameConfig.jar.dangerLineY, GameConfig.gameplay.dangerSettledAgeMs, GameConfig.gameplay.dangerSettledSpeed, dangerLimitMs);
        if (this.scoreSystem.getScore() > this.bestScore) {
            this.bestScore = this.scoreSystem.getScore();
        }
        return result;
    }
    getActiveMutators() {
        return MutatorSystem.getActiveMutators(this.eraSystem.getCurrentEra());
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
    restoreState(era, score, currentTier, nextTier) {
        this.eraSystem = new EraSystem(era);
        this.spawnSystem.setEra(era);
        this.spawnSystem.setCurrentPet({ tier: currentTier, isShiny: false, mutation: null });
        this.spawnSystem.setNextPet({ tier: nextTier, isShiny: false, mutation: null });
        this.scoreSystem = new ScoreSystem(GameConfig.gameplay.comboWindowMs, GameConfig.gameplay.maxCombo);
        this.scoreSystem.addDirectPoints(score);
        const dangerLimitMs = MutatorSystem.getDangerLimitMs(era);
        this.dangerSystem = new DangerSystem(GameConfig.jar.dangerLineY, GameConfig.gameplay.dangerSettledAgeMs, GameConfig.gameplay.dangerSettledSpeed, dangerLimitMs);
        this.state = 'READY';
    }
    reset() {
        this.state = 'READY';
        this.previousState = 'READY';
        this.scoreSystem.reset();
        this.dangerSystem.reset();
        this.eraSystem.reset();
        this.coins = 0;
        this.dropCooldownTimerMs = 0;
        this.spawnSystem = new SpawnSystem();
    }
}
