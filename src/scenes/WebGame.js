import { GameScene } from './Game.js';
import { ads } from '../services/AdsService.js';
import { attachScene, refreshHUD, pauseDialog, reviveDialog, overDialog, closeModal } from '../ui/web-ui.js';
import { SaveManager } from '../core/SaveManager.js';

function hide(obj) {
  obj.setVisible?.(false);
  obj.disableInteractive?.();
  if (obj.list) for (const child of obj.list) hide(child);
}

export class WebGame extends GameScene {
  autoPlayBgm = false;

  create() {
    super.create();
    this.reducedEffects = SaveManager.getInstance().getSave().settings.reduceEffects;
    const prof = SaveManager.getInstance().getSave().profile;
    const isChaos = (this.runManager.getMode?.() ?? this.runMode) === 'chaos';
    const modeBest = isChaos ? prof.chaosBestScore || 0 : prof.bestScore;
    this.runManager.bestScore = Math.max(this.runManager.getScore(), modeBest);
    this.audioService.stopBgm();
    attachScene(this);
    this.events.once('shutdown', () => {
      this.audioService.stopBgm();
      this.isPointerDown = false;
    });
  }

  createHud() {
    const before = new Set(this.children.list);
    super.createHud();
    for (const o of this.children.list) {
      if (!before.has(o) && o !== this.currentPetSprite && o !== this.aimGuideGraphics) hide(o);
    }
  }

  createBottomPanel() {}
  refreshEvolutionStrip() {}
  refreshPowerUpCosts() {}

  showPause() {
    if (!this.runManager || ['GAME_OVER', 'ASCENDING', 'PAUSED'].includes(this.runManager.getState())) return;
    this.isPointerDown = false;
    super.showPause();
    this.pauseContainer.setVisible(false);
    pauseDialog(this);
  }

  hidePause() {
    super.hidePause();
    closeModal();
  }

  performRevive() {
    super.performRevive();
    this.runManager.dangerSystem.reset();
  }

  showReviveOffer() {
    if (this.isReviveDialogShown || this.isGameOverShown) return;
    if (!ads.isReady()) {
      this.showGameOver();
      return;
    }
    super.showReviveOffer();
    this.reviveContainer.setVisible(false);
    reviveDialog(this);
  }

  showGameOver() {
    if (this.isGameOverShown) return;
    super.showGameOver();
    this.matter.world.pause();
    this.gameOverContainer.setVisible(false);
    overDialog(this);
  }

  createPauseDialog() {
    super.createPauseDialog();
    hide(this.pauseContainer);
  }

  createReviveDialog() {
    super.createReviveDialog();
    hide(this.reviveContainer);
  }

  createGameOverDialog() {
    super.createGameOverDialog();
    hide(this.gameOverContainer);
  }

  update(time, delta) {
    if (this.isReviveDialogShown || this.isGameOverShown) return;
    super.update(time, delta);
    refreshHUD(this);
  }
}
