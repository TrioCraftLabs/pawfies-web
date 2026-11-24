import Phaser from '../../vendor/phaser.js';
export class Toggle extends Phaser.GameObjects.Container {
    isOn = true;
    switchBg;
    knob;
    switchWidth;
    switchHeight;
    onToggleCallback;
    constructor(scene, config) {
        super(scene, config.x, config.y);
        this.switchWidth = config.width ?? 68;
        this.switchHeight = config.height ?? 36;
        this.isOn = config.initialValue ?? true;
        this.onToggleCallback = config.onToggle;
        this.switchBg = scene.add.graphics();
        this.add(this.switchBg);
        const knobRadius = (this.switchHeight - 6) / 2;
        this.knob = scene.add.circle(0, 0, knobRadius, 0xffffff);
        this.add(this.knob);
        this.drawSwitch();
        this.setSize(this.switchWidth, this.switchHeight);
        this.setInteractive({ useHandCursor: true });
        this.on('pointerdown', () => {
            this.isOn = !this.isOn;
            this.drawSwitch(true);
            this.onToggleCallback(this.isOn);
        });
        scene.add.existing(this);
    }
    drawSwitch(animate = false) {
        const halfW = this.switchWidth / 2;
        const halfH = this.switchHeight / 2;
        const radius = halfH;
        this.switchBg.clear();
        // Background color: success-green when ON, light gray when OFF
        const bgColor = this.isOn ? 0x51cf66 : 0xcccccc;
        this.switchBg.fillStyle(bgColor, 1);
        this.switchBg.fillRoundedRect(-halfW, -halfH, this.switchWidth, this.switchHeight, radius);
        this.switchBg.lineStyle(2, 0x7a4b8f, 0.4);
        this.switchBg.strokeRoundedRect(-halfW, -halfH, this.switchWidth, this.switchHeight, radius);
        const targetKnobX = this.isOn ? halfW - halfH : -halfW + halfH;
        if (animate) {
            this.scene.tweens.add({
                targets: this.knob,
                x: targetKnobX,
                duration: 120,
                ease: 'Quad.easeOut'
            });
        }
        else {
            this.knob.setPosition(targetKnobX, 0);
        }
    }
    getValue() {
        return this.isOn;
    }
    setValue(val) {
        this.isOn = val;
        this.drawSwitch(false);
    }
}
