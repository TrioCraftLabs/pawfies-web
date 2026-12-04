import Phaser from '../../vendor/phaser.js';
import { GameConfig, getTierConfig } from '../config/index.js';
import { RunManager } from '../core/RunManager.js';
import { MergeSystem } from '../core/MergeSystem.js';
import { EraTextureService } from '../services/EraTextureService.js';
import { EraSystem } from '../core/EraSystem.js';
import { AudioService } from '../services/AudioService.js';
import { HapticsService } from '../services/HapticsService.js';
import { PetFaceSystem } from '../core/PetFaceSystem.js';
import { MutatorSystem } from '../core/MutatorSystem.js';
import { Button } from '../ui/Button.js';
import { Panel } from '../ui/Panel.js';
import { Theme, toCSS } from '../ui/Theme.js';
import { i18n } from '../services/I18n.js';
import { SaveManager } from '../core/SaveManager.js';
import { CollectionSystem } from '../core/CollectionSystem.js';
import { GoalsSystem } from '../core/GoalsSystem.js';
import { EconomySystem } from '../core/EconomySystem.js';
import { AdPolicy } from '../core/AdPolicy.js';
import { ads } from '../services/AdsService.js';
import { analytics } from '../services/AnalyticsService.js';
import { AnalyticsEventNames } from '../core/AnalyticsEvents.js';
export class GameScene extends Phaser.Scene {
    runManager;
    mergeSystem;
    eraTextureService;
    audioService;
    hapticsService;
    activePets = new Map();
    petCounter = 0;
    // Aim and Drop
    aimX = 360;
    aimGuideGraphics;
    currentPetSprite;
    isPointerDown = false;
    // Visuals & HUD
    bgImage;
    bgGraphics;
    jarBackImage;
    jarFrontImage;
    scoreText;
    bestText;
    eraText;
    mutatorsText;
    coinsText;
    nextPetSprite;
    nextPetLabel;
    dangerLineGraphics;
    evolutionStripContainer;
    powerUpCostTexts = [];
    isPowerUpBusy = false;
    // Particle Pool (Section 15.6: Max 150 live particles)
    particlePool = [];
    liveParticles = [];
    MAX_LIVE_PARTICLES = 150;
    // Performance monitoring
    frameTimes = [];
    reducedEffects = false;
    // Game Over & Pause UI
    gameOverContainer;
    pauseContainer;
    reviveContainer;
    isGameOverShown = false;
    isReviveDialogShown = false;
    // Revive & Interstitial Ad State
    hasRevivedThisRun = false;
    justWatchedRewarded = false;
    runStartTime = 0;
    // Save & Persistence
    saveManager = SaveManager.getInstance();
    shouldResume = false;
    startEra = 1;
    runMode = 'classic';
    chaosMutators = [];
    lastRunEarnedCoins = 0;
    lastRunResults = null;
    alreadyDoubledOverCoins = false;
    autoPlayBgm = true;
    tutorialHandContainer;
    constructor() {
        super({ key: 'GameScene' });
    }
    init(data) {
        this.shouldResume = data?.resume ?? false;
        this.startEra = Math.max(1, Math.floor(Number(data?.startEra) || 1));
        this.runMode = data?.mode === 'chaos' ? 'chaos' : 'classic';
        this.chaosMutators = Array.isArray(data?.chaosMutators) ? [...data.chaosMutators] : [];
    }
    create() {
        this.runManager = new RunManager(this.startEra, { mode: this.runMode, chaosMutators: this.chaosMutators });
        this.mergeSystem = new MergeSystem();
        this.eraTextureService = new EraTextureService(this.textures);
        const save = SaveManager.getInstance().getSave();
        this.audioService = new AudioService(save.settings.sound, save.settings.music);
        this.audioService.setSoundManager(this.sound);
        if (this.autoPlayBgm) {
            this.audioService.playBgm();
        }
        this.hapticsService = new HapticsService(save.settings.vibration);
        this.activePets.clear();
        this.liveParticles = [];
        this.particlePool = [];
        this.petCounter = 0;
        this.isGameOverShown = false;
        this.isReviveDialogShown = false;
        this.hasRevivedThisRun = false;
        this.justWatchedRewarded = false;
        this.lastRunEarnedCoins = 0;
        this.lastRunResults = null;
        this.alreadyDoubledOverCoins = false;
        this.runStartTime = Date.now();
        this.frameTimes = [];
        this.reducedEffects = false;
        this.powerUpCostTexts = [];
        this.isPowerUpBusy = false;
        const initialEra = this.runManager.getCurrentEra();
        this.eraTextureService.generateEraTextures(initialEra);
        this.createBackground();
        this.createJarPhysicsWalls();
        this.createHud();
        this.createBottomPanel();
        this.setupInput();
        this.setupPhysicsCollisions();
        this.createGameOverDialog();
        this.createPauseDialog();
        this.createReviveDialog();
        this.updateBackgroundTheme(initialEra);
        this.eraText.setText(`Era ${initialEra}: ${this.runManager.getCurrentSkin().name}`);
        this.updateCurrentPetVisual();
        this.updateNextPetVisual();
        this.updateMutatorsDisplay();
        this.refreshEvolutionStrip(initialEra);
        this.refreshPowerUpCosts();
        this.syncTiltedJar(initialEra);
        this.matter.world.setGravity(0, MutatorSystem.getGravityY(initialEra, this.runManager.getRunOptions()));
        // Best score & total wallet coins from save
        this.bestText.setText(`BEST: ${this.saveManager.getSave().profile.bestScore}`);
        this.coinsText.setText(`COINS: ${this.getTotalWalletCoins()}`);
        analytics.logEvent(AnalyticsEventNames.RUN_START, {
            era_start: this.runManager.getCurrentEra(),
            adsRemoved: this.saveManager.getSave().ads.adsRemoved
        });
        if (this.shouldResume) {
            this.restoreRunFromSnapshot();
        }
        else {
            this.saveManager.clearRunSnapshot();
            this.saveManager.save();
        }
        // Periodic Autosave every 5s (Section 16.2)
        this.time.addEvent({
            delay: 5000,
            loop: true,
            callback: () => this.saveRunSnapshot()
        });
        // Ghost Hand Tutorial (Section 10: shows once, needs no text)
        if (!this.saveManager.getSave().tutorialDone) {
            this.createGhostHandTutorial();
        }
    }
    createGhostHandTutorial() {
        const jar = GameConfig.jar;
        this.tutorialHandContainer = this.add.container(250, jar.spawnY + 96);
        this.tutorialHandContainer.setDepth(60);
        const guideGfx = this.add.graphics();
        guideGfx.fillStyle(0x253b35, 0.16);
        guideGfx.fillRoundedRect(-30, -14, 60, 32, 16);
        guideGfx.fillStyle(0xfffaf1, 0.96);
        guideGfx.fillRoundedRect(-30, -17, 60, 32, 16);
        guideGfx.lineStyle(2.5, 0x256f57, 1);
        guideGfx.strokeRoundedRect(-30, -17, 60, 32, 16);
        // Subtle left & right slide chevrons + central drag thumb dot
        guideGfx.lineStyle(2.5, 0x256f57, 0.95);
        guideGfx.beginPath();
        guideGfx.moveTo(-14, -6);
        guideGfx.lineTo(-20, -1);
        guideGfx.lineTo(-14, 4);
        guideGfx.moveTo(14, -6);
        guideGfx.lineTo(20, -1);
        guideGfx.lineTo(14, 4);
        guideGfx.strokePath();
        guideGfx.fillStyle(0x256f57, 1);
        guideGfx.fillCircle(0, -1, 5.5);
        this.tutorialHandContainer.add(guideGfx);
        this.tweens.add({
            targets: this.tutorialHandContainer,
            x: 470,
            duration: 1150,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }
    restoreRunFromSnapshot() {
        const snapshot = this.saveManager.getRunSnapshot();
        if (!snapshot)
            return;
        const opts = {
            mode: snapshot.mode === 'chaos' ? 'chaos' : 'classic',
            chaosMutators: Array.isArray(snapshot.chaosMutators) ? snapshot.chaosMutators : [],
            coins: Number(snapshot.coins) || 0,
            totalMerges: Number(snapshot.totalMerges) || 0
        };
        this.runMode = opts.mode;
        this.chaosMutators = opts.chaosMutators;
        this.hasRevivedThisRun = Boolean(snapshot.revived);
        this.startEra = Math.max(1, Math.floor(Number(snapshot.startEra) || snapshot.era || 1));
        this.eraTextureService.generateEraTextures(snapshot.era);
        this.runManager.restoreState(snapshot.era, snapshot.score, snapshot.current, snapshot.next, opts);
        this.updateBackgroundTheme(snapshot.era);
        this.scoreText.setText(`SCORE: ${snapshot.score}`);
        this.bestText.setText(`BEST: ${this.saveManager.getSave().profile.bestScore}`);
        this.eraText.setText(`Era ${snapshot.era}: ${this.runManager.getCurrentSkin().name}`);
        this.updateMutatorsDisplay();
        this.refreshEvolutionStrip(snapshot.era);
        this.syncTiltedJar(snapshot.era);
        this.matter.world.setGravity(0, MutatorSystem.getGravityY(snapshot.era, this.runManager.getRunOptions()));
        this.updateCurrentPetVisual();
        this.updateNextPetVisual();
        if (Array.isArray(snapshot.pets)) {
            for (const p of snapshot.pets) {
                const pet = this.spawnPhysicsPet(p.tier, p.x, p.y, 0, 0, p.shiny, p.mutation);
                if (p.angle !== undefined) {
                    this.matter.body.setAngle(pet.body, p.angle);
                }
            }
        }
    }
    saveRunSnapshot() {
        if (this.isGameOverShown || this.runManager.getState() === 'GAME_OVER' || this.runManager.getState() === 'ASCENDING') {
            return;
        }
        const petsList = Array.from(this.activePets.values())
            .filter((p) => !p.data.dead)
            .map((p) => ({
            tier: p.data.tier,
            x: Math.round(p.body.position.x * 10) / 10,
            y: Math.round(p.body.position.y * 10) / 10,
            angle: Math.round(p.body.angle * 100) / 100,
            shiny: p.data.isShiny,
            mutation: p.data.mutation
        }));
        const currentPet = this.runManager.getCurrentPet();
        const nextPet = this.runManager.getNextPet();
        const activeMutators = this.runManager.getActiveMutators().map((m) => m.id);
        const snapshot = {
            seed: Date.now(),
            era: this.runManager.getCurrentEra(),
            startEra: this.startEra,
            mode: this.runManager.getMode(),
            chaosMutators: this.runManager.getChaosMutators(),
            score: this.runManager.getScore(),
            coins: this.runManager.getCoins(),
            totalMerges: this.runManager.getTotalMerges(),
            next: {
                tier: nextPet.tier,
                isShiny: Boolean(nextPet.isShiny),
                mutation: nextPet.mutation || null
            },
            current: {
                tier: currentPet.tier,
                isShiny: Boolean(currentPet.isShiny),
                mutation: currentPet.mutation || null
            },
            pets: petsList,
            mutators: activeMutators,
            revived: Boolean(this.hasRevivedThisRun),
            timestamp: Date.now()
        };
        this.saveManager.setRunSnapshot(snapshot);
        this.saveManager.save();
    }
    createBackground() {
        const { width, height } = GameConfig.canvas;
        // Render the beautiful preloaded thematic background asset
        if (this.textures.exists('bg_forest')) {
            this.bgImage = this.add.image(0, 0, 'bg_forest').setOrigin(0, 0).setDisplaySize(width, height).setDepth(-10);
        }
        this.bgGraphics = this.add.graphics();
        this.bgGraphics.setDepth(-5);
        this.updateBackgroundTheme(1);
        // Pixel-aligned HD Rose-Gold Crystal Glass Jar (exact alignment to leftWallX=80, rightWallX=642, floorY=966)
        const jarDisplayW = 602;
        const jarDisplayH = 758;
        const jarCenterX = (GameConfig.jar.leftWallX + GameConfig.jar.rightWallX) / 2; // 361
        const jarTopY = 236;
        // Back layer: translucent crystal glass body + slim rose-gold open rim + flat golden base
        this.jarBackImage = this.add.image(jarCenterX, jarTopY + jarDisplayH / 2, 'jar_glass')
            .setDisplaySize(jarDisplayW, jarDisplayH)
            .setDepth(-1);
        // Front layer: thin outer glass rim & bottom golden trim strictly outside/below physics bounds (zero pet clipping!)
        if (this.textures.exists('jar_glass_front')) {
            this.jarFrontImage = this.add.image(jarCenterX, jarTopY + jarDisplayH / 2, 'jar_glass_front')
                .setDisplaySize(jarDisplayW, jarDisplayH)
                .setDepth(9);
        }
        this.dangerLineGraphics = this.add.graphics().setDepth(4);
        this.drawDangerLine(false);
    }
    updateBackgroundTheme(era) {
        const { width, height } = GameConfig.canvas;
        const skin = this.runManager ? this.runManager.getCurrentSkin() : null;
        this.bgGraphics.clear();
        if (this.bgImage) {
            const bgKey = era === 2 ? 'bg_ocean' : era === 3 ? 'bg_prehistoric' : era === 4 ? 'bg_galaxy' : era === 5 ? 'bg_rainbow' : era === 6 ? 'bg_cyber' : era === 7 ? 'bg_volcano' : era === 8 ? 'bg_glacier' : era === 9 ? 'bg_desert' : era === 10 ? 'bg_olympus' : 'bg_forest';
            if (this.textures.exists(bgKey)) {
                this.bgImage.setTexture(bgKey);
            }
        }
        if (skin && era > 10) {
            this.bgGraphics.fillStyle(Phaser.Display.Color.HexStringToColor(skin.tintColors[0] || '#FFE3EC').color, 0.35);
            this.bgGraphics.fillRect(0, 0, width, height);
        }
        this.refreshEvolutionStrip(era);
    }
    drawDangerLine(isAlert) {
        this.dangerLineGraphics.clear();
        const jar = GameConfig.jar;
        const y = jar.dangerLineY;
        const leftX = jar.leftWallX + 8;
        const rightX = jar.rightWallX - 8;
        if (isAlert) {
            // Bold pulsing red gradient bar
            this.dangerLineGraphics.fillStyle(0xEF4444, 0.85);
            this.dangerLineGraphics.fillRoundedRect(leftX, y - 3, rightX - leftX, 6, 3);
            this.dangerLineGraphics.fillStyle(0xFFFFFF, 0.35);
            this.dangerLineGraphics.fillRoundedRect(leftX + 2, y - 2, (rightX - leftX) * 0.6, 2, 1);
            // Danger label pill
            this.dangerLineGraphics.fillStyle(0xEF4444, 1);
            this.dangerLineGraphics.fillRoundedRect(leftX, y - 20, 68, 20, 8);
        }
        else {
            // Subtle warm rose-gold dashed line cleanly inside the glass walls
            const dashLength = 14;
            const gapLength = 10;
            this.dangerLineGraphics.lineStyle(2, 0xF59E0B, 0.45);
            let currentX = leftX;
            while (currentX < rightX) {
                const nextX = Math.min(currentX + dashLength, rightX);
                this.dangerLineGraphics.lineBetween(currentX, y, nextX, y);
                currentX += dashLength + gapLength;
            }
        }
    }
    createJarPhysicsWalls() {
        const jar = GameConfig.jar;
        const thickness = jar.wallThickness;
        const floorY = jar.floorY + thickness / 2;
        const floorWidth = jar.rightWallX - jar.leftWallX + thickness * 2;
        const floorX = (jar.leftWallX + jar.rightWallX) / 2;
        this.matter.add.rectangle(floorX, floorY, floorWidth, thickness, {
            isStatic: true,
            friction: 0.8,
            label: 'jar_floor'
        });
        const wallHeight = 1200;
        const wallY = jar.floorY - wallHeight / 2 + thickness / 2;
        const leftX = jar.leftWallX - thickness / 2;
        this.matter.add.rectangle(leftX, wallY, thickness, wallHeight, {
            isStatic: true,
            friction: 0.1,
            label: 'jar_wall_left'
        });
        const rightX = jar.rightWallX + thickness / 2;
        this.rightWallBaseX = rightX;
        this.rightWallBody = this.matter.add.rectangle(rightX, wallY, thickness, wallHeight, {
            isStatic: true,
            friction: 0.1,
            label: 'jar_wall_right'
        });
        this.tiltOverlayGfx = this.add.graphics().setDepth(3);
    }
    getEffectiveRightWallX() {
        const jar = GameConfig.jar;
        if (!this.runManager) return jar.rightWallX;
        const active = MutatorSystem.getActiveMutatorIds(this.runManager.getCurrentEra(), this.runManager.getRunOptions());
        return active.includes('M9') ? jar.rightWallX - 16 : jar.rightWallX;
    }
    syncTiltedJar(era) {
        if (!this.rightWallBody || !this.runManager) return;
        const jar = GameConfig.jar;
        const thickness = jar.wallThickness;
        const active = MutatorSystem.getActiveMutatorIds(era, this.runManager.getRunOptions());
        const tilted = active.includes('M9');
        const inset = tilted ? 16 : 0;
        const targetX = jar.rightWallX - inset + thickness / 2;
        this.matter.body.setPosition(this.rightWallBody, { x: targetX, y: this.rightWallBody.position.y });
        if (this.tiltOverlayGfx) {
            this.tiltOverlayGfx.clear();
            if (tilted) {
                this.tiltOverlayGfx.fillStyle(0xF59F00, 0.22);
                this.tiltOverlayGfx.fillRect(jar.rightWallX - inset, 260, inset, jar.floorY - 260);
                this.tiltOverlayGfx.lineStyle(2, 0xF59F00, 0.7);
                this.tiltOverlayGfx.lineBetween(jar.rightWallX - inset, 260, jar.rightWallX - inset, jar.floorY);
            }
        }
    }
    createHud() {
        const { width } = GameConfig.canvas;
        const hH = 142; // HUD bar height
        const hX = 14;
        const hW = width - 28; // 692 (from 14 to 706)
        // ── HUD Bar: Claymorphism pill ──────────────────────────
        const hudBar = this.add.graphics().setDepth(10);
        // Shadow
        hudBar.fillStyle(Theme.colors.shadowPurple, 0.28);
        hudBar.fillRoundedRect(hX + 3, 14 + 7, hW, hH, Theme.radius.lg);
        // Body
        hudBar.fillStyle(Theme.colors.white, 0.97);
        hudBar.fillRoundedRect(hX, 14, hW, hH, Theme.radius.lg);
        // Border
        hudBar.lineStyle(Theme.borderWidth, Theme.colors.primaryLight, 1);
        hudBar.strokeRoundedRect(hX, 14, hW, hH, Theme.radius.lg);
        // Top sheen
        hudBar.fillStyle(0xFFFFFF, 0.45);
        hudBar.fillRoundedRect(hX + 4, 18, hW * 0.45, hH * 0.32, 14);
        // ── Score section (left) ───────────────────────────────
        this.add.text(hX + 22, 28, 'SCORE', {
            fontFamily: Theme.fonts.body,
            fontSize: Theme.fontSize.xs,
            color: toCSS(Theme.colors.textLight),
            fontStyle: 'bold',
        }).setDepth(11);
        this.scoreText = this.add.text(hX + 22, 48, '0', {
            fontFamily: Theme.fonts.heading,
            fontSize: '30px',
            color: toCSS(Theme.colors.textDark),
            fontStyle: 'bold',
        }).setDepth(11);
        this.bestText = this.add.text(hX + 22, 88, 'BEST: 0', {
            fontFamily: Theme.fonts.body,
            fontSize: Theme.fontSize.xs,
            color: toCSS(Theme.colors.textLight),
            fontStyle: 'bold',
        }).setDepth(11);
        // Mutators row (small pills below best score)
        this.mutatorsText = this.add.text(hX + 22, 114, '', {
            fontFamily: Theme.fonts.body,
            fontSize: '12px',
            color: toCSS(Theme.colors.danger),
            fontStyle: 'bold',
        }).setDepth(11);
        // ── Era badge & Coins (center) ─────────────────────────
        const eraCenter = 332;
        const eraBadgeW = 164;
        const eraBadgeH = 44;
        const eraBadgeG = this.add.graphics().setDepth(11);
        eraBadgeG.fillStyle(Theme.colors.secondary, 1);
        eraBadgeG.fillRoundedRect(eraCenter - eraBadgeW / 2, 34, eraBadgeW, eraBadgeH, Theme.radius.pill);
        eraBadgeG.lineStyle(3, Theme.colors.secondaryDark, 1);
        eraBadgeG.strokeRoundedRect(eraCenter - eraBadgeW / 2, 34, eraBadgeW, eraBadgeH, Theme.radius.pill);
        this.eraText = this.add.text(eraCenter, 56, 'Era 1 · Forest', {
            fontFamily: Theme.fonts.heading,
            fontSize: Theme.fontSize.sm,
            color: toCSS(Theme.colors.white),
            fontStyle: 'bold',
            align: 'center',
        }).setOrigin(0.5).setDepth(12);
        // Coins (below era badge)
        this.coinsText = this.add.text(eraCenter, 98, 'COINS: 0', {
            fontFamily: Theme.fonts.heading,
            fontSize: Theme.fontSize.xs,
            color: toCSS(Theme.colors.accentDark),
            fontStyle: 'bold',
            align: 'center',
        }).setOrigin(0.5).setDepth(11);
        // ── Next Pet Box (right-center, distinct from pause!) ───
        const nextBoxW = 104;
        const nextBoxH = 114;
        const nextBoxX = 466;
        const nextBoxY = 28;
        const nextBoxG = this.add.graphics().setDepth(11);
        // Shadow
        nextBoxG.fillStyle(Theme.colors.shadowPink, 0.25);
        nextBoxG.fillRoundedRect(nextBoxX + 2, nextBoxY + 4, nextBoxW, nextBoxH, 16);
        // Body
        nextBoxG.fillStyle(Theme.colors.primaryLight, 0.95);
        nextBoxG.fillRoundedRect(nextBoxX, nextBoxY, nextBoxW, nextBoxH, 16);
        // Border
        nextBoxG.lineStyle(3, Theme.colors.primary, 0.9);
        nextBoxG.strokeRoundedRect(nextBoxX, nextBoxY, nextBoxW, nextBoxH, 16);
        this.add.text(nextBoxX + nextBoxW / 2, nextBoxY + 12, 'NEXT', {
            fontFamily: Theme.fonts.heading,
            fontSize: '13px',
            color: toCSS(Theme.colors.primaryDark),
            fontStyle: 'bold',
        }).setOrigin(0.5, 0).setDepth(12);
        const initialKey = this.eraTextureService.getTextureKey(1, 1, 'normal');
        const initialCfg = getTierConfig(1);
        this.nextPetSprite = this.add.sprite(nextBoxX + nextBoxW / 2, nextBoxY + 54, initialKey);
        this.nextPetSprite.setDisplaySize(Math.min(48, initialCfg.radius * 2), Math.min(48, initialCfg.radius * 2)).setDepth(12);
        this.nextPetLabel = this.add.text(nextBoxX + nextBoxW / 2, nextBoxY + 92, 'Egg', {
            fontFamily: Theme.fonts.body,
            fontSize: '12px',
            color: toCSS(Theme.colors.textMid),
            fontStyle: 'bold',
        }).setOrigin(0.5, 0).setDepth(12);
        // ── Pause Button (far right, circular with clear spacing) ──
        const pX = 640;
        const pY = 85;
        const pRad = 27;
        const pauseG = this.add.graphics().setDepth(11);
        // Shadow
        pauseG.fillStyle(Theme.colors.shadowPurple, 0.35);
        pauseG.fillCircle(pX + 2, pY + 4, pRad);
        // Fill
        pauseG.fillStyle(Theme.colors.secondary, 1);
        pauseG.fillCircle(pX, pY, pRad);
        pauseG.lineStyle(3, Theme.colors.secondaryDark, 1);
        pauseG.strokeCircle(pX, pY, pRad);
        // Sheen
        pauseG.fillStyle(0xFFFFFF, 0.35);
        pauseG.fillCircle(pX - 6, pY - 7, 10);
        // Lucide pause icon
        if (this.textures.exists('lucide_pause_white')) {
            this.add.image(pX, pY, 'lucide_pause_white').setDisplaySize(24, 24).setDepth(12);
        }
        else {
            pauseG.fillStyle(Theme.colors.white, 1);
            pauseG.fillRoundedRect(pX - 9, pY - 11, 6, 22, 2);
            pauseG.fillRoundedRect(pX + 3, pY - 11, 6, 22, 2);
        }
        const pauseHit = this.add.zone(pX, pY, 68, 68)
            .setInteractive({ useHandCursor: true })
            .setDepth(13);
        pauseHit.on('pointerdown', () => this.showPause());
        // ── Aim guide + current pet sprite ────────────────────
        this.aimGuideGraphics = this.add.graphics().setDepth(5);
        this.currentPetSprite = this.add.sprite(this.aimX, GameConfig.jar.spawnY, initialKey);
        this.currentPetSprite.setDisplaySize(initialCfg.radius * 2, initialCfg.radius * 2);
        this.currentPetSprite.setAlpha(0.88).setDepth(6);
    }
    getTotalWalletCoins() {
        return (this.saveManager.getSave().profile.coins ?? 0) + (this.runManager ? this.runManager.getCoins() : 0);
    }
    createBottomPanel() {
        const { width } = GameConfig.canvas;
        // ── 1. Mini Evolution Chain Strip (Tier 1 → 12) ───────
        const stripY = 1052;
        const stripW = width - 36; // 684px (x: 18..702)
        const stripH = 56;
        const stripRad = 22;
        const stripBg = this.add.graphics().setDepth(11);
        stripBg.fillStyle(Theme.colors.shadowPurple, 0.22);
        stripBg.fillRoundedRect(width / 2 - stripW / 2 + 2, stripY - stripH / 2 + 4, stripW, stripH, stripRad);
        stripBg.fillStyle(Theme.colors.white, 0.94);
        stripBg.fillRoundedRect(width / 2 - stripW / 2, stripY - stripH / 2, stripW, stripH, stripRad);
        stripBg.lineStyle(2.5, Theme.colors.primaryLight, 1);
        stripBg.strokeRoundedRect(width / 2 - stripW / 2, stripY - stripH / 2, stripW, stripH, stripRad);
        this.evolutionStripContainer = this.add.container(0, stripY).setDepth(12);
        // ── 2. Power-Ups Bar (3 Floofies-style Booster Cards) ─
        const barY = 1168;
        const cardW = 212;
        const cardH = 112;
        const gap = 24;
        const startX = width / 2 - cardW - gap; // 124, 360, 596
        const boosters = [
            {
                id: 'shake',
                label: 'Shake Jar',
                cost: 100,
                icon: 'lucide_shake_dark',
                bg: 0xFEF3C7,
                border: 0xF59E0B,
                shadow: Theme.colors.shadowGold,
                badgeBg: 0xFDE68A,
            },
            {
                id: 'pop',
                label: 'Pop Small',
                cost: 150,
                icon: 'lucide_pop_purple',
                bg: 0xF3E8FF,
                border: 0x8B5CF6,
                shadow: Theme.colors.shadowPurple,
                badgeBg: 0xE9D5FF,
            },
            {
                id: 'upgrade',
                label: 'Upgrade',
                cost: 200,
                icon: 'lucide_arrowup_green',
                bg: 0xD1FAE5,
                border: 0x10B981,
                shadow: Theme.colors.shadowGreen,
                badgeBg: 0xA7F3D0,
            },
        ];
        boosters.forEach((b, idx) => {
            const cx = startX + idx * (cardW + gap);
            const container = this.add.container(cx, barY).setDepth(12);
            const hW = cardW / 2;
            const hH = cardH / 2;
            const r = 22;
            // Claymorphism booster card
            const cardG = this.add.graphics();
            cardG.fillStyle(b.shadow, 0.34);
            cardG.fillRoundedRect(-hW + 2, -hH + 6, cardW, cardH, r);
            cardG.fillStyle(b.bg, 0.98);
            cardG.fillRoundedRect(-hW, -hH, cardW, cardH, r);
            cardG.lineStyle(3, b.border, 1);
            cardG.strokeRoundedRect(-hW, -hH, cardW, cardH, r);
            // Soft top sheen inset safely
            cardG.fillStyle(0xFFFFFF, 0.45);
            cardG.fillRoundedRect(-hW + 18, -hH + 5, cardW - 36, 10, 5);
            container.add(cardG);
            // Circular icon badge on left-upper area
            const iconCircle = this.add.graphics();
            iconCircle.fillStyle(b.badgeBg, 1);
            iconCircle.fillCircle(-58, -14, 22);
            iconCircle.lineStyle(2, b.border, 0.65);
            iconCircle.strokeCircle(-58, -14, 22);
            container.add(iconCircle);
            if (this.textures.exists(b.icon)) {
                const ic = this.add.image(-58, -14, b.icon).setDisplaySize(24, 24);
                container.add(ic);
            }
            // Booster title
            const titleTxt = this.add.text(-26, -14, b.label, {
                fontFamily: Theme.fonts.heading,
                fontSize: '19px',
                color: toCSS(Theme.colors.textDark),
                fontStyle: 'bold',
            }).setOrigin(0, 0.5);
            container.add(titleTxt);
            // Dynamic cost pill at bottom of card
            const pillG = this.add.graphics();
            container.add(pillG);
            const costTxt = this.add.text(0, 28, `${b.cost} Coins`, {
                fontFamily: Theme.fonts.heading,
                fontSize: '14px',
                color: toCSS(Theme.colors.textDark),
                fontStyle: 'bold',
            }).setOrigin(0.5);
            container.add(costTxt);
            this.powerUpCostTexts.push({ cost: b.cost, text: costTxt, pillG, x: 0, y: 28 });
            // Interactive hit zone
            const hit = this.add.zone(0, 0, cardW, cardH).setInteractive({ useHandCursor: true });
            container.add(hit);
            hit.on('pointerdown', () => {
                this.tweens.add({
                    targets: container,
                    scaleX: 0.93,
                    scaleY: 0.90,
                    duration: 80,
                    yoyo: true,
                    ease: 'Quad.easeOut',
                });
                this.handlePowerUpTap(b.id, b.cost);
            });
        });
    }
    refreshEvolutionStrip(era) {
        if (!this.evolutionStripContainer)
            return;
        this.evolutionStripContainer.removeAll(true);
        this.eraTextureService.generateEraTextures(era);
        const startX = 48;
        const endX = 672;
        const step = (endX - startX) / 11; // 12 items evenly spaced
        for (let t = 1; t <= 12; t++) {
            const px = startX + (t - 1) * step;
            const key = this.eraTextureService.getTextureKey(t, era, 'normal');
            const iconSize = Math.round(24 + ((t - 1) / 11) * 14); // 24px -> 38px growth progression
            const petImg = this.add.image(px, 0, key).setDisplaySize(iconSize, iconSize);
            this.evolutionStripContainer.add(petImg);
            if (t < 12) {
                const arrow = this.add.text(px + step / 2, 0, '›', {
                    fontFamily: Theme.fonts.heading,
                    fontSize: '15px',
                    color: '#C4B5FD',
                    fontStyle: 'bold',
                }).setOrigin(0.5);
                this.evolutionStripContainer.add(arrow);
            }
        }
    }
    refreshPowerUpCosts() {
        const walletCoins = this.saveManager.getSave().profile.coins;
        for (const item of this.powerUpCostTexts) {
            const canAfford = walletCoins >= item.cost;
            item.pillG.clear();
            const pillW = 138;
            const pillH = 26;
            item.pillG.fillStyle(canAfford ? Theme.colors.accent : Theme.colors.success, 1);
            item.pillG.fillRoundedRect(item.x - pillW / 2, item.y - pillH / 2, pillW, pillH, 13);
            item.pillG.lineStyle(1.5, canAfford ? Theme.colors.accentDark : Theme.colors.successDark, 0.85);
            item.pillG.strokeRoundedRect(item.x - pillW / 2, item.y - pillH / 2, pillW, pillH, 13);
            item.text.setText(canAfford ? `${item.cost} Coins` : 'Watch Ad · Free');
            item.text.setColor(canAfford ? toCSS(Theme.colors.textDark) : '#FFFFFF');
        }
    }
    async handlePowerUpTap(id, cost) {
        if (this.isPowerUpBusy || this.runManager.getState() === 'PAUSED' || this.runManager.getState() === 'GAME_OVER') {
            return;
        }
        // Pre-check validity before spending coins or showing ad
        if (id === 'shake' && this.activePets.size === 0) {
            this.showPowerUpToast('Drop pets first!', Theme.colors.secondary);
            return;
        }
        if (id === 'pop' && this.activePets.size === 0) {
            this.showPowerUpToast('Jar is empty!', Theme.colors.secondary);
            return;
        }
        if (id === 'upgrade' && this.runManager.getCurrentPet().tier >= 6) {
            this.showPowerUpToast('Already max booster tier!', Theme.colors.accentDark);
            return;
        }
        this.isPowerUpBusy = true;
        try {
            let authorized = false;
            if (this.saveManager.getSave().profile.coins >= cost) {
                authorized = this.saveManager.spendCoins(cost);
                if (authorized) {
                    this.saveManager.save();
                }
            }
            else {
                authorized = await ads.showRewarded(`powerup_${id}`, this.webAdHooks?.() || {});
                if (authorized) this.justWatchedRewarded = true;
            }
            if (!authorized) {
                this.isPowerUpBusy = false;
                return;
            }
            if (id === 'shake') {
                this.triggerShakeJar();
            }
            else if (id === 'pop') {
                this.triggerPopSmall();
            }
            else if (id === 'upgrade') {
                this.triggerUpgradePet();
            }
            this.coinsText.setText(`COINS: ${this.getTotalWalletCoins()}`);
            this.refreshPowerUpCosts();
            this.saveRunSnapshot();
        }
        finally {
            this.time.delayedCall(350, () => {
                this.isPowerUpBusy = false;
            });
        }
    }
    triggerShakeJar() {
        this.audioService.playCombo(2);
        this.hapticsService.medium();
        this.cameras.main.shake(260, 0.008);
        // Subtle visual jolt on the jar sprites
        const jarTargets = [this.jarBackImage, this.jarFrontImage].filter(Boolean);
        if (jarTargets.length > 0) {
            this.tweens.add({
                targets: jarTargets,
                x: '+=8',
                duration: 55,
                yoyo: true,
                repeat: 3,
                ease: 'Sine.easeInOut',
            });
        }
        // Apply lively safe impulse to all pets inside the jar
        for (const activePet of this.activePets.values()) {
            if (activePet.data.dead)
                continue;
            const vx = Phaser.Math.FloatBetween(-6.5, 6.5);
            const vy = Phaser.Math.FloatBetween(-8.5, -4.0);
            this.matter.body.setVelocity(activePet.body, { x: vx, y: vy });
        }
        this.showPowerUpToast('JAR SHAKEN!', Theme.colors.accentDark);
    }
    spawnBurstEffect(x, y, color, count) {
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
            const speed = 45 + Math.random() * 65;
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;
            this.spawnParticle(x, y, color, 4 + Math.random() * 3, vx, vy, 420);
            if (i < 5) {
                const tex = i % 2 === 0 ? 'particle_sparkle' : 'particle_star';
                this.spawnImageParticle(x, y, tex, vx * 1.15, vy * 1.15, 480, 0.45);
            }
        }
    }
    triggerPopSmall() {
        // Pick smallest-tier pet in jar (if tied, highest Y = closest to danger line!)
        let target = null;
        for (const activePet of this.activePets.values()) {
            if (activePet.data.dead)
                continue;
            if (!target ||
                activePet.data.tier < target.data.tier ||
                (activePet.data.tier === target.data.tier && activePet.sprite.y < target.sprite.y)) {
                target = activePet;
            }
        }
        if (!target)
            return;
        const px = target.sprite.x;
        const py = target.sprite.y;
        target.data.dead = true;
        this.activePets.delete(target.data.id);
        this.matter.world.remove(target.body);
        target.sprite.destroy();
        if (target.badgeText) {
            target.badgeText.destroy();
        }
        this.audioService.playMerge(3);
        this.hapticsService.medium();
        this.spawnBurstEffect(px, py, Theme.colors.secondary, 12);
        this.showPowerUpToast('SMALL PET POPPED!', Theme.colors.secondary);
    }
    triggerUpgradePet() {
        const upgraded = this.runManager.upgradeCurrentPet();
        if (!upgraded)
            return;
        this.updateCurrentPetVisual();
        this.audioService.playCoin();
        this.hapticsService.light();
        this.spawnBurstEffect(this.aimX, GameConfig.jar.spawnY, Theme.colors.accent, 10);
        // Pop animation on upgraded pet sprite
        this.currentPetSprite.setScale(this.currentPetSprite.scaleX * 1.25, this.currentPetSprite.scaleY * 1.25);
        const tierCfg = getTierConfig(upgraded.tier, this.runManager.getCurrentEra());
        this.tweens.add({
            targets: this.currentPetSprite,
            displayWidth: tierCfg.radius * 2,
            displayHeight: tierCfg.radius * 2,
            duration: 260,
            ease: 'Back.easeOut',
        });
        this.showPowerUpToast(`UPGRADED TO ${tierCfg.name.toUpperCase()}!`, Theme.colors.successDark);
    }
    showPowerUpToast(message, colorNum) {
        const { width } = GameConfig.canvas;
        const toast = this.add.text(width / 2, 540, message, {
            fontFamily: Theme.fonts.heading,
            fontSize: '28px',
            color: '#FFFFFF',
            stroke: toCSS(colorNum),
            strokeThickness: 7,
            fontStyle: 'bold',
        }).setOrigin(0.5).setDepth(90);
        this.tweens.add({
            targets: toast,
            y: 470,
            alpha: 0,
            scaleX: 1.08,
            scaleY: 1.08,
            duration: 1050,
            ease: 'Cubic.easeOut',
            onComplete: () => toast.destroy(),
        });
    }
    setupInput() {
        this.input.on('pointerdown', (pointer, currentlyOver) => {
            if (!this.runManager.canDrop())
                return;
            // Ignore taps on top HUD header, bottom evolution strip / power-up bar, or interactive UI zones
            if (pointer.y < 166 || pointer.y > 1015 || currentlyOver.length > 0)
                return;
            this.isPointerDown = true;
            this.updateAimX(pointer.x);
        });
        this.input.on('pointermove', (pointer) => {
            if (this.isPointerDown && this.runManager.canDrop()) {
                this.updateAimX(pointer.x);
            }
        });
        this.input.on('pointerup', () => {
            if (this.isPointerDown && this.runManager.canDrop()) {
                this.dropCurrentPet();
            }
            this.isPointerDown = false;
        });
    }
    updateAimX(pointerX) {
        const jar = GameConfig.jar;
        const currentItem = this.runManager.getCurrentPet();
        const era = this.runManager.getCurrentEra();
        const tierConfig = getTierConfig(currentItem.tier, era);
        const radius = tierConfig.radius;
        // Full wall-to-wall clamp across the entire jar width (respecting M9 Tilted Jar narrowing)
        const minX = jar.leftWallX + radius + 4;
        const maxX = this.getEffectiveRightWallX() - radius - 4;
        this.aimX = Phaser.Math.Clamp(pointerX, minX, maxX);
        this.currentPetSprite.setX(this.aimX);
        this.aimGuideGraphics.clear();
        const jarSpawnY = jar.spawnY + radius;
        const startY = jarSpawnY + 8;
        let landingY = jar.floorY - radius;
        // Dynamically calculate exact contact point with pets stacked in the jar
        for (const activePet of this.activePets.values()) {
            if (activePet.data.dead)
                continue;
            const otherX = activePet.sprite.x;
            const otherY = activePet.sprite.y;
            const otherRadius = activePet.radius;
            const combinedR = radius + otherRadius;
            const dx = Math.abs(otherX - this.aimX);
            if (dx < combinedR && otherY > jarSpawnY + otherRadius) {
                const dy = Math.sqrt(Math.max(0, combinedR * combinedR - dx * dx));
                const contactY = otherY - dy;
                if (contactY >= startY && contactY < landingY) {
                    landingY = contactY;
                }
            }
        }
        // Full-length crisp guide dots from pet down to landing spot
        const dotSpacing = 22;
        const totalDist = Math.max(0, landingY - startY);
        const numDots = Math.floor(totalDist / dotSpacing);
        for (let d = 1; d <= numDots; d++) {
            const dotY = startY + d * dotSpacing;
            this.aimGuideGraphics.fillStyle(Theme.colors.primary, 0.72);
            this.aimGuideGraphics.fillCircle(this.aimX, dotY, 3.5);
        }
    }
    dropCurrentPet() {
        if (this.tutorialHandContainer) {
            this.tutorialHandContainer.destroy();
            this.tutorialHandContainer = undefined;
            this.saveManager.getSave().tutorialDone = true;
            this.saveManager.save();
            const runTimeS = Math.floor((Date.now() - this.runStartTime) / 1000);
            analytics.logEvent(AnalyticsEventNames.TUTORIAL_COMPLETE, { time_s: runTimeS });
        }
        const jarTiers = Array.from(this.activePets.values()).map((p) => p.data.tier);
        const item = this.runManager.startDrop(jarTiers);
        this.audioService.playDrop();
        const spawned = this.spawnPhysicsPet(item.tier, this.aimX, GameConfig.jar.spawnY, 0, 1.5, item.isShiny, item.mutation);
        // M8 Frozen drop: freeze newly dropped pet briefly before releasing gravity
        const eraNow = this.runManager.getCurrentEra();
        const activeMutIds = MutatorSystem.getActiveMutatorIds(eraNow, this.runManager.getRunOptions());
        if (activeMutIds.includes('M8') && spawned?.body && spawned?.sprite) {
            this.matter.body.setStatic(spawned.body, true);
            spawned.sprite.setTint(0x93C5FD);
            this.time.delayedCall(600, () => {
                if (!spawned.data.dead && this.activePets.has(spawned.data.id)) {
                    this.matter.body.setStatic(spawned.body, false);
                    this.matter.body.setVelocity(spawned.body, { x: 0, y: 1.5 });
                    spawned.sprite.clearTint();
                }
            });
        }
        const dropBaseX = this.currentPetSprite.scaleX;
        const dropBaseY = this.currentPetSprite.scaleY;
        this.tweens.add({
            targets: this.currentPetSprite,
            scaleY: dropBaseY * 0.78,
            scaleX: dropBaseX * 1.22,
            duration: 100,
            yoyo: true,
            onComplete: () => {
                this.updateCurrentPetVisual();
                this.updateNextPetVisual();
            }
        });
        this.aimGuideGraphics.clear();
    }
    spawnPhysicsPet(tier, x, y, vx = 0, vy = 0, isShiny = false, mutation = null) {
        const currentEra = this.runManager.getCurrentEra();
        const tierConfig = getTierConfig(tier, currentEra);
        const radius = tierConfig.radius;
        const bodyRadius = radius * GameConfig.physics.bodyRadiusRatio;
        this.petCounter++;
        const id = `pet_${this.petCounter}_${Date.now()}`;
        const textureKey = this.eraTextureService.getTextureKey(tier, currentEra, 'normal');
        // M7 Sticky Pet: high friction
        const friction = mutation === 'sticky' ? 0.9 : GameConfig.physics.friction;
        const frictionStatic = mutation === 'sticky' ? 0.95 : GameConfig.physics.frictionStatic;
        const body = this.matter.add.circle(x, y, bodyRadius, {
            restitution: GameConfig.physics.restitution,
            friction,
            frictionStatic,
            frictionAir: GameConfig.physics.frictionAir,
            density: GameConfig.physics.density,
            label: id
        });
        this.matter.body.setVelocity(body, { x: vx, y: vy });
        const sprite = this.add.sprite(x, y, textureKey);
        sprite.setDisplaySize(radius * 2, radius * 2);
        let badgeText;
        if (mutation) {
            const badgeLabel = mutation === 'lucky' ? 'LUCKY' : mutation === 'bomb' ? 'BOMB' : mutation === 'wild' ? 'WILD' : 'STICKY';
            badgeText = this.add.text(x, y - radius * 0.72, badgeLabel, {
                fontFamily: 'Fredoka, sans-serif',
                fontSize: `${Math.max(10, Math.round(radius * 0.32))}px`,
                color: '#FFFFFF',
                backgroundColor: mutation === 'lucky' ? '#F59F00' : mutation === 'bomb' ? '#E03131' : mutation === 'wild' ? '#7048E8' : '#D9480F',
                padding: { x: 4, y: 2 },
                fontStyle: 'bold'
            }).setOrigin(0.5).setDepth(20);
        }
        const petData = {
            id,
            tier,
            x,
            y,
            vx,
            vy,
            isShiny,
            mutation,
            dead: false,
            createdAt: this.time.now
        };
        const activePet = {
            data: petData,
            radius,
            body,
            sprite,
            faceState: PetFaceSystem.createInitialState(this.time.now),
            hasLanded: false,
            badgeText
        };
        this.activePets.set(id, activePet);
        // Unlock in collection and track in daily goals
        CollectionSystem.unlockPet(this.saveManager.getSave().collection, currentEra, tier, isShiny);
        GoalsSystem.onPetCreated(this.saveManager.getSave().goals, tier);
        return activePet;
    }
    setupPhysicsCollisions() {
        this.matter.world.on('collisionstart', (event) => {
            const pairs = event.pairs;
            for (const pair of pairs) {
                const bodyA = pair.bodyA;
                const bodyB = pair.bodyB;
                // Check impact for squash & stretch on landing
                this.checkDropLandingImpact(bodyA, bodyB);
                const petA = this.activePets.get(bodyA.label);
                const petB = this.activePets.get(bodyB.label);
                if (petA && petB) {
                    petA.data.x = bodyA.position.x;
                    petA.data.y = bodyA.position.y;
                    petA.data.vx = bodyA.velocity.x;
                    petA.data.vy = bodyA.velocity.y;
                    petB.data.x = bodyB.position.x;
                    petB.data.y = bodyB.position.y;
                    petB.data.vx = bodyB.velocity.x;
                    petB.data.vy = bodyB.velocity.y;
                    this.mergeSystem.handleCollision(petA.data, petB.data);
                }
            }
        });
    }
    checkDropLandingImpact(bodyA, bodyB) {
        const petA = this.activePets.get(bodyA.label);
        const petB = this.activePets.get(bodyB.label);
        const checkPet = (pet, otherBody) => {
            if (!pet || pet.hasLanded)
                return;
            const speed = Math.sqrt(pet.body.velocity.x ** 2 + pet.body.velocity.y ** 2);
            if (speed > 2.5 || otherBody.label === 'jar_floor') {
                pet.hasLanded = true;
                this.audioService.playLand();
                this.triggerSquashAndStretch(pet.sprite);
                // M2 Bomb Pet: on first contact it pops neighbors within radius 90 px
                if (pet.data.mutation === 'bomb') {
                    this.handleBombExplosion(pet);
                }
            }
        };
        checkPet(petA, bodyB);
        checkPet(petB, bodyA);
    }
    triggerSquashAndStretch(sprite) {
        if (this.tweens.isTweening(sprite))
            return;
        const baseX = sprite.scaleX;
        const baseY = sprite.scaleY;
        this.tweens.add({
            targets: sprite,
            scaleX: baseX * 1.18,
            scaleY: baseY * 0.84,
            duration: 80,
            yoyo: true,
            ease: 'Quad.easeOut'
        });
    }
    handleBombExplosion(bombPet) {
        if (bombPet.data.dead)
            return;
        bombPet.data.dead = true;
        const allData = Array.from(this.activePets.values()).map((p) => p.data);
        const victims = MergeSystem.evaluateBombExplosion(bombPet.data, allData, 90);
        this.audioService.playLand();
        this.cameras.main.shake(180, 0.012);
        this.hapticsService.heavy();
        this.showToast('BOOM! BOMB POP!');
        const colors = [0xff5722, 0xff9800, 0xffeb3b, 0xffffff];
        for (let i = 0; i < 20; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 60 + Math.random() * 80;
            this.spawnParticle(bombPet.data.x, bombPet.data.y, colors[i % colors.length], 5, Math.cos(angle) * speed, Math.sin(angle) * speed, 500);
            // Preloaded smoke particle asset (Section 23)
            if (i < 8) {
                this.spawnImageParticle(bombPet.data.x, bombPet.data.y, 'particle_smoke', Math.cos(angle) * (speed * 0.7), Math.sin(angle) * (speed * 0.7), 600, 0.6);
            }
        }
        for (const v of victims) {
            const victimPet = this.activePets.get(v.id);
            if (victimPet) {
                this.playMergeJuice(victimPet.data.x, victimPet.data.y, victimPet.data.tier);
                const scoreAwarded = (victimPet.data.tier * (victimPet.data.tier + 1)) / 2;
                this.runManager.addCleanseScore(scoreAwarded);
                this.matter.world.remove(victimPet.body);
                victimPet.sprite.destroy();
                if (victimPet.badgeText)
                    victimPet.badgeText.destroy();
                this.activePets.delete(v.id);
            }
        }
        this.matter.world.remove(bombPet.body);
        bombPet.sprite.destroy();
        if (bombPet.badgeText)
            bombPet.badgeText.destroy();
        this.activePets.delete(bombPet.data.id);
    }
    showToast(message) {
        const toast = this.add.text(360, 200, message, {
            fontFamily: 'Fredoka, sans-serif',
            fontSize: '22px',
            color: '#FFFFFF',
            backgroundColor: '#7A4B8F',
            padding: { x: 18, y: 10 }
        }).setOrigin(0.5).setDepth(80);
        this.tweens.add({
            targets: toast,
            y: 170,
            alpha: 0,
            delay: 1500,
            duration: 500,
            onComplete: () => toast.destroy()
        });
    }
    updateMutatorsDisplay() {
        const active = this.runManager.getActiveMutators();
        if (active.length > 0) {
            const names = active.map((m) => m.id).join(' ');
            this.mutatorsText.setText(`[${names}]`);
        }
        else {
            this.mutatorsText.setText('');
        }
    }
    updateCurrentPetVisual() {
        const item = this.runManager.getCurrentPet();
        const era = this.runManager.getCurrentEra();
        const cfg = getTierConfig(item.tier, era);
        const textureKey = this.eraTextureService.getTextureKey(item.tier, era, 'normal');
        this.currentPetSprite.setTexture(textureKey);
        this.currentPetSprite.setDisplaySize(cfg.radius * 2, cfg.radius * 2);
        this.updateAimX(this.aimX);
    }
    updateNextPetVisual() {
        const item = this.runManager.getNextPet();
        const era = this.runManager.getCurrentEra();
        const cfg = getTierConfig(item.tier, era);
        const textureKey = this.eraTextureService.getTextureKey(item.tier, era, 'normal');
        this.nextPetSprite.setTexture(textureKey);
        const previewScale = Math.min(1, 48 / (cfg.radius * 2));
        this.nextPetSprite.setDisplaySize(cfg.radius * 2 * previewScale, cfg.radius * 2 * previewScale);
        this.nextPetLabel.setText(cfg.name);
    }
    // Pooled Particle System (Section 15.6)
    spawnParticle(x, y, color, size, vx, vy, lifeMs) {
        if (this.reducedEffects && this.liveParticles.length > 50)
            return;
        if (this.liveParticles.length >= this.MAX_LIVE_PARTICLES)
            return;
        let particle = this.particlePool.pop();
        if (!particle) {
            particle = this.add.circle(x, y, size, color);
        }
        else {
            particle.setPosition(x, y);
            particle.setRadius(size);
            particle.setFillStyle(color);
            particle.setAlpha(1);
            particle.setScale(1);
            particle.setVisible(true);
        }
        this.liveParticles.push(particle);
        this.tweens.add({
            targets: particle,
            x: x + vx,
            y: y + vy,
            alpha: 0,
            scale: 0.3,
            duration: lifeMs,
            ease: 'Cubic.easeOut',
            onComplete: () => {
                const idx = this.liveParticles.indexOf(particle);
                if (idx !== -1) {
                    this.liveParticles.splice(idx, 1);
                }
                particle.setVisible(false);
                this.particlePool.push(particle);
            }
        });
    }
    spawnImageParticle(x, y, textureKey, vx, vy, lifeMs = 500, startScale = 0.5) {
        if (this.reducedEffects)
            return;
        if (!this.textures.exists(textureKey))
            return;
        const img = this.add.image(x, y, textureKey);
        img.setScale(startScale);
        img.setDepth(15);
        this.tweens.add({
            targets: img,
            x: x + vx,
            y: y + vy,
            alpha: 0,
            scale: 0.1,
            angle: (Math.random() - 0.5) * 180,
            duration: lifeMs,
            ease: 'Cubic.easeOut',
            onComplete: () => img.destroy()
        });
    }
    playMergeJuice(x, y, tier) {
        // Pop ring
        const ring = this.add.image(x, y, 'pop_ring');
        ring.setScale(0.5);
        ring.setAlpha(1);
        this.tweens.add({
            targets: ring,
            scale: 1.6,
            alpha: 0,
            duration: 350,
            ease: 'Cubic.easeOut',
            onComplete: () => ring.destroy()
        });
        // Particle burst (8 sparkles & stars using preloaded particle assets)
        const particleColors = [0xffd700, 0xffeb3b, 0xff80ab, 0x00e676, 0x00b0ff];
        for (let i = 0; i < 8; i++) {
            const angle = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.4;
            const speed = 40 + Math.random() * 50;
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;
            const color = particleColors[i % particleColors.length];
            this.spawnParticle(x, y, color, 4 + Math.random() * 3, vx, vy, 400);
            // Preloaded particle assets (sparkle and star)
            if (i < 4) {
                const tex = i % 2 === 0 ? 'particle_sparkle' : 'particle_star';
                this.spawnImageParticle(x, y, tex, vx * 1.2, vy * 1.2, 450, 0.45);
            }
        }
        // Sound with rising pitch
        this.audioService.playMerge(tier);
        this.hapticsService.light();
        // Big merge juice (tier 8+)
        if (tier >= 8) {
            this.cameras.main.shake(140, 0.007);
            this.hapticsService.medium();
        }
        // Score popup
        const scoreVal = (tier * (tier + 1)) / 2;
        const txt = this.add.text(x, y - 20, `+${scoreVal}`, {
            fontFamily: 'Fredoka, sans-serif',
            fontSize: '24px',
            color: '#FFD43B',
            stroke: '#7A4B8F',
            strokeThickness: 3
        }).setOrigin(0.5);
        this.tweens.add({
            targets: txt,
            y: y - 60,
            alpha: 0,
            duration: 600,
            onComplete: () => txt.destroy()
        });
    }
    showComboPopup(x, y, combo) {
        if (combo <= 1)
            return;
        this.audioService.playCombo(combo);
        const comboText = this.add.text(x, y - 40, `Combo x${combo}!`, {
            fontFamily: 'Fredoka, sans-serif',
            fontSize: `${22 + combo * 4}px`,
            color: '#FF6B81',
            stroke: '#FFFFFF',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({
            targets: comboText,
            y: y - 90,
            scale: 1.25,
            alpha: 0,
            duration: 700,
            onComplete: () => comboText.destroy()
        });
    }
    handleAscension(parentAId, parentBId) {
        this.runManager.setState('ASCENDING');
        const parentA = this.activePets.get(parentAId);
        const parentB = this.activePets.get(parentBId);
        // Audio & Haptics
        this.audioService.playAscension();
        this.hapticsService.heavy();
        // Camera light flash & slow-motion 0.4s
        this.cameras.main.flash(400, 255, 255, 255);
        // Confetti burst (30 particles)
        const confettiColors = [0xffd700, 0xff4081, 0x00e676, 0x00b0ff, 0x7c4dff];
        for (let i = 0; i < 30; i++) {
            const angle = (Math.PI * 2 * i) / 30;
            const speed = 70 + Math.random() * 90;
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;
            const color = confettiColors[i % confettiColors.length];
            this.spawnParticle(360, 500, color, 6, vx, vy, 1000);
            // Preloaded star and sparkle particle assets (Section 23)
            if (i < 15) {
                const pKey = i % 2 === 0 ? 'particle_star' : 'particle_sparkle';
                this.spawnImageParticle(360, 500, pKey, vx * 1.3, vy * 1.3, 1000, 0.7);
            }
        }
        const targets = [];
        if (parentA) {
            this.matter.world.remove(parentA.body);
            targets.push(parentA.sprite);
        }
        if (parentB) {
            this.matter.world.remove(parentB.body);
            targets.push(parentB.sprite);
        }
        if (targets.length > 0) {
            this.tweens.add({
                targets,
                y: '-=120',
                alpha: 0,
                scale: 1.4,
                duration: 1200,
                ease: 'Cubic.easeOut',
                onComplete: () => {
                    targets.forEach((t) => t.destroy());
                    this.activePets.delete(parentAId);
                    this.activePets.delete(parentBId);
                }
            });
        }
        const ascension = this.runManager.triggerAscension();
        const newEra = ascension.newEra;
        GoalsSystem.onEraReached(this.saveManager.getSave().goals, newEra);
        const runTimeS = Math.floor((Date.now() - this.runStartTime) / 1000);
        analytics.logEvent(AnalyticsEventNames.ASCENSION, {
            era_new: newEra,
            run_time_s: runTimeS,
            score: this.runManager.getScore()
        });
        this.saveRunSnapshot();
        this.eraTextureService.generateEraTextures(newEra);
        this.eraText.setText(`Era ${newEra}: ${ascension.skin.name}`);
        this.coinsText.setText(`COINS: ${this.getTotalWalletCoins()}`);
        this.refreshPowerUpCosts();
        this.updateBackgroundTheme(newEra);
        this.updateMutatorsDisplay();
        this.syncTiltedJar(newEra);
        this.matter.world.setGravity(0, MutatorSystem.getGravityY(newEra, this.runManager.getRunOptions()));
        const activeMutators = this.runManager.getActiveMutators();
        if (activeMutators.length > 0) {
            const topMutator = activeMutators[activeMutators.length - 1];
            this.showToast(`${topMutator.name} active!`);
        }
        // Cleanse tier 1-4
        let totalCleanseScore = 0;
        const toCleanse = [];
        for (const [id, pet] of this.activePets.entries()) {
            if (id === parentAId || id === parentBId)
                continue;
            if (pet.data.tier <= 4) {
                toCleanse.push(id);
                const cleanseScore = EraSystem.calculateCleanseScore(pet.data.tier);
                totalCleanseScore += cleanseScore;
            }
        }
        this.runManager.addCleanseScore(totalCleanseScore);
        toCleanse.forEach((id, idx) => {
            const pet = this.activePets.get(id);
            if (pet) {
                this.time.delayedCall(idx * 60, () => {
                    this.playMergeJuice(pet.data.x, pet.data.y, pet.data.tier);
                    this.matter.world.remove(pet.body);
                    pet.sprite.destroy();
                    if (pet.badgeText)
                        pet.badgeText.destroy();
                    this.activePets.delete(id);
                });
            }
        });
        // Reskin remaining pets
        for (const [, pet] of this.activePets.entries()) {
            if (pet.data.tier > 4 && pet.data.id !== parentAId && pet.data.id !== parentBId) {
                const newTextureKey = this.eraTextureService.getTextureKey(pet.data.tier, newEra, pet.faceState.expression);
                pet.sprite.setTexture(newTextureKey);
            }
        }
        // Celebration Banner
        const bannerContainer = this.add.container(360, 520);
        bannerContainer.setDepth(90);
        const bannerBg = this.add.graphics();
        bannerBg.fillStyle(0x7a4b8f, 0.95);
        bannerBg.fillRoundedRect(-280, -70, 560, 140, 24);
        bannerBg.lineStyle(4, 0xffd43b, 1);
        bannerBg.strokeRoundedRect(-280, -70, 560, 140, 24);
        bannerContainer.add(bannerBg);
        const bannerTitle = this.add.text(0, -32, 'ASCENSION!', {
            fontFamily: 'Fredoka, sans-serif',
            fontSize: '36px',
            color: '#FFD43B',
            fontStyle: 'bold'
        }).setOrigin(0.5);
        bannerContainer.add(bannerTitle);
        const bannerDesc = this.add.text(0, 18, `Era ${newEra}: ${ascension.skin.name}`, {
            fontFamily: 'Fredoka, sans-serif',
            fontSize: '24px',
            color: '#FFFFFF',
            fontStyle: '600'
        }).setOrigin(0.5);
        bannerContainer.add(bannerDesc);
        bannerContainer.setScale(0);
        this.tweens.add({
            targets: bannerContainer,
            scale: 1,
            duration: 350,
            ease: 'Back.easeOut',
            onComplete: () => {
                this.time.delayedCall(1200, () => {
                    this.tweens.add({
                        targets: bannerContainer,
                        scale: 0,
                        alpha: 0,
                        duration: 300,
                        onComplete: () => bannerContainer.destroy()
                    });
                    this.runManager.setState('READY');
                    this.updateCurrentPetVisual();
                    this.updateNextPetVisual();
                });
            }
        });
    }
    createGameOverDialog() {
        const { width, height } = GameConfig.canvas;
        this.gameOverContainer = this.add.container(0, 0);
        this.gameOverContainer.setDepth(100);
        this.gameOverContainer.setVisible(false);
        // ── Full-screen overlay ───────────────────────────────
        const overlay = this.add.graphics();
        overlay.fillStyle(Theme.colors.overlay, 0.78);
        overlay.fillRect(0, 0, width, height);
        this.gameOverContainer.add(overlay);
        // ── Main card (Claymorphism) ──────────────────────────
        const cardX = 60;
        const cardY = 290;
        const cardW = 600;
        const cardH = 600;
        const card = this.add.graphics();
        // Shadow
        card.fillStyle(Theme.colors.shadowPink, 0.45);
        card.fillRoundedRect(cardX + 4, cardY + 10, cardW, cardH, Theme.radius.xl);
        // Body
        card.fillStyle(Theme.colors.white, 1);
        card.fillRoundedRect(cardX, cardY, cardW, cardH, Theme.radius.xl);
        // Border
        card.lineStyle(Theme.borderWidth, Theme.colors.primary, 1);
        card.strokeRoundedRect(cardX, cardY, cardW, cardH, Theme.radius.xl);
        // Top sheen
        card.fillStyle(0xFFFFFF, 0.5);
        card.fillRoundedRect(cardX + 5, cardY + 5, cardW * 0.5, cardH * 0.22, { tl: 32, tr: 20, bl: 4, br: 4 });
        // Top accent stripe
        card.fillStyle(Theme.colors.primary, 1);
        card.fillRoundedRect(cardX, cardY, cardW, 72, { tl: Theme.radius.xl, tr: Theme.radius.xl, bl: 0, br: 0 });
        this.gameOverContainer.add(card);
        // ── Title ─────────────────────────────────────────────
        const title = this.add.text(width / 2, cardY + 36, 'GAME OVER', {
            fontFamily: Theme.fonts.heading,
            fontSize: Theme.fontSize.xl,
            color: toCSS(Theme.colors.white),
            fontStyle: 'bold',
        }).setOrigin(0.5);
        this.gameOverContainer.add(title);
        // Trophy icon circle
        const trophyG = this.add.graphics();
        trophyG.fillStyle(Theme.colors.accent, 1);
        trophyG.fillCircle(width / 2, cardY + 148, 54);
        trophyG.lineStyle(4, Theme.colors.accentDark, 1);
        trophyG.strokeCircle(width / 2, cardY + 148, 54);
        this.gameOverContainer.add(trophyG);
        if (this.textures.exists('lucide_trophy_white')) {
            const trophyImg = this.add.image(width / 2, cardY + 148, 'lucide_trophy_white')
                .setDisplaySize(52, 52);
            this.gameOverContainer.add(trophyImg);
        }
        else {
            const trophyText = this.add.text(width / 2, cardY + 148, 'WIN', {
                fontFamily: Theme.fonts.heading,
                fontSize: '24px',
                color: '#FFFFFF',
                fontStyle: 'bold',
            }).setOrigin(0.5);
            this.gameOverContainer.add(trophyText);
        }
        // ── Score labels ──────────────────────────────────────
        const finalScoreLabel = this.add.text(width / 2, cardY + 230, '', {
            fontFamily: Theme.fonts.heading,
            fontSize: Theme.fontSize.xl,
            color: toCSS(Theme.colors.textDark),
            fontStyle: 'bold',
        }).setOrigin(0.5);
        finalScoreLabel.setName('finalScore');
        this.gameOverContainer.add(finalScoreLabel);
        const bestScoreLabel = this.add.text(width / 2, cardY + 285, '', {
            fontFamily: Theme.fonts.body,
            fontSize: Theme.fontSize.md,
            color: toCSS(Theme.colors.textLight),
            fontStyle: 'bold',
        }).setOrigin(0.5);
        bestScoreLabel.setName('bestScore');
        this.gameOverContainer.add(bestScoreLabel);
        // Earned coins row
        const coinsBg = this.add.graphics();
        coinsBg.fillStyle(Theme.colors.accentLight, 1);
        coinsBg.fillRoundedRect(width / 2 - 150, cardY + 316, 300, 48, 24);
        coinsBg.lineStyle(2, Theme.colors.accentDark, 0.6);
        coinsBg.strokeRoundedRect(width / 2 - 150, cardY + 316, 300, 48, 24);
        this.gameOverContainer.add(coinsBg);
        const coinsEarnedLabel = this.add.text(width / 2, cardY + 340, '', {
            fontFamily: Theme.fonts.heading,
            fontSize: Theme.fontSize.sm,
            color: toCSS(Theme.colors.accentDark),
            fontStyle: 'bold',
        }).setOrigin(0.5);
        coinsEarnedLabel.setName('coinsEarned');
        this.gameOverContainer.add(coinsEarnedLabel);
        // ── Play Again Button (Gold CTA) ──────────────────────
        const playAgainBtn = new Button(this, {
            x: width / 2,
            y: cardY + 440,
            width: 420,
            height: 72,
            text: 'PLAY AGAIN',
            icon: 'lucide_refresh_dark',
            variant: 'gold',
            fontSize: Theme.fontSize.lg,
            radius: Theme.radius.xl,
            onClick: () => this.restartGame(),
        });
        this.gameOverContainer.add(playAgainBtn);
        // ── Home Button (ghost) ───────────────────────────────
        const homeBtn = new Button(this, {
            x: width / 2,
            y: cardY + 536,
            width: 420,
            height: 58,
            text: 'Home',
            icon: 'lucide_home_pink',
            variant: 'ghost',
            fontSize: Theme.fontSize.md,
            radius: 29,
            onClick: () => this.scene.start('HomeScene'),
        });
        this.gameOverContainer.add(homeBtn);
    }
    createPauseDialog() {
        const { width, height } = GameConfig.canvas;
        this.pauseContainer = this.add.container(0, 0);
        this.pauseContainer.setDepth(100);
        this.pauseContainer.setVisible(false);
        // Overlay
        const overlay = this.add.graphics();
        overlay.fillStyle(Theme.colors.overlay, 0.72);
        overlay.fillRect(0, 0, width, height);
        this.pauseContainer.add(overlay);
        // Panel — purple variant
        const panel = new Panel(this, {
            x: width / 2,
            y: height / 2,
            width: 560,
            height: 610,
            variant: 'purple',
            title: 'Paused',
        });
        this.pauseContainer.add(panel);
        const centerY = height / 2;
        // Resume (success/green)
        const resumeBtn = new Button(this, {
            x: width / 2,
            y: centerY - 110,
            width: 400,
            height: 70,
            text: 'Resume',
            icon: 'lucide_play_white',
            variant: 'success',
            fontSize: Theme.fontSize.lg,
            radius: Theme.radius.xl,
            onClick: () => this.hidePause(),
        });
        this.pauseContainer.add(resumeBtn);
        // Restart (primary/pink)
        const restartBtn = new Button(this, {
            x: width / 2,
            y: centerY - 10,
            width: 400,
            height: 60,
            text: 'Restart',
            icon: 'lucide_refresh_white',
            variant: 'primary',
            fontSize: Theme.fontSize.md,
            radius: Theme.radius.lg,
            onClick: () => { this.hidePause(); this.restartGame(); },
        });
        this.pauseContainer.add(restartBtn);
        // Settings (purple)
        const settingsBtn = new Button(this, {
            x: width / 2,
            y: centerY + 76,
            width: 400,
            height: 60,
            text: 'Settings',
            icon: 'lucide_settings_white',
            variant: 'purple',
            fontSize: Theme.fontSize.md,
            radius: Theme.radius.lg,
            onClick: () => this.scene.start('SettingsScene', { returnTo: 'GameScene' }),
        });
        this.pauseContainer.add(settingsBtn);
        // Home (ghost)
        const homeBtn = new Button(this, {
            x: width / 2,
            y: centerY + 164,
            width: 400,
            height: 58,
            text: 'Home',
            icon: 'lucide_home_pink',
            variant: 'ghost',
            fontSize: Theme.fontSize.md,
            radius: 29,
            onClick: () => this.scene.start('HomeScene'),
        });
        this.pauseContainer.add(homeBtn);
    }
    showPause() {
        if (this.runManager.getState() === 'GAME_OVER')
            return;
        this.matter.world.pause();
        this.runManager.pause();
        this.saveRunSnapshot();
        this.pauseContainer.setVisible(true);
    }
    hidePause() {
        this.pauseContainer.setVisible(false);
        this.runManager.resume();
        this.matter.world.resume();
    }
    createReviveDialog() {
        const { width, height } = GameConfig.canvas;
        this.reviveContainer = this.add.container(0, 0);
        this.reviveContainer.setDepth(105);
        this.reviveContainer.setVisible(false);
        // Overlay
        const overlay = this.add.graphics();
        overlay.fillStyle(Theme.colors.overlay, 0.78);
        overlay.fillRect(0, 0, width, height);
        this.reviveContainer.add(overlay);
        // Card
        const cardX = 60;
        const cardY = 320;
        const cardW = 600;
        const cardH = 540;
        const card = this.add.graphics();
        card.fillStyle(Theme.colors.shadowPurple, 0.4);
        card.fillRoundedRect(cardX + 4, cardY + 10, cardW, cardH, Theme.radius.xl);
        card.fillStyle(Theme.colors.white, 1);
        card.fillRoundedRect(cardX, cardY, cardW, cardH, Theme.radius.xl);
        card.lineStyle(Theme.borderWidth, Theme.colors.secondary, 1);
        card.strokeRoundedRect(cardX, cardY, cardW, cardH, Theme.radius.xl);
        card.fillStyle(Theme.colors.secondary, 1);
        card.fillRoundedRect(cardX, cardY, cardW, 72, { tl: Theme.radius.xl, tr: Theme.radius.xl, bl: 0, br: 0 });
        this.reviveContainer.add(card);
        // Title
        const title = this.add.text(width / 2, cardY + 36, 'Revive?', {
            fontFamily: Theme.fonts.heading,
            fontSize: Theme.fontSize.xl,
            color: toCSS(Theme.colors.white),
            fontStyle: 'bold',
        }).setOrigin(0.5);
        this.reviveContainer.add(title);
        // Heart icon
        const heartG = this.add.graphics();
        heartG.fillStyle(Theme.colors.danger, 1);
        heartG.fillCircle(width / 2, cardY + 160, 52);
        heartG.lineStyle(4, Theme.colors.dangerDark, 1);
        heartG.strokeCircle(width / 2, cardY + 160, 52);
        this.reviveContainer.add(heartG);
        if (this.textures.exists('lucide_heart_white')) {
            const heartImg = this.add.image(width / 2, cardY + 160, 'lucide_heart_white')
                .setDisplaySize(50, 50);
            this.reviveContainer.add(heartImg);
        }
        const desc = this.add.text(width / 2, cardY + 260, i18n.t('revive_desc'), {
            fontFamily: Theme.fonts.body,
            fontSize: Theme.fontSize.sm,
            color: toCSS(Theme.colors.textMid),
            align: 'center',
            wordWrap: { width: 500 },
            lineSpacing: 8,
        }).setOrigin(0.5);
        this.reviveContainer.add(desc);
        // Watch Ad to Revive (success/green)
        const reviveBtn = new Button(this, {
            x: width / 2,
            y: cardY + 370,
            width: 440,
            height: 72,
            text: 'Watch Ad · Revive!',
            icon: 'lucide_video_white',
            variant: 'success',
            fontSize: Theme.fontSize.md,
            radius: Theme.radius.xl,
            onClick: async () => {
                analytics.logEvent(AnalyticsEventNames.REVIVE_OFFER_SHOWN, { era: this.runManager.getCurrentEra() });
                const rewarded = await ads.showRewarded('revive');
                if (rewarded) {
                    this.hasRevivedThisRun = true;
                    this.justWatchedRewarded = true;
                    analytics.logEvent(AnalyticsEventNames.REVIVE_ACCEPTED, { era: this.runManager.getCurrentEra() });
                    this.performRevive();
                }
            },
        });
        this.reviveContainer.add(reviveBtn);
        // Give Up (ghost)
        const giveUpBtn = new Button(this, {
            x: width / 2,
            y: cardY + 476,
            width: 340,
            height: 58,
            text: 'Give Up',
            variant: 'ghost',
            fontSize: Theme.fontSize.sm,
            radius: Theme.radius.pill,
            onClick: () => {
                this.reviveContainer.setVisible(false);
                this.isReviveDialogShown = false;
                this.showGameOver();
            },
        });
        this.reviveContainer.add(giveUpBtn);
    }
    showReviveOffer() {
        if (this.isReviveDialogShown || this.isGameOverShown)
            return;
        this.isReviveDialogShown = true;
        this.matter.world.pause();
        this.reviveContainer.setVisible(true);
    }
    performRevive() {
        this.reviveContainer.setVisible(false);
        this.isReviveDialogShown = false;
        this.drawDangerLine(false);
        // Section 6.7: Removes the 5 highest pets (by smallest y), they become points, resets danger timer
        const sortedPets = Array.from(this.activePets.values())
            .filter((p) => !p.data.dead)
            .sort((a, b) => a.body.position.y - b.body.position.y);
        const petsToRemove = sortedPets.slice(0, 5);
        let cleanseScore = 0;
        for (const pet of petsToRemove) {
            this.playMergeJuice(pet.data.x, pet.data.y, pet.data.tier);
            const scoreAwarded = (pet.data.tier * (pet.data.tier + 1)) / 2;
            cleanseScore += scoreAwarded;
            this.matter.world.remove(pet.body);
            pet.sprite.destroy();
            if (pet.badgeText)
                pet.badgeText.destroy();
            this.activePets.delete(pet.data.id);
        }
        this.runManager.addCleanseScore(cleanseScore);
        this.runManager.setState('READY');
        this.matter.world.resume();
        this.showToast('REVIVED! Top 5 pets cleared!');
    }
    showGameOver() {
        if (this.isGameOverShown)
            return;
        this.isGameOverShown = true;
        this.audioService.playGameOver();
        const score = this.runManager.getScore();
        const era = this.runManager.getCurrentEra();
        const mergesCount = this.runManager.getTotalMerges();
        const runTimeS = Math.floor((Date.now() - this.runStartTime) / 1000);
        // Analytics: Game Over
        analytics.logEvent(AnalyticsEventNames.GAME_OVER, {
            era,
            score,
            run_time_s: runTimeS,
            pets_in_jar: this.activePets.size
        });
        const ascensionsEarned = Math.max(0, era - this.startEra);
        let earnedCoins = EconomySystem.calculateRunCoins(score, ascensionsEarned);
        if (this.runManager.getMode() === 'chaos' && earnedCoins > 0) {
            earnedCoins += Math.max(1, Math.ceil(earnedCoins * 0.25));
        }
        this.lastRunEarnedCoins = earnedCoins;
        this.alreadyDoubledOverCoins = false;
        this.saveManager.addCoins(earnedCoins);
        if (earnedCoins > 0) {
            this.time.delayedCall(450, () => {
                this.audioService.playCoin();
            });
        }
        const results = this.saveManager.recordRunResults(score, era, mergesCount, this.runManager.getMode());
        this.lastRunResults = results;
        this.saveManager.clearRunSnapshot();
        // AdPolicy: Record game over and check interstitial
        AdPolicy.recordGameOver(this.saveManager.getSave().ads);
        this.saveManager.save();
        const finalScore = this.gameOverContainer.getByName('finalScore');
        const bestScore = this.gameOverContainer.getByName('bestScore');
        const coinsEarnedLabel = this.gameOverContainer.getByName('coinsEarned');
        finalScore.setText(`Score: ${score}`);
        bestScore.setText(`${results.isNewBestScore ? i18n.t('new_best') + ' ' : ''}Best: ${this.saveManager.getSave().profile.bestScore}`);
        if (coinsEarnedLabel) {
            coinsEarnedLabel.setText(`+${earnedCoins} Coins Earned  |  Total: ${this.saveManager.getSave().profile.coins}`);
        }
        this.gameOverContainer.setVisible(true);
    }
    restartGame() {
        this.matter.world.resume();
        for (const [, pet] of this.activePets.entries()) {
            this.matter.world.remove(pet.body);
            pet.sprite.destroy();
            if (pet.badgeText) {
                pet.badgeText.destroy();
            }
        }
        this.activePets.clear();
        this.mergeSystem.clear();
        const opts = { mode: this.runMode, chaosMutators: this.chaosMutators };
        this.runManager.reset(this.startEra, opts);
        const era = this.runManager.getCurrentEra();
        this.syncTiltedJar(era);
        this.saveManager.clearRunSnapshot();
        this.saveManager.save();
        this.gameOverContainer.setVisible(false);
        this.isGameOverShown = false;
        this.isReviveDialogShown = false;
        this.hasRevivedThisRun = false;
        this.justWatchedRewarded = false;
        this.lastRunEarnedCoins = 0;
        this.lastRunResults = null;
        this.alreadyDoubledOverCoins = false;
        this.runStartTime = Date.now();
        this.reviveContainer.setVisible(false);
        this.drawDangerLine(false);
        this.eraTextureService.generateEraTextures(era);
        this.updateBackgroundTheme(era);
        this.scoreText.setText('SCORE: 0');
        this.bestText.setText(`BEST: ${this.runManager.getBestScore()}`);
        this.coinsText.setText(`COINS: ${this.getTotalWalletCoins()}`);
        this.eraText.setText(`Era ${era}: ${this.runManager.getCurrentSkin().name}`);
        this.refreshEvolutionStrip(era);
        this.refreshPowerUpCosts();
        this.updateCurrentPetVisual();
        this.updateNextPetVisual();
        this.updateMutatorsDisplay();
        this.matter.world.setGravity(0, MutatorSystem.getGravityY(era, opts));
    }
    doubleOverCoins() {
        if (this.alreadyDoubledOverCoins || this.lastRunEarnedCoins <= 0) {
            return 0;
        }
        this.alreadyDoubledOverCoins = true;
        this.saveManager.addCoins(this.lastRunEarnedCoins);
        this.saveManager.save();
        this.audioService?.playCoin?.();
        return this.lastRunEarnedCoins;
    }
    update(time, delta) {
        if (this.runManager.getState() === 'PAUSED')
            return;
        // Performance check: track frame time
        this.frameTimes.push(delta);
        if (this.frameTimes.length > 180) { // ~3 seconds at 60fps
            this.frameTimes.shift();
            const avgDelta = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
            if (avgDelta > 22 && !this.reducedEffects) {
                this.reducedEffects = true;
            }
        }
        const dangerCandidates = [];
        const era = this.runManager.getCurrentEra();
        const dangerLineY = GameConfig.jar.dangerLineY;
        for (const [id, pet] of this.activePets.entries()) {
            if (pet.data.dead)
                continue;
            const body = pet.body;
            pet.sprite.setPosition(body.position.x, body.position.y);
            pet.sprite.setRotation(body.angle);
            pet.data.x = body.position.x;
            pet.data.y = body.position.y;
            pet.data.vx = body.velocity.x;
            pet.data.vy = body.velocity.y;
            const speed = Math.sqrt(body.velocity.x * body.velocity.x + body.velocity.y * body.velocity.y);
            const ageMs = time - pet.data.createdAt;
            if (pet.badgeText) {
                pet.badgeText.setPosition(body.position.x, body.position.y - pet.radius * 0.65);
            }
            // Update facial expression
            const prevExpr = pet.faceState.expression;
            const newExpr = PetFaceSystem.evaluateExpression(time, body.position.y, pet.radius, speed, dangerLineY, pet.faceState);
            if (newExpr !== prevExpr) {
                pet.faceState.expression = newExpr;
                const newTexture = this.eraTextureService.getTextureKey(pet.data.tier, era, newExpr);
                pet.sprite.setTexture(newTexture);
            }
            dangerCandidates.push({
                id,
                y: body.position.y,
                radius: pet.radius,
                speed,
                ageMs,
                dead: pet.data.dead
            });
        }
        // Apply M6 Breeze horizontal wind pulse
        const breezeForce = MutatorSystem.getBreezeWind(era, time, this.runManager.getRunOptions());
        if (breezeForce !== 0) {
            for (const pet of this.activePets.values()) {
                if (!pet.data.dead) {
                    this.matter.body.applyForce(pet.body, pet.body.position, { x: breezeForce, y: 0 });
                }
            }
        }
        // Process queued merges
        const merges = this.mergeSystem.processQueue();
        for (const merge of merges) {
            if (merge.isAscension) {
                this.handleAscension(merge.parentAId, merge.parentBId);
            }
            else {
                const parentA = this.activePets.get(merge.parentAId);
                const parentB = this.activePets.get(merge.parentBId);
                if (parentA) {
                    this.matter.world.remove(parentA.body);
                    parentA.sprite.destroy();
                    if (parentA.badgeText)
                        parentA.badgeText.destroy();
                    this.activePets.delete(merge.parentAId);
                }
                if (parentB) {
                    this.matter.world.remove(parentB.body);
                    parentB.sprite.destroy();
                    if (parentB.badgeText)
                        parentB.badgeText.destroy();
                    this.activePets.delete(merge.parentBId);
                }
                this.playMergeJuice(merge.x, merge.y, merge.newTier);
                const newPet = this.spawnPhysicsPet(merge.newTier, merge.x, merge.y, merge.vx, merge.vy, merge.isShiny, merge.mutation);
                // Happy expression on merge
                PetFaceSystem.triggerHappy(newPet.faceState, time);
                const happyTexture = this.eraTextureService.getTextureKey(newPet.data.tier, era, 'happy');
                newPet.sprite.setTexture(happyTexture);
                // Scale bounce on new pet (relative to HD texture display scale)
                const targetScaleX = newPet.sprite.scaleX;
                const targetScaleY = newPet.sprite.scaleY;
                newPet.sprite.setScale(targetScaleX * 0.55, targetScaleY * 0.55);
                this.tweens.add({
                    targets: newPet.sprite,
                    scaleX: targetScaleX,
                    scaleY: targetScaleY,
                    duration: 220,
                    ease: 'Back.easeOut'
                });
                this.runManager.registerMerge(merge.newTier, merge.isShiny, merge.isLucky);
                if (merge.isLucky) {
                    this.showToast('LUCKY MERGE! x2 POINTS!');
                }
                const currentCombo = this.runManager['scoreSystem'].getCurrentCombo();
                this.showComboPopup(merge.x, merge.y, currentCombo);
                GoalsSystem.onComboAchieved(this.saveManager.getSave().goals, currentCombo);
                GoalsSystem.onScoreAchieved(this.saveManager.getSave().goals, this.runManager.getScore());
                analytics.logEvent(AnalyticsEventNames.MERGE, {
                    tier_new: merge.newTier,
                    era,
                    combo: currentCombo
                });
            }
        }
        const runUpdate = this.runManager.update(delta, dangerCandidates);
        if (this.scoreText?.visible) {
            this.scoreText.setText(`SCORE: ${runUpdate.score}`);
            this.bestText.setText(`BEST: ${this.runManager.getBestScore()}`);
            this.coinsText.setText(`COINS: ${this.getTotalWalletCoins()}`);
        }
        if (runUpdate.danger.isDanger) {
            this.drawDangerLine(true);
            this.dangerLineGraphics.setAlpha(0.6 + 0.4 * Math.sin(time / 100));
        }
        else {
            this.drawDangerLine(false);
            this.dangerLineGraphics.setAlpha(1);
        }
        if (runUpdate.state === 'GAME_OVER') {
            if (!this.hasRevivedThisRun && AdPolicy.canShowRewarded('revive', { hasRevivedThisRun: false })) {
                this.showReviveOffer();
            }
            else {
                this.showGameOver();
            }
        }
    }
}
