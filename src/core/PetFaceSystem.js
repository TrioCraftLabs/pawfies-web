export class PetFaceSystem {
    static IDLE_SLEEPY_DELAY_MS = 6000;
    static HAPPY_DURATION_MS = 1200;
    static WORRIED_DISTANCE_BUFFER = 60; // Distance below danger line that triggers worried face
    /**
     * Evaluates the current face expression for a pet based on timing, speed, position, and danger line.
     */
    static evaluateExpression(currentTime, y, radius, speed, dangerLineY, state) {
        // 1. Happy state (from recent merge) takes priority
        if (currentTime < state.happyUntilTimestamp) {
            return 'happy';
        }
        // 2. Worried state if settled and near danger line
        const petTop = y - radius;
        if (speed < 1.5 && petTop < dangerLineY + this.WORRIED_DISTANCE_BUFFER) {
            return 'worried';
        }
        // 3. Movement check: if moving, update lastMovedTimestamp
        if (speed > 0.2) {
            state.lastMovedTimestamp = currentTime;
            return 'normal';
        }
        // 4. Sleepy state if idle for long enough
        if (currentTime - state.lastMovedTimestamp > this.IDLE_SLEEPY_DELAY_MS) {
            return 'sleepy';
        }
        return 'normal';
    }
    static createInitialState(currentTime) {
        return {
            expression: 'normal',
            happyUntilTimestamp: 0,
            lastMovedTimestamp: currentTime
        };
    }
    static triggerHappy(state, currentTime) {
        state.happyUntilTimestamp = currentTime + this.HAPPY_DURATION_MS;
        state.expression = 'happy';
    }
}
