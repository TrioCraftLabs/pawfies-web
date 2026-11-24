export default {
  "mutators": [
    {
      "id": "M1",
      "name": "Lucky pet",
      "description": "5% of spawns are Lucky (golden star badge): merging it gives x2 points",
      "baseChance": 0.03,
      "perEraChance": 0.005,
      "cap": 0.10
    },
    {
      "id": "M2",
      "name": "Bomb pet",
      "description": "Rare spawn with bomb badge: pops neighbors within 90px",
      "baseChance": 0.01,
      "perEraChance": 0.003,
      "cap": 0.04,
      "radius": 90
    },
    {
      "id": "M3",
      "name": "Wild pet",
      "description": "Merges with any pet one tier above or equal",
      "baseChance": 0.01,
      "perEraChance": 0.0,
      "cap": 0.02
    },
    {
      "id": "M4",
      "name": "Heavy gravity",
      "description": "Gravity y increases",
      "baseIntensity": 1.10,
      "perEraIntensity": 0.03,
      "cap": 1.50
    },
    {
      "id": "M5",
      "name": "Faster danger",
      "description": "Danger timer shrinks",
      "baseTimeMs": 2000,
      "perEraReductionMs": 60,
      "capMs": 1200
    },
    {
      "id": "M6",
      "name": "Breeze",
      "description": "Gentle horizontal wind pulses every 8s for 2s",
      "baseForce": 0.00003,
      "perEraForce": 0.000005,
      "cap": 0.0001,
      "intervalMs": 8000,
      "durationMs": 2000
    },
    {
      "id": "M7",
      "name": "Sticky pet",
      "description": "Pet has high friction and slows slightly on contact",
      "baseChance": 0.06,
      "perEraChance": 0.0,
      "cap": 0.12
    },
    {
      "id": "M8",
      "name": "Frozen drop",
      "description": "Newly dropped pet is frozen for 0.6s",
      "activeFromEra": 10,
      "durationMs": 600
    },
    {
      "id": "M9",
      "name": "Tilted jar",
      "description": "Jar interior is slightly narrower on one side",
      "maxTiltPx": 16
    }
  ],
  "schedule": {
    "1": [],
    "2": ["M1"],
    "3": ["M1", "M4"],
    "4": ["M1", "M4", "M2"],
    "5": ["M1", "M4", "M2", "M7"],
    "6": ["M1", "M2", "M3", "M4", "M5"],
    "7": ["M1", "M2", "M3", "M4", "M5", "M6"]
  }
}
;