import Phaser from '../vendor/phaser.js';
import { GameConfig } from './config/index.js';
import { BootScene } from './scenes/Boot.js';
import { WebGame } from './scenes/WebGame.js';
import { SaveManager } from './core/SaveManager.js';
import { AdPolicy } from './core/AdPolicy.js';
import { defaultStorageProvider } from './services/StorageService.js';
import { ads } from './services/AdsService.js';
import { initUI } from './ui/web-ui.js';

class WebBoot extends BootScene {
  preload() {
    this.load.on('progress', (v) => {
      const p = document.getElementById('loading-progress');
      if (p) p.value = v;
    });
    super.preload();
  }
}

class WebSplash extends Phaser.Scene {
  constructor() {
    super('SplashScene');
  }

  async create() {
    const manager = SaveManager.getInstance(defaultStorageProvider);
    await manager.load();
    AdPolicy.recordSessionStart(manager.getSave().ads);
    await manager.save();
    await ads.initialize();
    for (const key of ['sfx_drop', 'sfx_merge', 'sfx_combo', 'sfx_ascension', 'sfx_button', 'sfx_coin']) {
      if (this.cache.audio.exists(key) && !this.sound.get(key)) {
        this.sound.add(key);
      }
    }
    initUI(this.game);
  }
}

const play = document.getElementById('play');
play.hidden = false;
play.style.position = 'absolute';
play.style.top = '0';
play.style.left = '0';
play.style.pointerEvents = 'none';
play.style.visibility = 'hidden';

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: GameConfig.canvas.width,
  height: GameConfig.canvas.height,
  backgroundColor: '#e0ecd6',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'matter',
    matter: {
      gravity: { x: 0, y: GameConfig.physics.gravityY },
      positionIterations: GameConfig.physics.positionIterations,
      velocityIterations: GameConfig.physics.velocityIterations,
      debug: false,
    },
  },
  scene: [WebBoot, WebSplash, WebGame],
};

export const game = new Phaser.Game(config);
