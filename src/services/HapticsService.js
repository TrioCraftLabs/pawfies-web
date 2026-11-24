import { Haptics, ImpactStyle, NotificationType } from './web-native.js';
export class HapticsService {
    enabled = true;
    constructor(initialEnabled = true) {
        this.enabled = initialEnabled;
    }
    setEnabled(enabled) {
        this.enabled = enabled;
    }
    isEnabled() {
        return this.enabled;
    }
    async light() {
        if (!this.enabled)
            return;
        try {
            await Haptics.impact({ style: ImpactStyle.Light });
        }
        catch {
            if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                navigator.vibrate(15);
            }
        }
    }
    async medium() {
        if (!this.enabled)
            return;
        try {
            await Haptics.impact({ style: ImpactStyle.Medium });
        }
        catch {
            if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                navigator.vibrate(30);
            }
        }
    }
    async heavy() {
        if (!this.enabled)
            return;
        try {
            await Haptics.impact({ style: ImpactStyle.Heavy });
        }
        catch {
            if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                navigator.vibrate(60);
            }
        }
    }
    async success() {
        if (!this.enabled)
            return;
        try {
            await Haptics.notification({ type: NotificationType.Success });
        }
        catch {
            if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                navigator.vibrate([30, 50, 40]);
            }
        }
    }
}
