import { EconomyConfigData } from '../config/index.js';
export class DailyRewardSystem {
    static STREAK_DAYS = 7;
    static CHEST_COINS = 3000;
    static STREAK_SAVER_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
    static getSchedule() {
        return EconomyConfigData.dailyReward?.rewards || [500, 750, 1000, 1000, 1500, 1500, 'chest'];
    }
    static getRewardForDay(dayIndex) {
        const schedule = this.getSchedule();
        const clampedDay = Math.max(1, Math.min(this.STREAK_DAYS, dayIndex));
        const val = schedule[clampedDay - 1];
        if (val === 'chest') {
            return { value: 'chest', coins: this.CHEST_COINS, isChest: true };
        }
        const coins = typeof val === 'number' ? val : 500;
        return { value: val, coins, isChest: false };
    }
    static formatDate(date) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }
    static getDayDifference(lastDateStr, currentDate) {
        if (!lastDateStr)
            return 1; // First time ever
        const [ly, lm, ld] = lastDateStr.split('-').map(Number);
        const last = new Date(ly, lm - 1, ld);
        const curr = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
        const diffMs = curr.getTime() - last.getTime();
        return Math.floor(diffMs / (24 * 60 * 60 * 1000));
    }
    static getTimeUntilMidnight(currentDate) {
        const tomorrow = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate() + 1);
        return Math.max(0, tomorrow.getTime() - currentDate.getTime());
    }
    static checkState(dailyData, now = new Date()) {
        const daysDiff = this.getDayDifference(dailyData.lastClaimDate, now);
        let status = 'READY';
        if (daysDiff === 0) {
            status = 'ALREADY_CLAIMED';
        }
        else if (daysDiff > 1) {
            status = 'MISSED_DAY';
        }
        // Determine current target day in 1..7 cycle
        let targetDay = 1;
        if (status === 'ALREADY_CLAIMED') {
            targetDay = ((dailyData.streak - 1) % this.STREAK_DAYS) + 1;
        }
        else if (status === 'READY') {
            targetDay = (dailyData.streak % this.STREAK_DAYS) + 1;
        }
        else {
            // MISSED_DAY
            targetDay = 1;
        }
        const reward = this.getRewardForDay(targetDay);
        const canUseStreakSaver = (now.getTime() >= dailyData.streakSaverAvailableAt);
        const timeUntilNextClaimMs = this.getTimeUntilMidnight(now);
        return {
            status,
            currentDay: targetDay,
            streak: dailyData.streak,
            rewardValue: reward.value,
            coins: reward.coins,
            isChest: reward.isChest,
            canUseStreakSaver,
            daysDiff,
            timeUntilNextClaimMs
        };
    }
    /**
     * Claims today's daily reward.
     * If doubleReward is true (via rewarded ad), coins are doubled.
     */
    static claim(dailyData, doubleReward = false, now = new Date()) {
        const state = this.checkState(dailyData, now);
        if (state.status === 'ALREADY_CLAIMED') {
            return { coinsAwarded: 0, newStreak: dailyData.streak, dayClaimed: state.currentDay };
        }
        let nextStreak = dailyData.streak + 1;
        if (state.status === 'MISSED_DAY') {
            nextStreak = 1;
        }
        dailyData.streak = nextStreak;
        dailyData.lastClaimDate = this.formatDate(now);
        const baseReward = this.getRewardForDay(((nextStreak - 1) % this.STREAK_DAYS) + 1);
        const coinsAwarded = doubleReward ? baseReward.coins * 2 : baseReward.coins;
        return {
            coinsAwarded,
            newStreak: dailyData.streak,
            dayClaimed: ((nextStreak - 1) % this.STREAK_DAYS) + 1
        };
    }
    /**
     * Saves the streak using the 14-day streak saver.
     * Sets cooldown to 14 days and transitions status to READY.
     */
    static useStreakSaver(dailyData, now = new Date()) {
        const state = this.checkState(dailyData, now);
        if (state.status !== 'MISSED_DAY' || !state.canUseStreakSaver) {
            return false;
        }
        dailyData.streakSaverAvailableAt = now.getTime() + this.STREAK_SAVER_COOLDOWN_MS;
        // Set lastClaimDate to yesterday so it counts as ready for the next streak day
        const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
        dailyData.lastClaimDate = this.formatDate(yesterday);
        return true;
    }
}
