export class DangerSystem {
    dangerTimerMs = 0;
    dangerLineY;
    settledAgeMs;
    settledSpeed;
    dangerLimitMs;
    constructor(dangerLineY = 454, settledAgeMs = 1500, settledSpeed = 1.5, dangerLimitMs = 2000) {
        this.dangerLineY = dangerLineY;
        this.settledAgeMs = settledAgeMs;
        this.settledSpeed = settledSpeed;
        this.dangerLimitMs = dangerLimitMs;
    }
    /**
     * Updates danger timer given active pets and elapsed delta time (dtMs).
     */
    update(pets, dtMs) {
        const dangerPets = [];
        for (const pet of pets) {
            if (pet.dead)
                continue;
            // Must be settled: not newly dropped and slow enough
            if (pet.ageMs >= this.settledAgeMs && pet.speed < this.settledSpeed) {
                if (pet.y - pet.radius < this.dangerLineY) {
                    dangerPets.push(pet.id);
                }
            }
        }
        const isDanger = dangerPets.length > 0;
        if (isDanger) {
            this.dangerTimerMs += dtMs;
        }
        else {
            this.dangerTimerMs = 0;
        }
        const isGameOver = this.dangerTimerMs >= this.dangerLimitMs;
        return {
            isDanger,
            dangerTimerMs: this.dangerTimerMs,
            isGameOver,
            dangerPets
        };
    }
    getDangerTimer() {
        return this.dangerTimerMs;
    }
    reset() {
        this.dangerTimerMs = 0;
    }
}
