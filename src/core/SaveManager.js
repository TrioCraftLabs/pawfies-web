import { createDefaultGarden, GardenSystem } from './GardenSystem.js';
export class MemoryStorageProvider {
    data = new Map();
    getItem(key) {
        return this.data.get(key) ?? null;
    }
    setItem(key, value) {
        this.data.set(key, value);
    }
    removeItem(key) {
        this.data.delete(key);
    }
}
export const CURRENT_SAVE_VERSION = 1;
export const SAVE_STORAGE_KEY = 'pet_evolution_save_v1';
export function createDefaultSaveData(now = Date.now()) {
    return {
        version: CURRENT_SAVE_VERSION,
        profile: {
            coins: 0,
            bestScore: 0,
            bestEra: 1,
            chaosBestScore: 0,
            chaosBestEra: 1,
            totalMerges: 0,
            createdAt: now
        },
        settings: {
            sound: true,
            music: true,
            vibration: true,
            language: 'en',
            reduceEffects: false
        },
        collection: {
            '1': [1],
            shiny: [],
            claimedEraRewards: []
        },
        daily: {
            streak: 0,
            lastClaimDate: '',
            streakSaverAvailableAt: 0
        },
        goals: {
            date: '',
            items: [],
            chestClaimed: false
        },
        ads: {
            gameOversSinceInterstitial: 0,
            lastInterstitialAt: 0,
            sessionCount: 0,
            adsRemoved: false
        },
        currentRun: null,
        tutorialDone: false,
        garden: createDefaultGarden()
    };
}
export function migrateSaveData(raw) {
    const defaultData = createDefaultSaveData();
    if (!raw || typeof raw !== 'object') {
        return defaultData;
    }
    // Version migrations can be chained here as version increases
    const result = {
        version: CURRENT_SAVE_VERSION,
        profile: {
            coins: typeof raw.profile?.coins === 'number' ? raw.profile.coins : defaultData.profile.coins,
            bestScore: typeof raw.profile?.bestScore === 'number' ? raw.profile.bestScore : defaultData.profile.bestScore,
            bestEra: typeof raw.profile?.bestEra === 'number' ? raw.profile.bestEra : defaultData.profile.bestEra,
            chaosBestScore: typeof raw.profile?.chaosBestScore === 'number' ? raw.profile.chaosBestScore : defaultData.profile.chaosBestScore,
            chaosBestEra: typeof raw.profile?.chaosBestEra === 'number' ? raw.profile.chaosBestEra : defaultData.profile.chaosBestEra,
            totalMerges: typeof raw.profile?.totalMerges === 'number' ? raw.profile.totalMerges : defaultData.profile.totalMerges,
            createdAt: typeof raw.profile?.createdAt === 'number' ? raw.profile.createdAt : defaultData.profile.createdAt
        },
        settings: {
            sound: typeof raw.settings?.sound === 'boolean' ? raw.settings.sound : defaultData.settings.sound,
            music: typeof raw.settings?.music === 'boolean' ? raw.settings.music : defaultData.settings.music,
            vibration: typeof raw.settings?.vibration === 'boolean' ? raw.settings.vibration : defaultData.settings.vibration,
            language: typeof raw.settings?.language === 'string' ? raw.settings.language : defaultData.settings.language,
            reduceEffects: typeof raw.settings?.reduceEffects === 'boolean' ? raw.settings.reduceEffects : defaultData.settings.reduceEffects
        },
        collection: raw.collection && typeof raw.collection === 'object' ? raw.collection : defaultData.collection,
        daily: {
            streak: typeof raw.daily?.streak === 'number' ? raw.daily.streak : defaultData.daily.streak,
            lastClaimDate: typeof raw.daily?.lastClaimDate === 'string' ? raw.daily.lastClaimDate : defaultData.daily.lastClaimDate,
            streakSaverAvailableAt: typeof raw.daily?.streakSaverAvailableAt === 'number' ? raw.daily.streakSaverAvailableAt : defaultData.daily.streakSaverAvailableAt
        },
        goals: {
            date: typeof raw.goals?.date === 'string' ? raw.goals.date : defaultData.goals.date,
            items: Array.isArray(raw.goals?.items) ? raw.goals.items : defaultData.goals.items,
            chestClaimed: typeof raw.goals?.chestClaimed === 'boolean' ? raw.goals.chestClaimed : false
        },
        ads: {
            gameOversSinceInterstitial: typeof raw.ads?.gameOversSinceInterstitial === 'number' ? raw.ads.gameOversSinceInterstitial : defaultData.ads.gameOversSinceInterstitial,
            lastInterstitialAt: typeof raw.ads?.lastInterstitialAt === 'number' ? raw.ads.lastInterstitialAt : defaultData.ads.lastInterstitialAt,
            sessionCount: typeof raw.ads?.sessionCount === 'number' ? raw.ads.sessionCount : defaultData.ads.sessionCount,
            adsRemoved: typeof raw.ads?.adsRemoved === 'boolean' ? raw.ads.adsRemoved : defaultData.ads.adsRemoved
        },
        currentRun: raw.currentRun && typeof raw.currentRun === 'object' ? raw.currentRun : null,
        tutorialDone: typeof raw.tutorialDone === 'boolean' ? raw.tutorialDone : defaultData.tutorialDone,
        garden: GardenSystem.ensureGarden(raw.garden)
    };
    if (!result.collection.claimedEraRewards) {
        result.collection.claimedEraRewards = [];
    }
    if (!result.collection.shiny) {
        result.collection.shiny = [];
    }
    return result;
}
export class SaveManager {
    static instance = null;
    currentSave;
    storage;
    constructor(storage = new MemoryStorageProvider(), initialData) {
        this.storage = storage;
        this.currentSave = initialData ? migrateSaveData(initialData) : createDefaultSaveData();
    }
    static getInstance(storage) {
        if (!SaveManager.instance) {
            SaveManager.instance = new SaveManager(storage);
        }
        else if (storage && SaveManager.instance.storage !== storage) {
            SaveManager.instance.setStorageProvider(storage);
        }
        return SaveManager.instance;
    }
    setStorageProvider(storage) {
        this.storage = storage;
    }
    getSave() {
        return this.currentSave;
    }
    async load() {
        try {
            const raw = await this.storage.getItem(SAVE_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                this.currentSave = migrateSaveData(parsed);
            }
            else {
                this.currentSave = createDefaultSaveData();
            }
        }
        catch {
            this.currentSave = createDefaultSaveData();
        }
        return this.currentSave;
    }
    async save() {
        try {
            const json = JSON.stringify(this.currentSave);
            await this.storage.setItem(SAVE_STORAGE_KEY, json);
        }
        catch {
            // Storage write error handling
        }
    }
    // Profile methods
    addCoins(amount) {
        this.currentSave.profile.coins = Math.max(0, this.currentSave.profile.coins + amount);
        return this.currentSave.profile.coins;
    }
    spendCoins(amount) {
        if (this.currentSave.profile.coins >= amount) {
            this.currentSave.profile.coins -= amount;
            return true;
        }
        return false;
    }
    recordRunResults(score, era, mergesCount, mode = 'classic') {
        let isNewBestScore = false;
        let isNewBestEra = false;
        if (mode === 'chaos') {
            if (score > (this.currentSave.profile.chaosBestScore || 0)) {
                this.currentSave.profile.chaosBestScore = score;
                isNewBestScore = true;
            }
            if (era > (this.currentSave.profile.chaosBestEra || 1)) {
                this.currentSave.profile.chaosBestEra = era;
            }
        }
        else if (score > this.currentSave.profile.bestScore) {
            this.currentSave.profile.bestScore = score;
            isNewBestScore = true;
        }
        if (era > this.currentSave.profile.bestEra) {
            this.currentSave.profile.bestEra = era;
            isNewBestEra = true;
        }
        this.currentSave.profile.totalMerges += mergesCount;
        return { isNewBestScore, isNewBestEra };
    }
    // Run Snapshot management (Section 16.2)
    setRunSnapshot(snapshot) {
        this.currentSave.currentRun = snapshot;
    }
    getRunSnapshot() {
        return this.currentSave.currentRun;
    }
    clearRunSnapshot() {
        this.currentSave.currentRun = null;
    }
    // Settings
    updateSettings(settings) {
        this.currentSave.settings = {
            ...this.currentSave.settings,
            ...settings
        };
        return this.currentSave.settings;
    }
    // Reset for test / debugging
    reset() {
        this.currentSave = createDefaultSaveData();
    }
}
