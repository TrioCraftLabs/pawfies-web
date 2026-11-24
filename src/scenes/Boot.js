import Phaser from '../../vendor/phaser.js';
import { TiersConfig, GameConfig, EraPetRosters } from '../config/index.js';
import { EraTextureService } from '../services/EraTextureService.js';
import { IconService } from '../ui/IconService.js';
export class BootScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BootScene' });
    }
    preload() {
        // Preload Era 1 (Forest) base pet sprites
        TiersConfig.forEach((tier) => {
            const paddedTier = String(tier.tier).padStart(2, '0');
            const path = `assets/pets/pet_${paddedTier}_${tier.id}.png`;
            this.load.image(`base_pet_${tier.tier}`, path);
            this.load.image(`base_pet_1_${tier.tier}`, path);
        });
        // Preload Eras 2 to 10 unique pet sprites (single key, no duplicate network requests)
        for (let era = 2; era <= 10; era++) {
            EraPetRosters[era]?.forEach((pet) => {
                this.load.image(`base_pet_${era}_${pet.tier}`, `assets/pets/${pet.fileId}.png`);
            });
        }
        // Preload accessories
        const accessories = ['crown', 'halo', 'crystal', 'star', 'flower', 'wings', 'horns', 'gem'];
        accessories.forEach((acc) => {
            this.load.image(`acc_${acc}`, `assets/accessories/acc_${acc}.png`);
        });
        // Preload particles
        const particles = ['sparkle', 'bubble', 'star', 'smoke'];
        particles.forEach((p) => {
            this.load.image(`particle_${p}`, `assets/particles/particle_${p}.png`);
        });
        // Preload UI & Backgrounds
        this.load.image('bg_forest', 'assets/backgrounds/bg_forest.png');
        this.load.image('bg_ocean', 'assets/backgrounds/bg_ocean.png');
        this.load.image('bg_prehistoric', 'assets/backgrounds/bg_prehistoric.png');
        this.load.image('bg_galaxy', 'assets/backgrounds/bg_galaxy.png');
        this.load.image('bg_rainbow', 'assets/backgrounds/bg_rainbow.png');
        this.load.image('bg_cyber', 'assets/backgrounds/bg_cyber.png');
        this.load.image('bg_volcano', 'assets/backgrounds/bg_volcano.png');
        this.load.image('bg_glacier', 'assets/backgrounds/bg_glacier.png');
        this.load.image('bg_desert', 'assets/backgrounds/bg_desert.png');
        this.load.image('bg_olympus', 'assets/backgrounds/bg_olympus.png');
        this.load.image('btn_play', 'assets/ui/btn_play.png');
        this.load.image('icon_sound', 'assets/ui/icon_sound.png');
        this.load.image('icon_music', 'assets/ui/icon_music.png');
        this.load.image('icon_haptic', 'assets/ui/icon_haptic.png');
        this.load.image('jar_glass', 'assets/ui/jar_glass.png');
        this.load.image('jar_glass_front', 'assets/ui/jar_glass_front.png');
        // Preload Audio SFX & Background Music (Section 23)
        this.load.audio('sfx_drop', 'assets/audio/sfx_drop.wav');
        this.load.audio('sfx_merge', 'assets/audio/sfx_merge.wav');
        this.load.audio('sfx_combo', 'assets/audio/sfx_combo.wav');
        this.load.audio('sfx_ascension', 'assets/audio/sfx_ascension.wav');
        this.load.audio('sfx_button', 'assets/audio/sfx_button.wav');
        this.load.audio('sfx_coin', 'assets/audio/sfx_coin.wav');
        this.load.audio('music_calm_loop', 'assets/audio/music_calm_loop.wav');
    }
    create() {
        // Generate crisp Lucide-style vector icons
        IconService.generateAll(this.textures);
        // Generate Era 1 textures upfront so HomeScene & GameScene start immediately
        const eraTextureService = new EraTextureService(this.textures);
        eraTextureService.generateEraTextures(1);
        this.createPlaceholderTextures();
        this.createJarGraphics();
        this.createUiTextures();
        this.scene.start('SplashScene');
    }
    createPlaceholderTextures() {
        // Generate high quality textures for each tier
        TiersConfig.forEach((tier) => {
            const radius = tier.radius;
            const size = Math.ceil(radius * 2);
            const textureKey = `pet_${tier.tier}`;
            // Create an offscreen canvas texture
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.clearRect(0, 0, size, size);
                let drewSprite = false;
                if (this.textures.exists(`base_pet_${tier.tier}`)) {
                    try {
                        const texture = this.textures.get(`base_pet_${tier.tier}`);
                        if (texture && texture.key !== '__MISSING') {
                            const src = texture.getSourceImage();
                            if (src) {
                                ctx.drawImage(src, 0, 0, size, size);
                                drewSprite = true;
                            }
                        }
                    }
                    catch {
                        drewSprite = false;
                    }
                }
                if (!drewSprite) {
                    // Circle body
                    ctx.beginPath();
                    ctx.arc(radius, radius, radius - 2, 0, Math.PI * 2);
                    ctx.fillStyle = tier.color;
                    ctx.fill();
                    // Dark outline (approx 4% thickness)
                    ctx.lineWidth = Math.max(2, Math.round(radius * 0.08));
                    ctx.strokeStyle = '#4A154B';
                    ctx.stroke();
                    // Glossy highlight (top-left)
                    ctx.beginPath();
                    ctx.arc(radius * 0.7, radius * 0.65, radius * 0.28, 0, Math.PI * 2);
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
                    ctx.fill();
                }
                this.textures.addCanvas(textureKey, canvas);
            }
        });
    }
    createJarGraphics() {
        // Use preloaded HD golden crystal glass jar PNG if loaded
        if (this.textures.exists('jar_glass') && this.textures.get('jar_glass').key !== '__MISSING') {
            return;
        }
        const jar = GameConfig.jar;
        const canvas = document.createElement('canvas');
        canvas.width = jar.spriteWidth;
        canvas.height = jar.spriteHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            // Glass jar background tint
            ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
            ctx.beginPath();
            ctx.roundRect(40, 20, canvas.width - 80, canvas.height - 40, 40);
            ctx.fill();
            // Glass jar border
            ctx.strokeStyle = '#B07CC6';
            ctx.lineWidth = 8;
            ctx.stroke();
            // Left glass shine
            ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
            ctx.beginPath();
            ctx.roundRect(50, 40, 16, canvas.height - 100, 8);
            ctx.fill();
            this.textures.addCanvas('jar_glass', canvas);
        }
    }
    createUiTextures() {
        // Pop particle ring
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.beginPath();
            ctx.arc(32, 32, 28, 0, Math.PI * 2);
            ctx.strokeStyle = '#FFD43B';
            ctx.lineWidth = 4;
            ctx.stroke();
            this.textures.addCanvas('pop_ring', canvas);
        }
    }
}
