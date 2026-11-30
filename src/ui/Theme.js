/**
 * Theme.ts — Pet Evolution Design Tokens
 * Style: Claymorphism — Soft 3D, Chunky, Bubbly, Kawaii
 * Inspiration: Floofies + Fruit Merge
 */
export const Theme = {
    colors: {
        // Primary palette
        primary: 0xEC4899, // Hot Pink
        primaryDark: 0xBE185D, // Deep Pink (border/shadow)
        primaryLight: 0xFCE7F3, // Blush (highlight)
        // Secondary
        secondary: 0x8B5CF6, // Purple
        secondaryDark: 0x6D28D9, // Deep Purple
        secondaryLight: 0xEDE9FE, // Lavender
        // Accent / CTA
        accent: 0xF59E0B, // Gold
        accentDark: 0xD97706, // Dark Gold (border)
        accentLight: 0xFEF3C7, // Pale Gold
        // Backgrounds
        bg: 0xFDF2F8, // Blush White
        bgDeep: 0xFAE8FF, // Soft Magenta
        card: 0xFFFFFF, // Pure White card
        cardSoft: 0xFFF8F0, // Warm White card
        // Success / Danger
        success: 0x10B981, // Mint Green
        successDark: 0x059669,
        successLight: 0xD1FAE5,
        danger: 0xEF4444, // Red
        dangerDark: 0xDC2626,
        // Text
        textDark: 0x2D1B69, // Deep Indigo
        textMid: 0x7C3AED, // Purple
        textLight: 0xC084FC, // Soft Purple
        textWhite: 0xFFFFFF,
        // Claymorphism shadows (tinted, not black)
        shadowPink: 0xBE185D, // Pink shadow offset
        shadowPurple: 0x5B21B6, // Purple shadow offset
        shadowGold: 0xB45309, // Gold shadow offset
        shadowGreen: 0x065F46,
        // UI helpers
        white: 0xFFFFFF,
        black: 0x000000,
        overlay: 0x1A0A2E, // Dark overlay
        // Topbar
        topbar: 0xFFFFFF,
        topbarBorder: 0xFCE7F3,
    },
    fonts: {
        heading: '"Trebuchet MS", "Segoe UI", system-ui, sans-serif',
        body: '"Segoe UI", system-ui, sans-serif',
        display: '"Trebuchet MS", "Segoe UI", system-ui, sans-serif',
    },
    // Border radius presets
    radius: {
        xs: 8,
        sm: 12,
        md: 20,
        lg: 28,
        xl: 36,
        pill: 28, // safe pill radius (always clamp to height/2 in components)
    },
    // Claymorphism border width
    borderWidth: 4,
    borderWidthSm: 3,
    // Claymorphism shadow offsets
    shadowOffset: {
        sm: 4,
        md: 6,
        lg: 8,
    },
    // Font sizes (px strings for Phaser text)
    fontSize: {
        xs: '14px',
        sm: '18px',
        md: '24px',
        lg: '32px',
        xl: '40px',
        xxl: '52px',
        hero: '64px',
    },
    // Animation timing (ms)
    anim: {
        fast: 150,
        normal: 280,
        slow: 450,
        bounce: 380,
    },
    // Tween eases
    ease: {
        bounce: 'Back.easeOut',
        spring: 'Cubic.easeOut',
        smooth: 'Sine.easeInOut',
        sharp: 'Quad.easeOut',
    },
};
/** Helper: Darken a Phaser hex color (simple brightness shift) */
export function darken(color, amount = 0.15) {
    const r = ((color >> 16) & 0xff) * (1 - amount);
    const g = ((color >> 8) & 0xff) * (1 - amount);
    const b = ((color) & 0xff) * (1 - amount);
    return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
}
/** Helper: Clamp corner radius to prevent Phaser WebGL polygon inversion */
export function safeRadius(radius, width, height) {
    return Math.max(0, Math.min(radius, Math.floor(Math.min(width, height) / 2)));
}
/** Helper: Phaser number color → CSS hex string */
export function toCSS(color) {
    return '#' + color.toString(16).padStart(6, '0').toUpperCase();
}
/** Button variant presets for claymorphism */
export const ButtonVariant = {
    primary: {
        fill: Theme.colors.primary,
        border: Theme.colors.primaryDark,
        shadow: Theme.colors.shadowPink,
        textColor: toCSS(Theme.colors.textWhite),
    },
    gold: {
        fill: Theme.colors.accent,
        border: Theme.colors.accentDark,
        shadow: Theme.colors.shadowGold,
        textColor: toCSS(Theme.colors.textDark),
    },
    purple: {
        fill: Theme.colors.secondary,
        border: Theme.colors.secondaryDark,
        shadow: Theme.colors.shadowPurple,
        textColor: toCSS(Theme.colors.textWhite),
    },
    success: {
        fill: Theme.colors.success,
        border: Theme.colors.successDark,
        shadow: Theme.colors.shadowGreen,
        textColor: toCSS(Theme.colors.textWhite),
    },
    ghost: {
        fill: Theme.colors.white,
        border: Theme.colors.primary,
        shadow: Theme.colors.shadowPink,
        textColor: toCSS(Theme.colors.primary),
    },
};
