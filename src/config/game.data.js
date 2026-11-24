export default {
  "canvas": {
    "width": 720,
    "height": 1280
  },
  "physics": {
    "gravityY": 1.10,
    "positionIterations": 10,
    "velocityIterations": 8,
    "restitution": 0.12,
    "friction": 0.35,
    "frictionStatic": 0.6,
    "frictionAir": 0.008,
    "density": 0.0012,
    "bodyRadiusRatio": 0.95
  },
  "jar": {
    "spriteX": 10,
    "spriteY": 235,
    "spriteWidth": 700,
    "spriteHeight": 900,
    "leftWallX": 80,
    "rightWallX": 642,
    "floorY": 966,
    "dangerLineY": 454,
    "spawnY": 212,
    "dropClampMin": 80,
    "dropClampMax": 642,
    "wallThickness": 40
  },
  "gameplay": {
    "dropCooldownMs": 450,
    "dangerSettledAgeMs": 1500,
    "dangerSettledSpeed": 1.5,
    "dangerTimerLimitMs": 2000,
    "comboWindowMs": 700,
    "maxCombo": 5,
    "ascensionScoreBonusPerEra": 1000,
    "ascensionCoinsBonus": 20,
    "ascensionCleanseMaxTier": 4,
    "maxSameTierInRow": 3
  }
}
;