export class AnalyticsService {
    static instance = null;
    eventLog = [];
    isDebug;
    constructor(isDebug = true) {
        this.isDebug = isDebug;
    }
    static getInstance() {
        if (!AnalyticsService.instance) {
            AnalyticsService.instance = new AnalyticsService();
        }
        return AnalyticsService.instance;
    }
    logEvent(name, params) {
        const entry = {
            name,
            params,
            timestamp: Date.now()
        };
        this.eventLog.push(entry);
        if (this.isDebug) {
            // In development, log to console
            // console.debug(`[Analytics] ${name}`, params);
        }
        // If Capacitor Firebase Analytics plugin or window.gtag is available on device:
        try {
            if (typeof window !== 'undefined' && window.gtag) {
                window.gtag('event', name, params);
            }
        }
        catch {
            // Ignore
        }
    }
    getLoggedEvents() {
        return [...this.eventLog];
    }
    clearEvents() {
        this.eventLog = [];
    }
}
export const analytics = AnalyticsService.getInstance();
