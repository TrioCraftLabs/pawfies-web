import { TiersConfig, AccessoryAnchorsConfigData } from '../config/index.js';
import { SkinGenerator } from '../core/SkinGenerator.js';
export class EraTextureService {
    textures;
    cachedEras = new Set();
    maxCachedEras = 3;
    constructor(textures) {
        this.textures = textures;
    }
    /**
     * Returns the texture key for a specific tier, era, and face expression.
     */
    getTextureKey(tier, era, expression = 'normal') {
        const key = `pet_${tier}_era_${era}_${expression}`;
        if (!this.textures.exists(key)) {
            this.generateEraTextures(era);
        }
        return key;
    }
    /**
     * Lazily generates tier textures for a specific Era with all 4 expressions.
     * Keeps at most 3 eras in memory (3 eras x 12 tiers x 4 expressions = 144 lightweight textures max).
     */
    generateEraTextures(era) {
        if (this.cachedEras.has(era))
            return;
        const skin = SkinGenerator.getEraSkin(era);
        const anchors = AccessoryAnchorsConfigData.anchors;
        const expressions = ['normal', 'happy', 'worried', 'sleepy'];
        TiersConfig.forEach((tier) => {
            const radius = tier.radius;
            const size = Math.ceil(radius * 2);
            // High-DPI HD texture sizing (min 200px, max 256px) so small tiers stay razor-sharp in Collection & Game
            const renderSize = Math.min(256, Math.max(200, Math.ceil(size * 2)));
            const scale = renderSize / size;
            expressions.forEach((expr) => {
                const key = `pet_${tier.tier}_era_${era}_${expr}`;
                if (this.textures.exists(key))
                    return;
                const canvas = document.createElement('canvas');
                canvas.width = renderSize;
                canvas.height = renderSize;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.clearRect(0, 0, renderSize, renderSize);
                    ctx.imageSmoothingEnabled = true;
                    ctx.imageSmoothingQuality = 'high';
                    ctx.save();
                    ctx.scale(scale, scale);
                    // Glow ring if glowStrength > 0
                    if (skin.glowStrength > 0) {
                        ctx.save();
                        ctx.beginPath();
                        ctx.arc(radius, radius, radius - 1, 0, Math.PI * 2);
                        ctx.strokeStyle = skin.glowColor;
                        ctx.lineWidth = Math.max(3, Math.round(radius * 0.15));
                        ctx.shadowColor = skin.glowColor;
                        ctx.shadowBlur = Math.round(skin.glowStrength * 16);
                        ctx.stroke();
                        ctx.restore();
                    }
                    // Draw Pet Character (prefer era-specific unique sprite, fallback to base tier sprite or procedural circle)
                    const eraSpriteKey = `base_pet_${era}_${tier.tier}`;
                    const spriteKey = this.textures.exists(eraSpriteKey)
                        ? eraSpriteKey
                        : (this.textures.exists(`base_pet_${tier.tier}`) ? `base_pet_${tier.tier}` : null);
                    const hasBaseSprite = spriteKey !== null;
                    let usedBaseSprite = false;
                    if (hasBaseSprite && spriteKey) {
                        try {
                            const tex = this.textures.get(spriteKey);
                            if (tex && tex.key !== '__MISSING') {
                                const baseImg = tex.getSourceImage();
                                if (baseImg) {
                                    ctx.drawImage(baseImg, 0, 0, size, size);
                                    usedBaseSprite = true;
                                    // For higher procedural Eras with custom tints, tint while preserving artwork
                                    const primaryTint = skin.tintColors[0] || '#FFFFFF';
                                    if (!this.textures.exists(eraSpriteKey) && primaryTint !== '#FFFFFF' && skin.glowStrength > 0) {
                                        ctx.save();
                                        ctx.globalCompositeOperation = 'source-atop';
                                        ctx.fillStyle = primaryTint;
                                        ctx.globalAlpha = Math.min(0.45, 0.25 + skin.glowStrength * 0.2);
                                        ctx.fillRect(0, 0, size, size);
                                        ctx.restore();
                                    }
                                    // Subtle non-destructive expression accents on real sprites (no double faces!)
                                    if (expr === 'sleepy') {
                                        ctx.save();
                                        ctx.font = `bold ${Math.max(8, radius * 0.3)}px sans-serif`;
                                        ctx.fillStyle = '#7E57C2';
                                        ctx.strokeStyle = '#FFFFFF';
                                        ctx.lineWidth = Math.max(1.5, radius * 0.06);
                                        const zx = radius + radius * 0.45;
                                        const zy = radius * 0.48;
                                        ctx.strokeText('z', zx, zy);
                                        ctx.fillText('z', zx, zy);
                                        ctx.restore();
                                    }
                                    else if (expr === 'worried') {
                                        // Cute anime sweat-drop at top-right temple
                                        ctx.save();
                                        const sx = radius + radius * 0.52;
                                        const sy = radius * 0.46;
                                        const sr = Math.max(2.5, radius * 0.11);
                                        ctx.fillStyle = '#38BDF8';
                                        ctx.strokeStyle = '#FFFFFF';
                                        ctx.lineWidth = Math.max(1, radius * 0.04);
                                        ctx.beginPath();
                                        ctx.moveTo(sx, sy - sr * 1.4);
                                        ctx.quadraticCurveTo(sx + sr, sy + sr * 0.4, sx, sy + sr);
                                        ctx.quadraticCurveTo(sx - sr, sy + sr * 0.4, sx, sy - sr * 1.4);
                                        ctx.closePath();
                                        ctx.fill();
                                        ctx.stroke();
                                        ctx.restore();
                                    }
                                }
                            }
                        }
                        catch {
                            usedBaseSprite = false;
                        }
                    }
                    if (!usedBaseSprite) {
                        // Circular Pet Body fallback
                        ctx.save();
                        ctx.beginPath();
                        ctx.arc(radius, radius, radius - 2, 0, Math.PI * 2);
                        if (era === 1) {
                            ctx.fillStyle = tier.color;
                        }
                        else {
                            const primaryTint = skin.tintColors[0] || '#FFFFFF';
                            ctx.fillStyle = primaryTint;
                        }
                        ctx.fill();
                        // Dark outline (approx 4% thickness)
                        ctx.lineWidth = Math.max(2, Math.round(radius * 0.08));
                        ctx.strokeStyle = '#4A154B';
                        ctx.stroke();
                        ctx.restore();
                        // Glossy Highlight (top-left)
                        ctx.save();
                        ctx.beginPath();
                        ctx.arc(radius * 0.7, radius * 0.65, radius * 0.28, 0, Math.PI * 2);
                        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
                        ctx.fill();
                        ctx.restore();
                        // Draw Facial Expression (Eyes, Mouth, Blush)
                        this.drawFace(ctx, expr, radius);
                    }
                    // Accessory overlay
                    if (skin.accessory && skin.accessory !== 'none') {
                        const anchor = anchors[String(tier.tier)] || { x: 0.5, y: 0.2 };
                        const accX = radius * 2 * anchor.x;
                        const accY = radius * 2 * anchor.y;
                        this.drawAccessory(ctx, skin.accessory, accX, accY, radius);
                    }
                    // Tier badge indicator only if fallback was used (real pets need no crude T-number overlay)
                    if (!usedBaseSprite) {
                        ctx.save();
                        ctx.fillStyle = era === 1 ? tier.textColor : '#38123D';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.font = `bold ${Math.max(9, Math.round(radius * 0.32))}px sans-serif`;
                        ctx.fillText(`T${tier.tier}`, radius, radius + radius * 0.55);
                        ctx.restore();
                    }
                    ctx.restore();
                    this.textures.addCanvas(key, canvas);
                }
            });
        });
        this.cachedEras.add(era);
        // Evict older eras if cached > 3
        if (this.cachedEras.size > this.maxCachedEras) {
            const sorted = Array.from(this.cachedEras).sort((a, b) => a - b);
            const toRemove = sorted[0];
            if (toRemove !== era) {
                this.destroyEraTextures(toRemove);
                this.cachedEras.delete(toRemove);
            }
        }
    }
    drawFace(ctx, expr, radius) {
        ctx.save();
        const eyeOffsetX = radius * 0.32;
        const eyeY = radius * 0.85;
        const eyeRadius = Math.max(2, radius * 0.09);
        // Blush spots on cheeks
        ctx.fillStyle = 'rgba(255, 105, 180, 0.45)';
        ctx.beginPath();
        ctx.arc(radius - eyeOffsetX * 1.2, eyeY + eyeRadius * 1.8, eyeRadius * 1.5, 0, Math.PI * 2);
        ctx.arc(radius + eyeOffsetX * 1.2, eyeY + eyeRadius * 1.8, eyeRadius * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#261131';
        ctx.strokeStyle = '#261131';
        ctx.lineWidth = Math.max(1.5, radius * 0.06);
        switch (expr) {
            case 'happy':
                // Happy curved eyes ^ ^
                ctx.beginPath();
                ctx.arc(radius - eyeOffsetX, eyeY, eyeRadius * 1.3, Math.PI * 1.1, Math.PI * 1.9);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(radius + eyeOffsetX, eyeY, eyeRadius * 1.3, Math.PI * 1.1, Math.PI * 1.9);
                ctx.stroke();
                // Big smile
                ctx.beginPath();
                ctx.arc(radius, eyeY + eyeRadius * 1.4, eyeRadius * 1.8, 0.1, Math.PI - 0.1);
                ctx.fillStyle = '#FF5252';
                ctx.fill();
                ctx.stroke();
                break;
            case 'worried':
                // Worried round eyes with high eyebrows
                ctx.beginPath();
                ctx.arc(radius - eyeOffsetX, eyeY, eyeRadius * 1.2, 0, Math.PI * 2);
                ctx.arc(radius + eyeOffsetX, eyeY, eyeRadius * 1.2, 0, Math.PI * 2);
                ctx.fill();
                // Slanted worried eyebrows
                ctx.beginPath();
                ctx.moveTo(radius - eyeOffsetX - eyeRadius, eyeY - eyeRadius * 1.8);
                ctx.lineTo(radius - eyeOffsetX + eyeRadius, eyeY - eyeRadius * 1.2);
                ctx.moveTo(radius + eyeOffsetX - eyeRadius, eyeY - eyeRadius * 1.2);
                ctx.lineTo(radius + eyeOffsetX + eyeRadius, eyeY - eyeRadius * 1.8);
                ctx.stroke();
                // Wavy mouth ~
                ctx.beginPath();
                ctx.moveTo(radius - eyeRadius * 1.2, eyeY + eyeRadius * 2);
                ctx.lineTo(radius, eyeY + eyeRadius * 1.6);
                ctx.lineTo(radius + eyeRadius * 1.2, eyeY + eyeRadius * 2.2);
                ctx.stroke();
                break;
            case 'sleepy':
                // Peaceful sleeping line eyes - -
                ctx.beginPath();
                ctx.moveTo(radius - eyeOffsetX - eyeRadius, eyeY);
                ctx.lineTo(radius - eyeOffsetX + eyeRadius, eyeY);
                ctx.moveTo(radius + eyeOffsetX - eyeRadius, eyeY);
                ctx.lineTo(radius + eyeOffsetX + eyeRadius, eyeY);
                ctx.stroke();
                // Tiny resting mouth
                ctx.beginPath();
                ctx.arc(radius, eyeY + eyeRadius * 1.2, eyeRadius * 0.8, 0, Math.PI);
                ctx.stroke();
                // Cute "Z" floating above cheek
                ctx.font = `bold ${Math.max(8, radius * 0.28)}px sans-serif`;
                ctx.fillStyle = '#7E57C2';
                ctx.fillText('z', radius + eyeOffsetX * 1.3, eyeY - eyeRadius * 1.6);
                break;
            case 'normal':
            default:
                // Glossy anime eyes
                ctx.beginPath();
                ctx.arc(radius - eyeOffsetX, eyeY, eyeRadius, 0, Math.PI * 2);
                ctx.arc(radius + eyeOffsetX, eyeY, eyeRadius, 0, Math.PI * 2);
                ctx.fill();
                // Eye highlights
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath();
                ctx.arc(radius - eyeOffsetX - eyeRadius * 0.3, eyeY - eyeRadius * 0.3, eyeRadius * 0.4, 0, Math.PI * 2);
                ctx.arc(radius + eyeOffsetX - eyeRadius * 0.3, eyeY - eyeRadius * 0.3, eyeRadius * 0.4, 0, Math.PI * 2);
                ctx.fill();
                // Cute smile
                ctx.beginPath();
                ctx.arc(radius, eyeY + eyeRadius * 1.1, eyeRadius * 0.9, 0.2, Math.PI - 0.2);
                ctx.stroke();
                break;
        }
        ctx.restore();
    }
    drawAccessory(ctx, accessory, x, y, radius) {
        ctx.save();
        ctx.translate(x, y);
        // Map accessory names to preloaded high-res accessory assets (Section 23)
        const accMap = {
            crown: 'acc_crown',
            halo: 'acc_halo',
            crystal_facets: 'acc_crystal',
            crystals: 'acc_crystal',
            crystal: 'acc_crystal',
            star_ring: 'acc_star',
            stars: 'acc_star',
            star: 'acc_star',
            flower: 'acc_flower',
            flowers: 'acc_flower',
            tiny_wings: 'acc_wings',
            wings: 'acc_wings',
            horns: 'acc_horns',
            gem: 'acc_gem'
        };
        const texKey = accMap[accessory];
        if (texKey && this.textures.exists(texKey)) {
            try {
                const tex = this.textures.get(texKey);
                if (tex && tex.key !== '__MISSING') {
                    const img = tex.getSourceImage();
                    if (img) {
                        const accSize = Math.round(radius * 0.95);
                        ctx.drawImage(img, -accSize / 2, -accSize / 2, accSize, accSize);
                        ctx.restore();
                        return;
                    }
                }
            }
            catch { }
        }
        const scale = Math.max(0.6, radius / 35);
        switch (accessory) {
            case 'crown':
                ctx.fillStyle = '#FFD700';
                ctx.strokeStyle = '#B78103';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(-10 * scale, 0);
                ctx.lineTo(-8 * scale, -10 * scale);
                ctx.lineTo(-3 * scale, -4 * scale);
                ctx.lineTo(0, -12 * scale);
                ctx.lineTo(3 * scale, -4 * scale);
                ctx.lineTo(8 * scale, -10 * scale);
                ctx.lineTo(10 * scale, 0);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                break;
            case 'halo':
                ctx.strokeStyle = '#FFEE58';
                ctx.lineWidth = 2.5 * scale;
                ctx.beginPath();
                ctx.ellipse(0, -6 * scale, 12 * scale, 4 * scale, 0, 0, Math.PI * 2);
                ctx.stroke();
                break;
            case 'tiny_wings':
            case 'crystal_facets':
                ctx.fillStyle = '#B3E5FC';
                ctx.strokeStyle = '#0288D1';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(-12 * scale, -2 * scale);
                ctx.lineTo(0, -8 * scale);
                ctx.lineTo(12 * scale, -2 * scale);
                ctx.lineTo(0, 4 * scale);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                break;
            case 'star_ring':
            case 'stars':
                ctx.fillStyle = '#FFF59D';
                ctx.strokeStyle = '#FBC02D';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(0, -6 * scale, 5 * scale, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                break;
            default:
                ctx.fillStyle = '#FF80AB';
                ctx.beginPath();
                ctx.arc(0, -4 * scale, 4 * scale, 0, Math.PI * 2);
                ctx.fill();
                break;
        }
        ctx.restore();
    }
    destroyEraTextures(era) {
        const expressions = ['normal', 'happy', 'worried', 'sleepy'];
        TiersConfig.forEach((t) => {
            expressions.forEach((expr) => {
                const key = `pet_${t.tier}_era_${era}_${expr}`;
                if (this.textures.exists(key)) {
                    this.textures.remove(key);
                }
            });
        });
    }
}
