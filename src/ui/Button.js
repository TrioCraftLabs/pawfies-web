import Phaser from '../../vendor/phaser.js';
import { Theme, ButtonVariant } from './Theme.js';
export class Button extends Phaser.GameObjects.Container {
    bgGraphics;
    shadowGraphics;
    highlightGraphics;
    btnText;
    iconImage;
    btnWidth;
    btnHeight;
    btnRadius;
    fillColor;
    borderColor;
    shadowColor;
    _disabled;
    static SHADOW_OFFSET = 6;
    static PRESS_SCALE_X = 0.93;
    static PRESS_SCALE_Y = 0.88;
    constructor(scene, config) {
        super(scene, config.x, config.y);
        this._disabled = config.disabled ?? false;
        this.btnWidth = config.width;
        this.btnHeight = config.height;
        const requestedRadius = config.radius ?? Theme.radius.md;
        this.btnRadius = Math.max(2, Math.min(requestedRadius, Math.floor(this.btnHeight / 2)));
        // Resolve variant or manual overrides
        const variantKey = config.variant ?? 'primary';
        const v = ButtonVariant[variantKey];
        this.fillColor = config.fillColor ?? v.fill;
        this.borderColor = config.borderColor ?? v.border;
        this.shadowColor = config.shadowColor ?? v.shadow;
        const resolvedTextColor = config.textColor ?? v.textColor;
        const resolvedFontSize = config.fontSize ?? Theme.fontSize.lg;
        const resolvedFont = config.fontFamily ?? Theme.fonts.heading;
        // ── Layer 0: Tinted drop shadow (claymorphism depth) ──
        this.shadowGraphics = scene.add.graphics();
        this.drawShadow(Button.SHADOW_OFFSET);
        this.add(this.shadowGraphics);
        // ── Layer 1: Button body ──
        this.bgGraphics = scene.add.graphics();
        this.drawBackground(this.fillColor);
        this.add(this.bgGraphics);
        // ── Layer 2: Inner top-left highlight (soft 3D sheen) ──
        this.highlightGraphics = scene.add.graphics();
        this.drawHighlight();
        this.add(this.highlightGraphics);
        // ── Layer 4: Label text ──
        this.btnText = scene.add.text(0, 0, config.text, {
            fontFamily: resolvedFont,
            fontSize: resolvedFontSize,
            color: resolvedTextColor,
            fontStyle: 'bold',
            align: 'center',
        }).setOrigin(0.5);
        // ── Layer 3: Optional icon (perfectly centered with text) ──
        if (config.icon && scene.textures.exists(config.icon)) {
            const iconSize = Math.min(28, Math.max(16, this.btnHeight * 0.46));
            const gap = 8;
            const textWidth = this.btnText.width;
            const totalW = iconSize + gap + textWidth;
            const startX = -totalW / 2;
            this.iconImage = scene.add.image(startX + iconSize / 2, 0, config.icon).setDisplaySize(iconSize, iconSize);
            this.add(this.iconImage);
            this.btnText.setX(startX + iconSize + gap + textWidth / 2);
        }
        this.add(this.btnText);
        // ── Interactivity ──
        this.setSize(this.btnWidth, this.btnHeight);
        this.setInteractive({ useHandCursor: !this._disabled });
        if (config.depth !== undefined)
            this.setDepth(config.depth);
        if (this._disabled)
            this.setAlpha(0.5);
        this._setupPointerEvents(scene, config);
        scene.add.existing(this);
    }
    // ── Private drawing helpers ──────────────────────────────
    drawShadow(offsetY) {
        this.shadowGraphics.clear();
        if (this._disabled)
            return;
        const hW = this.btnWidth / 2;
        const hH = this.btnHeight / 2;
        this.shadowGraphics.fillStyle(this.shadowColor, 0.55);
        this.shadowGraphics.fillRoundedRect(-hW + 2, -hH + offsetY, this.btnWidth, this.btnHeight, this.btnRadius);
    }
    drawBackground(color) {
        this.bgGraphics.clear();
        const hW = this.btnWidth / 2;
        const hH = this.btnHeight / 2;
        // Main fill
        this.bgGraphics.fillStyle(color, 1);
        this.bgGraphics.fillRoundedRect(-hW, -hH, this.btnWidth, this.btnHeight, this.btnRadius);
        // Thick claymorphism border
        this.bgGraphics.lineStyle(Theme.borderWidth, this.borderColor, 1);
        this.bgGraphics.strokeRoundedRect(-hW, -hH, this.btnWidth, this.btnHeight, this.btnRadius);
    }
    drawHighlight() {
        this.highlightGraphics.clear();
        if (this._disabled)
            return;
        const hH = this.btnHeight / 2;
        // Centered top sheen safely inset from curved pill corners
        const insetX = Math.max(Theme.borderWidth + 6, Math.min(this.btnRadius * 0.72, this.btnWidth * 0.24));
        const hlW = Math.max(10, this.btnWidth - insetX * 2);
        const hlH = Math.max(4, Math.min(10, this.btnHeight * 0.2));
        const hlRad = Math.max(2, Math.floor(hlH / 2));
        this.highlightGraphics.fillStyle(0xFFFFFF, 0.24);
        this.highlightGraphics.fillRoundedRect(-hlW / 2, -hH + Theme.borderWidth + 3, hlW, hlH, hlRad);
    }
    _setupPointerEvents(scene, config) {
        let isPressed = false;
        this.on('pointerdown', () => {
            if (this._disabled)
                return;
            isPressed = true;
            // Play button SFX
            try {
                if (scene.sound && scene.sound.get('sfx_button')) {
                    scene.sound.play('sfx_button', { volume: 0.45 });
                }
            }
            catch { /* no audio loaded */ }
            // Squish press: shadow shrinks, button squishes down
            this.drawShadow(2);
            scene.tweens.add({
                targets: this,
                scaleX: Button.PRESS_SCALE_X,
                scaleY: Button.PRESS_SCALE_Y,
                y: this.y + 3,
                duration: 80,
                ease: Theme.ease.sharp,
            });
        });
        this.on('pointerup', () => {
            if (this._disabled || !isPressed)
                return;
            isPressed = false;
            // Restore shadow
            this.drawShadow(Button.SHADOW_OFFSET);
            scene.tweens.add({
                targets: this,
                scaleX: 1,
                scaleY: 1,
                y: this.y - 3,
                duration: Theme.anim.bounce,
                ease: 'Back.easeOut(1.6)',
                onComplete: () => { config.onClick(); },
            });
        });
        this.on('pointerout', () => {
            if (!isPressed)
                return;
            isPressed = false;
            this.drawShadow(Button.SHADOW_OFFSET);
            scene.tweens.add({
                targets: this,
                scaleX: 1,
                scaleY: 1,
                y: this.y - 3,
                duration: Theme.anim.normal,
                ease: Theme.ease.bounce,
            });
        });
    }
    // ── Public API ───────────────────────────────────────────
    setText(text) {
        this.btnText.setText(text);
        if (this.iconImage) {
            const iconSize = this.iconImage.displayWidth;
            const gap = 8;
            const textWidth = this.btnText.width;
            const totalW = iconSize + gap + textWidth;
            const startX = -totalW / 2;
            this.iconImage.setX(startX + iconSize / 2);
            this.btnText.setX(startX + iconSize + gap + textWidth / 2);
        }
    }
    setDisabled(disabled) {
        this._disabled = disabled;
        this.setAlpha(disabled ? 0.5 : 1);
        this.disableInteractive();
        if (!disabled)
            this.setInteractive({ useHandCursor: true });
        this.drawShadow(disabled ? 0 : Button.SHADOW_OFFSET);
        this.drawHighlight();
    }
    /** Pulse scale animation (CTA attention effect) */
    pulse(scene) {
        scene.tweens.add({
            targets: this,
            scaleX: 1.06,
            scaleY: 1.06,
            duration: 700,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
        });
    }
    /** Stop any running tweens */
    stopTweens(scene) {
        scene.tweens.killTweensOf(this);
        this.setScale(1);
    }
}
