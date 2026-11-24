import { Preferences } from './web-native.js';
export class CapacitorStorageProvider {
    hasCapacitor;
    constructor() {
        this.hasCapacitor = typeof window !== 'undefined' && 'Capacitor' in window;
    }
    async getItem(key) {
        try {
            if (this.hasCapacitor) {
                const { value } = await Preferences.get({ key });
                if (value !== null)
                    return value;
            }
        }
        catch {
            // Fallback to localStorage
        }
        if (typeof localStorage !== 'undefined') {
            try {
                return localStorage.getItem(key);
            }
            catch {
                return null;
            }
        }
        return null;
    }
    async setItem(key, value) {
        try {
            if (this.hasCapacitor) {
                await Preferences.set({ key, value });
            }
        }
        catch {
            // Fallback to localStorage
        }
        if (typeof localStorage !== 'undefined') {
            try {
                localStorage.setItem(key, value);
            }
            catch {
                // Storage full or unavailable
            }
        }
    }
    async removeItem(key) {
        try {
            if (this.hasCapacitor) {
                await Preferences.remove({ key });
            }
        }
        catch {
            // Fallback
        }
        if (typeof localStorage !== 'undefined') {
            try {
                localStorage.removeItem(key);
            }
            catch {
                // Ignore
            }
        }
    }
}
export const defaultStorageProvider = new CapacitorStorageProvider();
