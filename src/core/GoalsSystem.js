import { getTierConfig } from '../config/index.js';
export class GoalsSystem {
    static DAILY_CHEST_COINS = 1000;
    static formatDate(date) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }
    /**
     * Generates 3 daily goals scaled by bestEra and bestScore.
     */
    static generateDailyGoals(bestEra, bestScore, dateStr) {
        // Deterministic seed based on date string
        let seed = 0;
        for (let i = 0; i < dateStr.length; i++) {
            seed = (seed * 31 + dateStr.charCodeAt(i)) >>> 0;
        }
        const targetTier = Math.min(10, Math.max(2, (seed % 4) + Math.min(bestEra, 5)));
        const targetPetCfg = getTierConfig(targetTier);
        const petTargetCount = (seed % 3) + 2; // 2 to 4 pets
        const targetEra = Math.max(2, Math.min(bestEra, 6));
        const baseScoreTarget = bestScore > 1000
            ? Math.max(1000, Math.floor((bestScore * 0.5) / 500) * 500)
            : 1500;
        const goal1 = {
            id: `goal_pet_${dateStr}`,
            type: 'create_pet',
            description: `Create ${petTargetCount} ${targetPetCfg.name}s`,
            target: petTargetCount,
            current: 0,
            completed: false,
            rewardCoins: 250,
            targetTier
        };
        const goal2 = {
            id: `goal_score_${dateStr}`,
            type: 'score_run',
            description: `Score ${baseScoreTarget} points in a run`,
            target: baseScoreTarget,
            current: 0,
            completed: false,
            rewardCoins: 300
        };
        const goal3 = (seed % 2 === 0)
            ? {
                id: `goal_era_${dateStr}`,
                type: 'reach_era',
                description: `Reach Era ${targetEra}`,
                target: targetEra,
                current: 0,
                completed: false,
                rewardCoins: 350
            }
            : {
                id: `goal_combo_${dateStr}`,
                type: 'combo_merge',
                description: `Achieve a Combo x3`,
                target: 3,
                current: 0,
                completed: false,
                rewardCoins: 300
            };
        return [goal1, goal2, goal3];
    }
    /**
     * Refreshes goals if the date has changed.
     */
    static syncDailyGoals(goalsData, bestEra, bestScore, now = new Date()) {
        const todayStr = this.formatDate(now);
        if (goalsData.date !== todayStr || !goalsData.items || goalsData.items.length === 0) {
            goalsData.date = todayStr;
            goalsData.items = this.generateDailyGoals(bestEra, bestScore, todayStr);
            goalsData.chestClaimed = false;
            return true;
        }
        return false;
    }
    static onPetCreated(goalsData, tier) {
        const updated = [];
        for (const goal of goalsData.items) {
            if (goal.type === 'create_pet' && goal.targetTier === tier && !goal.completed) {
                goal.current = Math.min(goal.target, goal.current + 1);
                if (goal.current >= goal.target) {
                    goal.completed = true;
                    updated.push(goal);
                }
            }
        }
        return updated;
    }
    static onScoreAchieved(goalsData, score) {
        const updated = [];
        for (const goal of goalsData.items) {
            if (goal.type === 'score_run' && !goal.completed) {
                if (score >= goal.target) {
                    goal.current = goal.target;
                    goal.completed = true;
                    updated.push(goal);
                }
                else if (score > goal.current) {
                    goal.current = score;
                }
            }
        }
        return updated;
    }
    static onEraReached(goalsData, era) {
        const updated = [];
        for (const goal of goalsData.items) {
            if (goal.type === 'reach_era' && !goal.completed) {
                if (era >= goal.target) {
                    goal.current = goal.target;
                    goal.completed = true;
                    updated.push(goal);
                }
                else if (era > goal.current) {
                    goal.current = era;
                }
            }
        }
        return updated;
    }
    static onComboAchieved(goalsData, combo) {
        const updated = [];
        for (const goal of goalsData.items) {
            if (goal.type === 'combo_merge' && !goal.completed) {
                if (combo >= goal.target) {
                    goal.current = goal.target;
                    goal.completed = true;
                    updated.push(goal);
                }
            }
        }
        return updated;
    }
    static areAllGoalsCompleted(goalsData) {
        if (!goalsData.items || goalsData.items.length === 0)
            return false;
        return goalsData.items.every((g) => g.completed);
    }
    static claimChest(goalsData) {
        if (this.areAllGoalsCompleted(goalsData) && !goalsData.chestClaimed) {
            goalsData.chestClaimed = true;
            return this.DAILY_CHEST_COINS;
        }
        return 0;
    }
}
