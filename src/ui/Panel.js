import Phaser from '../../vendor/phaser.js';
import { Theme, toCSS } from './Theme.js';
const VARIANT_MAP = {
    default: {
        bg: Theme.colors.card,
        border: Theme.colors.primary,
        shadow: Theme.colors.shadowPink,
        titleColor: toCSS(Theme.colors.textDark),
    },
    gold: {
        bg: Theme.colors.accentLight,
        border: Theme.colors.accentDark,
        shadow: Theme.colors.shadowGold,
        titleColor: toCSS(Theme.colors.textDark),
    },
    purple: {
        bg: Theme.colors.secondaryLight,
        border: Theme.colors.secondary,
        shadow: Theme.colors.shadowPurple,
        titleColor: toCSS(Theme.colors.secondary),
    },
    pink: {
        bg: Theme.colors.primaryLight,
        border: Theme.colors.primary,
        shadow: Theme.colors.shadowPink,
        titleColor: toCSS(Theme.colors.primaryDark),
    },
    white: {
        bg: Theme.colors.white,
        border: Theme.colors.primaryLight,
        shadow: Theme.colors.shadowPink,
        titleColor: toCSS(Theme.colors.textMid),
    },
    success: {
        bg: Theme.colors.successLight,
        border: Theme.colors.success,
        shadow: Theme.colors.shadowGreen,
        titleColor: toCSS(Theme.colors.successDark),
    },
};
export class Panel extends Phaser.GameObjects.Container {
    panelGraphics;
    shadowG;
    innerWidth;
    innerHeight;
    constructor(scene, config) {
        super(scene, config.x, config.y);
        const width = config.width;
        const height = config.height;
        const requestedRad = config.radius ?? Theme.radius.lg;
        const radius = Math.max(4, Math.min(requestedRad, Math.floor(Math.min(width, height) / 2)));
        const shadowOffset = config.shadowOffset ?? Theme.shadowOffset.lg;
        const variant = config.variant ?? 'default';
        const v = VARIANT_MAP[variant];
        const bgColor = config.bgColor ?? v.bg;
        const borderColor = config.borderColor ?? v.border;
        const shadowColor = config.shadowColor ?? v.shadow;
        this.innerWidth = width;
        this.innerHeight = height;
        const hW = width / 2;
        const hH = height / 2;
        // ── Layer 0: Tinted claymorphism shadow ──
        this.shadowG = scene.add.graphics();
        this.shadowG.fillStyle(shadowColor, 0.4);
        this.shadowG.fillRoundedRect(-hW + 3, -hH + shadowOffset, width, height, radius);
        this.add(this.shadowG);
        // ── Layer 1: Panel body + border ──
        this.panelGraphics = scene.add.graphics();
        this.panelGraphics.fillStyle(bgColor, config.alpha ?? 1);
        this.panelGraphics.fillRoundedRect(-hW, -hH, width, height, radius);
        this.panelGraphics.lineStyle(Theme.borderWidth, borderColor, 1);
        this.panelGraphics.strokeRoundedRect(-hW, -hH, width, height, radius);
        this.add(this.panelGraphics);
        // ── Layer 2: Inner top highlight (3D sheen, centered inside curved corners) ──
        const sheen = scene.add.graphics();
        sheen.fillStyle(0xFFFFFF, 0.18);
        const sheenInset = Math.max(Theme.borderWidth + 10, radius * 0.75);
        const sheenW = Math.max(24, width - sheenInset * 2);
        const sheenH = Math.min(18, Math.max(6, height * 0.16));
        sheen.fillRoundedRect(-sheenW / 2, -hH + Theme.borderWidth + 4, sheenW, sheenH, Math.min(8, Math.floor(sheenH / 2)));
        this.add(sheen);
        // ── Layer 3: Title ribbon ──
        if (config.title) {
            const isCompactHeader = height <= 120;
            const titleY = isCompactHeader ? 0 : -hH + 44;
            const titleText = scene.add.text(0, titleY, config.title, {
                fontFamily: Theme.fonts.heading,
                fontSize: config.titleSize ?? Theme.fontSize.lg,
                color: v.titleColor,
                fontStyle: 'bold',
                align: 'center',
            }).setOrigin(0.5);
            this.add(titleText);
            // Underline separator (only for full modal panels, not compact top headers)
            if (!isCompactHeader) {
                const sep = scene.add.graphics();
                sep.lineStyle(2, borderColor, 0.35);
                sep.lineBetween(-hW + 32, -hH + 76, hW - 32, -hH + 76);
                this.add(sep);
            }
        }
        scene.add.existing(this);
    }
    /** Draw an additional decorative corner star/gem at top-right */
    addCornerBadge(scene, text, color = Theme.colors.accent) {
        const hW = this.innerWidth / 2;
        const hH = this.innerHeight / 2;
        const badge = scene.add.graphics();
        badge.fillStyle(color, 1);
        badge.fillCircle(hW - 20, -hH + 20, 24);
        badge.lineStyle(3, Theme.colors.accentDark, 1);
        badge.strokeCircle(hW - 20, -hH + 20, 24);
        this.add(badge);
        const badgeText = scene.add.text(hW - 20, -hH + 20, text, {
            fontFamily: Theme.fonts.heading,
            fontSize: Theme.fontSize.xs,
            color: toCSS(Theme.colors.textDark),
            fontStyle: 'bold',
        }).setOrigin(0.5);
        this.add(badgeText);
    }
}
