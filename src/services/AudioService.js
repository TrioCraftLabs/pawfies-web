export class AudioService {
    ctx = null;
    soundManager = null;
    bgmSound = null;
    enabled = true;
    musicEnabled = true;
    constructor(initialEnabled = true, initialMusicEnabled = true) {
        this.enabled = initialEnabled;
        this.musicEnabled = initialMusicEnabled;
    }
    setSoundManager(sm) {
        this.soundManager = sm;
    }
    suspend() {
        try {
            this.stopBgm();
            if (this.ctx && this.ctx.state === 'running') {
                this.ctx.suspend().catch(() => { });
            }
        }
        catch { }
    }
    resume() {
        try {
            if (this.enabled && this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => { });
            }
        }
        catch { }
    }
    getAudioContext() {
        if (typeof window === 'undefined')
            return null;
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                this.ctx = new AudioCtx();
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => { });
        }
        return this.ctx;
    }
    setEnabled(enabled) {
        this.enabled = enabled;
    }
    isEnabled() {
        return this.enabled;
    }
    setMusicEnabled(enabled) {
        this.musicEnabled = enabled;
        if (!enabled) {
            this.stopBgm();
        }
        else {
            this.playBgm();
        }
    }
    isMusicEnabled() {
        return this.musicEnabled;
    }
    playBgm() {
        if (!this.musicEnabled)
            return;
        try {
            if (this.soundManager) {
                if (!this.bgmSound) {
                    if (this.soundManager.get('music_calm_loop')) {
                        this.bgmSound = this.soundManager.add('music_calm_loop', { loop: true, volume: 0.68 });
                    }
                }
                if (this.bgmSound && !this.bgmSound.isPlaying) {
                    this.bgmSound.play();
                }
            }
        }
        catch { }
    }
    stopBgm() {
        try {
            if (this.bgmSound && this.bgmSound.isPlaying) {
                this.bgmSound.stop();
            }
        }
        catch { }
    }
    playButton() {
        if (!this.enabled)
            return;
        if (this.soundManager && this.soundManager.get('sfx_button')) {
            try {
                this.soundManager.play('sfx_button', { volume: 0.9 });
                return;
            }
            catch { }
        }
        const ctx = this.getAudioContext();
        if (!ctx)
            return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const now = ctx.currentTime;
        osc.frequency.setValueAtTime(880, now);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.05);
    }
    playDrop() {
        if (!this.enabled)
            return;
        if (this.soundManager && this.soundManager.get('sfx_drop')) {
            try {
                this.soundManager.play('sfx_drop', { volume: 0.95 });
                return;
            }
            catch { }
        }
        const ctx = this.getAudioContext();
        if (!ctx)
            return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const now = ctx.currentTime;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.12);
        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.12);
    }
    playLand() {
        if (!this.enabled)
            return;
        const ctx = this.getAudioContext();
        if (!ctx)
            return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const now = ctx.currentTime;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(60, now + 0.08);
        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.08);
    }
    playMerge(tier) {
        if (!this.enabled)
            return;
        if (this.soundManager && this.soundManager.get('sfx_merge')) {
            try {
                const rate = Math.pow(1.06, Math.max(1, Math.min(12, tier)) - 1);
                this.soundManager.play('sfx_merge', { rate, volume: 1.0 });
                return;
            }
            catch { }
        }
        const ctx = this.getAudioContext();
        if (!ctx)
            return;
        const now = ctx.currentTime;
        const baseFreq = 280;
        const freq = baseFreq * Math.pow(1.09, Math.max(1, Math.min(12, tier)) - 1);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.15);
        gain.gain.setValueAtTime(0.42, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.25);
    }
    playCombo(combo) {
        if (!this.enabled || combo <= 1)
            return;
        if (this.soundManager && this.soundManager.get('sfx_combo')) {
            try {
                const rate = Math.min(1.5, 1 + combo * 0.1);
                this.soundManager.play('sfx_combo', { rate, volume: 1.0 });
                return;
            }
            catch { }
        }
        const ctx = this.getAudioContext();
        if (!ctx)
            return;
        const now = ctx.currentTime;
        const baseFreq = 440 + combo * 60;
        [0, 0.06, 0.12].forEach((offset, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            const freq = baseFreq * (1 + idx * 0.25);
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + offset);
            gain.gain.setValueAtTime(0.32, now + offset);
            gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.2);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + offset);
            osc.stop(now + offset + 0.2);
        });
    }
    playAscension() {
        if (!this.enabled)
            return;
        if (this.soundManager && this.soundManager.get('sfx_ascension')) {
            try {
                this.soundManager.play('sfx_ascension', { volume: 1.0 });
                return;
            }
            catch { }
        }
        const ctx = this.getAudioContext();
        if (!ctx)
            return;
        const now = ctx.currentTime;
        const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6 arpeggio
        notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            const start = now + idx * 0.1;
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, start);
            gain.gain.setValueAtTime(0.38, start);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 0.5);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(start);
            osc.stop(start + 0.5);
        });
    }
    playGameOver() {
        if (!this.enabled)
            return;
        const ctx = this.getAudioContext();
        if (!ctx)
            return;
        const now = ctx.currentTime;
        const notes = [392.0, 349.23, 311.13, 261.63]; // Descending
        notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            const start = now + idx * 0.15;
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, start);
            gain.gain.setValueAtTime(0.32, start);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(start);
            osc.stop(start + 0.35);
        });
    }
    playCoin() {
        if (!this.enabled)
            return;
        if (this.soundManager && this.soundManager.get('sfx_coin')) {
            try {
                this.soundManager.play('sfx_coin', { volume: 0.95 });
                return;
            }
            catch { }
        }
        const ctx = this.getAudioContext();
        if (!ctx)
            return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(987.77, now); // B5
        osc.frequency.setValueAtTime(1318.51, now + 0.08); // E6
        gain.gain.setValueAtTime(0.32, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.3);
    }
}
