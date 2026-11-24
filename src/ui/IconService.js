export class IconService {
    /**
     * Generates all Lucide-style icon textures into Phaser's TextureManager.
     */
    static generateAll(textures) {
        const size = 64; // 64x64 canvas for high-DPI sharpness
        // Define colors to generate
        const variants = [
            { suffix: 'white', color: '#FFFFFF' },
            { suffix: 'dark', color: '#2D1B69' },
            { suffix: 'pink', color: '#EC4899' },
            { suffix: 'purple', color: '#8B5CF6' },
            { suffix: 'gold', color: '#F59E0B' },
            { suffix: 'green', color: '#10B981' },
            { suffix: 'red', color: '#EF4444' },
        ];
        const icons = {
            play: IconService.drawPlay,
            book: IconService.drawBook,
            gift: IconService.drawGift,
            settings: IconService.drawSettings,
            target: IconService.drawTarget,
            trophy: IconService.drawTrophy,
            home: IconService.drawHome,
            refresh: IconService.drawRefresh,
            pause: IconService.drawPause,
            heart: IconService.drawHeart,
            shield: IconService.drawShield,
            video: IconService.drawVideo,
            shake: IconService.drawShake,
            pop: IconService.drawPop,
            arrowup: IconService.drawArrowUp,
        };
        for (const [name, drawFn] of Object.entries(icons)) {
            for (const variant of variants) {
                const key = `lucide_${name}_${variant.suffix}`;
                if (textures.exists(key))
                    continue;
                const canvas = document.createElement('canvas');
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.clearRect(0, 0, size, size);
                    ctx.strokeStyle = variant.color;
                    ctx.fillStyle = variant.color;
                    ctx.lineWidth = 4.5;
                    ctx.lineCap = 'round';
                    ctx.lineJoin = 'round';
                    drawFn(ctx, size, variant.color);
                    textures.addCanvas(key, canvas);
                }
            }
        }
    }
    // ── 1. Lucide Play (crisp filled rounded triangle) ──────────────────────
    static drawPlay(ctx, s, color) {
        const pad = s * 0.22;
        const left = pad + 4;
        const right = s - pad;
        const top = pad;
        const bottom = s - pad;
        const midY = s / 2;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(left, top + 4);
        ctx.quadraticCurveTo(left, top, left + 4, top + 2);
        ctx.lineTo(right - 3, midY - 2);
        ctx.quadraticCurveTo(right + 1, midY, right - 3, midY + 2);
        ctx.lineTo(left + 4, bottom - 2);
        ctx.quadraticCurveTo(left, bottom, left, bottom - 4);
        ctx.closePath();
        ctx.fill();
    }
    // ── 2. Lucide Book (open book pages) ───────────────────────────────────
    static drawBook(ctx, s) {
        const m = s * 0.16; // margin
        const midX = s / 2;
        const top = m + 4;
        const bot = s - m - 2;
        // Left page
        ctx.beginPath();
        ctx.moveTo(midX, bot - 4);
        ctx.lineTo(midX, top + 6);
        ctx.bezierCurveTo(midX - 8, top, m + 4, top, m, top + 6);
        ctx.lineTo(m, bot);
        ctx.bezierCurveTo(m + 4, bot - 6, midX - 8, bot - 6, midX, bot);
        ctx.stroke();
        // Right page
        ctx.beginPath();
        ctx.moveTo(midX, bot - 4);
        ctx.lineTo(midX, top + 6);
        ctx.bezierCurveTo(midX + 8, top, s - m - 4, top, s - m, top + 6);
        ctx.lineTo(s - m, bot);
        ctx.bezierCurveTo(s - m - 4, bot - 6, midX + 8, bot - 6, midX, bot);
        ctx.stroke();
    }
    // ── 3. Lucide Gift (box + ribbon + bow) ─────────────────────────────────
    static drawGift(ctx, s) {
        const left = s * 0.2;
        const right = s * 0.8;
        const midX = s / 2;
        const boxTop = s * 0.44;
        const boxBot = s * 0.82;
        const lidTop = s * 0.32;
        // Box body
        ctx.beginPath();
        ctx.roundRect(left + 4, boxTop, right - left - 8, boxBot - boxTop, 4);
        ctx.stroke();
        // Lid
        ctx.beginPath();
        ctx.roundRect(left, lidTop, right - left, boxTop - lidTop, 3);
        ctx.stroke();
        // Vertical ribbon
        ctx.beginPath();
        ctx.moveTo(midX, lidTop);
        ctx.lineTo(midX, boxBot);
        ctx.stroke();
        // Bow loops on top
        ctx.beginPath();
        ctx.moveTo(midX, lidTop);
        ctx.bezierCurveTo(midX - 14, lidTop - 14, midX - 6, lidTop - 18, midX, lidTop);
        ctx.bezierCurveTo(midX + 6, lidTop - 18, midX + 14, lidTop - 14, midX, lidTop);
        ctx.stroke();
    }
    // ── 4. Lucide Settings (clean 6-tooth gear) ─────────────────────────────
    static drawSettings(ctx, s) {
        const cx = s / 2;
        const cy = s / 2;
        const teeth = 6;
        const rOuter = s * 0.36;
        const rInner = s * 0.28;
        const rHole = s * 0.12;
        ctx.beginPath();
        for (let i = 0; i < teeth * 2; i++) {
            const angle = (i * Math.PI) / teeth - Math.PI / 2;
            const r = i % 2 === 0 ? rOuter : rInner;
            const x = cx + Math.cos(angle) * r;
            const y = cy + Math.sin(angle) * r;
            if (i === 0)
                ctx.moveTo(x, y);
            else
                ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
        // Center hole
        ctx.beginPath();
        ctx.arc(cx, cy, rHole, 0, Math.PI * 2);
        ctx.stroke();
    }
    // ── 5. Lucide Target (concentric circles) ───────────────────────────────
    static drawTarget(ctx, s, color) {
        const cx = s / 2;
        const cy = s / 2;
        // Outer circle
        ctx.beginPath();
        ctx.arc(cx, cy, s * 0.36, 0, Math.PI * 2);
        ctx.stroke();
        // Mid circle
        ctx.beginPath();
        ctx.arc(cx, cy, s * 0.22, 0, Math.PI * 2);
        ctx.stroke();
        // Bullseye dot (filled)
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx, cy, s * 0.08, 0, Math.PI * 2);
        ctx.fill();
    }
    // ── 6. Lucide Trophy (cup + handles + base) ─────────────────────────────
    static drawTrophy(ctx, s) {
        const cx = s / 2;
        const top = s * 0.18;
        const cupW = s * 0.24;
        const cupBot = s * 0.52;
        // Cup bowl
        ctx.beginPath();
        ctx.moveTo(cx - cupW, top);
        ctx.lineTo(cx + cupW, top);
        ctx.lineTo(cx + cupW * 0.7, cupBot);
        ctx.quadraticCurveTo(cx, cupBot + 8, cx - cupW * 0.7, cupBot);
        ctx.closePath();
        ctx.stroke();
        // Handles
        ctx.beginPath();
        ctx.moveTo(cx - cupW, top + 4);
        ctx.bezierCurveTo(cx - cupW - 12, top + 4, cx - cupW - 12, cupBot - 4, cx - cupW * 0.6, cupBot);
        ctx.moveTo(cx + cupW, top + 4);
        ctx.bezierCurveTo(cx + cupW + 12, top + 4, cx + cupW + 12, cupBot - 4, cx + cupW * 0.6, cupBot);
        ctx.stroke();
        // Stem and base
        ctx.beginPath();
        ctx.moveTo(cx, cupBot + 4);
        ctx.lineTo(cx, s * 0.74);
        ctx.moveTo(cx - s * 0.22, s * 0.82);
        ctx.lineTo(cx + s * 0.22, s * 0.82);
        ctx.moveTo(cx - s * 0.16, s * 0.74);
        ctx.lineTo(cx + s * 0.16, s * 0.74);
        ctx.stroke();
    }
    // ── 7. Lucide Home (house outline) ─────────────────────────────────────
    static drawHome(ctx, s) {
        const cx = s / 2;
        const top = s * 0.18;
        const w = s * 0.3;
        const wallTop = s * 0.44;
        const bot = s * 0.82;
        // Roof
        ctx.beginPath();
        ctx.moveTo(cx, top);
        ctx.lineTo(cx + w + 4, wallTop + 2);
        ctx.lineTo(cx - w - 4, wallTop + 2);
        ctx.closePath();
        ctx.stroke();
        // Walls & door
        ctx.beginPath();
        ctx.moveTo(cx - w, wallTop);
        ctx.lineTo(cx - w, bot);
        ctx.lineTo(cx + w, bot);
        ctx.lineTo(cx + w, wallTop);
        // Door
        ctx.moveTo(cx - 8, bot);
        ctx.lineTo(cx - 8, bot - 16);
        ctx.lineTo(cx + 8, bot - 16);
        ctx.lineTo(cx + 8, bot);
        ctx.stroke();
    }
    // ── 8. Lucide Refresh / Rotate (circular arrow) ────────────────────────
    static drawRefresh(ctx, s) {
        const cx = s / 2;
        const cy = s / 2;
        const r = s * 0.28;
        ctx.beginPath();
        ctx.arc(cx, cy, r, -Math.PI * 0.7, Math.PI * 0.85);
        ctx.stroke();
        // Arrowhead at top
        const ax = cx + Math.cos(-Math.PI * 0.7) * r;
        const ay = cy + Math.sin(-Math.PI * 0.7) * r;
        ctx.beginPath();
        ctx.moveTo(ax - 2, ay - 10);
        ctx.lineTo(ax + 3, ay + 1);
        ctx.lineTo(ax - 9, ay + 2);
        ctx.stroke();
    }
    // ── 9. Lucide Pause (two vertical rounded bars) ────────────────────────
    static drawPause(ctx, s, color) {
        const cx = s / 2;
        const top = s * 0.22;
        const h = s * 0.56;
        const barW = 7;
        const gap = 12;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(cx - gap / 2 - barW, top, barW, h, 3.5);
        ctx.roundRect(cx + gap / 2, top, barW, h, 3.5);
        ctx.fill();
    }
    // ── 10. Lucide Heart (smooth bezier heart) ─────────────────────────────
    static drawHeart(ctx, s, color) {
        const cx = s / 2;
        const cy = s * 0.44;
        const w = s * 0.26;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(cx, cy + w);
        ctx.bezierCurveTo(cx - w, cy, cx - w, cy - w * 0.8, cx - w * 0.5, cy - w);
        ctx.bezierCurveTo(cx, cy - w, cx, cy - w * 0.4, cx, cy - w * 0.3);
        ctx.bezierCurveTo(cx, cy - w * 0.4, cx, cy - w, cx + w * 0.5, cy - w);
        ctx.bezierCurveTo(cx + w, cy - w * 0.8, cx + w, cy, cx, cy + w);
        ctx.closePath();
        ctx.fill();
    }
    // ── 11. Lucide Shield (guardian shield) ────────────────────────────────
    static drawShield(ctx, s) {
        const cx = s / 2;
        const top = s * 0.2;
        const bot = s * 0.82;
        const w = s * 0.28;
        ctx.beginPath();
        ctx.moveTo(cx, top);
        ctx.lineTo(cx + w, top + 6);
        ctx.quadraticCurveTo(cx + w, s * 0.56, cx, bot);
        ctx.quadraticCurveTo(cx - w, s * 0.56, cx - w, top + 6);
        ctx.closePath();
        ctx.stroke();
    }
    // ── 12. Lucide Video (camera rectangle + lens triangle) ────────────────
    static drawVideo(ctx, s) {
        const left = s * 0.18;
        const top = s * 0.32;
        const boxW = s * 0.42;
        const boxH = s * 0.36;
        ctx.beginPath();
        ctx.roundRect(left, top, boxW, boxH, 4);
        ctx.stroke();
        // Lens
        const lensX = left + boxW;
        ctx.beginPath();
        ctx.moveTo(lensX + 2, top + 6);
        ctx.lineTo(s * 0.82, top);
        ctx.lineTo(s * 0.82, top + boxH);
        ctx.lineTo(lensX + 2, top + boxH - 6);
        ctx.closePath();
        ctx.stroke();
    }
    // ── 13. Lucide Shake (jar + left/right vibration waves) ────────────────
    static drawShake(ctx, s) {
        const cx = s / 2;
        const cy = s / 2;
        // Center mini jar body (tilted slightly)
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.18);
        ctx.beginPath();
        ctx.roundRect(-10, -12, 20, 26, 5);
        ctx.stroke();
        // Lid line
        ctx.beginPath();
        ctx.moveTo(-12, -12);
        ctx.lineTo(12, -12);
        ctx.stroke();
        ctx.restore();
        // Left shake wave
        ctx.beginPath();
        ctx.moveTo(s * 0.16, cy - 10);
        ctx.lineTo(s * 0.11, cy);
        ctx.lineTo(s * 0.16, cy + 10);
        ctx.stroke();
        // Right shake wave
        ctx.beginPath();
        ctx.moveTo(s * 0.84, cy - 10);
        ctx.lineTo(s * 0.89, cy);
        ctx.lineTo(s * 0.84, cy + 10);
        ctx.stroke();
    }
    // ── 14. Lucide Pop (crisp 4-point sparkle burst + mini star) ───────────
    static drawPop(ctx, s, color) {
        const cx = s * 0.46;
        const cy = s * 0.52;
        const outer = s * 0.30;
        const inner = s * 0.10;
        ctx.fillStyle = color;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
            const r = i % 2 === 0 ? outer : inner;
            const a = (i * Math.PI) / 4 - Math.PI / 2;
            const px = cx + Math.cos(a) * r;
            const py = cy + Math.sin(a) * r;
            if (i === 0)
                ctx.moveTo(px, py);
            else
                ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        // Small accent sparkle top-right
        const sx = s * 0.78;
        const sy = s * 0.24;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 7);
        ctx.lineTo(sx, sy + 7);
        ctx.moveTo(sx - 7, sy);
        ctx.lineTo(sx + 7, sy);
        ctx.stroke();
    }
    // ── 15. Lucide ArrowUp (double upward upgrade chevrons) ────────────────
    static drawArrowUp(ctx, s) {
        const cx = s / 2;
        // Upper chevron
        ctx.beginPath();
        ctx.moveTo(cx - 14, s * 0.44);
        ctx.lineTo(cx, s * 0.24);
        ctx.lineTo(cx + 14, s * 0.44);
        ctx.stroke();
        // Lower chevron
        ctx.beginPath();
        ctx.moveTo(cx - 14, s * 0.72);
        ctx.lineTo(cx, s * 0.52);
        ctx.lineTo(cx + 14, s * 0.72);
        ctx.stroke();
    }
}
