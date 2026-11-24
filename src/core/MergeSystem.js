export class MergeSystem {
    queue = [];
    mergedInFrame = new Set();
    /**
     * Registers a collision between two pets. Returns true if queued.
     * Supports standard matching tiers and M3 Wild pet logic.
     */
    handleCollision(a, b) {
        if (a.dead || b.dead) {
            return false;
        }
        if (this.mergedInFrame.has(a.id) || this.mergedInFrame.has(b.id)) {
            return false;
        }
        // Normal merge: tiers match
        // Wild mutator (M3): merges with any pet one tier above or equal
        const isWildMerge = (a.mutation === 'wild' && (b.tier === a.tier || b.tier === a.tier + 1)) ||
            (b.mutation === 'wild' && (a.tier === b.tier || a.tier === b.tier + 1));
        const canMerge = a.tier === b.tier || isWildMerge;
        if (!canMerge) {
            return false;
        }
        // Immediately mark both as dead so they don't collide with others this frame
        a.dead = true;
        b.dead = true;
        this.mergedInFrame.add(a.id);
        this.mergedInFrame.add(b.id);
        this.queue.push([a, b]);
        return true;
    }
    /**
     * Evaluates a Bomb pet explosion (M2) on first contact.
     * Returns list of neighbor pets within radius to be popped.
     */
    static evaluateBombExplosion(bombPet, allPets, explosionRadius = 90) {
        const victims = [];
        const rSq = explosionRadius * explosionRadius;
        for (const pet of allPets) {
            if (pet.id === bombPet.id || pet.dead)
                continue;
            const dx = pet.x - bombPet.x;
            const dy = pet.y - bombPet.y;
            if (dx * dx + dy * dy <= rSq) {
                pet.dead = true;
                victims.push(pet);
            }
        }
        return victims;
    }
    /**
     * Processes all queued merges. Call this during the game update step.
     */
    processQueue() {
        const results = [];
        while (this.queue.length > 0) {
            const pair = this.queue.shift();
            if (!pair)
                break;
            const [a, b] = pair;
            const isAscension = a.tier === 12 && b.tier === 12;
            const baseHighestTier = Math.max(a.tier, b.tier);
            const newTier = isAscension ? 12 : Math.min(12, baseHighestTier + 1);
            const x = (a.x + b.x) / 2;
            const y = (a.y + b.y) / 2;
            const vx = (a.vx + b.vx) / 2;
            const vy = (a.vy + b.vy) / 2;
            const isShiny = a.isShiny || b.isShiny;
            const isLucky = a.mutation === 'lucky' || b.mutation === 'lucky';
            results.push({
                isAscension,
                parentAId: a.id,
                parentBId: b.id,
                newTier,
                x,
                y,
                vx,
                vy,
                isShiny,
                isLucky,
                mutation: null
            });
        }
        this.mergedInFrame.clear();
        return results;
    }
    clear() {
        this.queue = [];
        this.mergedInFrame.clear();
    }
}
