// shots.js — deterministic screenshot scenes for ?shot=1..4.
// Each scene rewrites the fresh game state into a fixed, seeded tableau
// so the coordinator's screenshots always show the same rich garden.
// No free Math.random anywhere: the only randomness is makeRng with a
// per-shot seed, used by the renderer for stars and fireflies.

import { CROPS } from './config.js';

// Put a crop in a bed at an exact growth stage (0..3).
function setBed(state, index, cropId, stage, moisture) {
  const bed = state.garden.beds[index];
  bed.cropId = cropId;
  const need = CROPS[cropId].growPoints;
  bed.growth = stage >= 3 ? need : Math.round(need * (stage / 3) * 0.9);
  bed.moisture = moisture;
}

// A ring of beds at mixed stages — the core tableau of every shot.
function mixedRing(state, ripeCrop) {
  setBed(state, 0, 'moonmelon', 3, 80);
  setBed(state, 1, 'nightshade', 2, 70);
  setBed(state, 2, 'silverherb', 1, 55);
  setBed(state, 3, 'starcarrot', 0, 90);
  setBed(state, 4, ripeCrop, 3, 65);
  setBed(state, 5, 'nightshade', 1, 40);
  setBed(state, 6, 'moonmelon', 2, 75);
  setBed(state, 7, 'silverherb', 3, 60);
  // bed 8 stays empty and visibly dry
  state.garden.beds[8].moisture = 8;
  setBed(state, 9, 'starcarrot', 2, 85);
  setBed(state, 10, 'moonmelon', 1, 50);
  setBed(state, 11, 'nightshade', 3, 95);
}

export function applyShot(state, shotNumber) {
  if (shotNumber === 1) {
    // Cover: Spring night 5 = Full Moon. Calendar night is chosen so the
    // phase lands exactly on Full Moon in season Spring.
    state.calendar.night = 5;
    state.coins = 86;
    state.wellWater = 7;
    state.tool = 'can';
    state.seeds = { moonmelon: 2, nightshade: 3, silverherb: 4, starcarrot: 2 };
    state.harvest = { moonmelon: 1, nightshade: 0, silverherb: 2, starcarrot: 0 };
    mixedRing(state, 'starcarrot');
    state.message = 'Full moon over the moonwell — night crops grow twice as fast tonight.';
    state.shotSeed = 1101;
  } else if (shotNumber === 2) {
    // Summer, night 12: lush garden, fireflies, full inventories visible.
    state.calendar.night = 12;
    state.coins = 154;
    state.wellWater = 6;
    state.tool = 'can';
    state.seeds = { moonmelon: 3, nightshade: 2, silverherb: 5, starcarrot: 3 };
    state.harvest = { moonmelon: 2, nightshade: 3, silverherb: 1, starcarrot: 2 };
    mixedRing(state, 'moonmelon');
    setBed(state, 8, 'silverherb', 2, 70);
    state.message = 'A warm Summer night — fireflies drift over the moonwell garden.';
    state.shotSeed = 2202;
  } else if (shotNumber === 3) {
    // Autumn, night 17: many ripe crops and a stuffed harvest basket.
    state.calendar.night = 17;
    state.coins = 231;
    state.wellWater = 8;
    state.tool = 'harvest';
    state.seeds = { moonmelon: 1, nightshade: 4, silverherb: 2, starcarrot: 1 };
    state.harvest = { moonmelon: 4, nightshade: 6, silverherb: 3, starcarrot: 5 };
    mixedRing(state, 'nightshade');
    setBed(state, 2, 'nightshade', 3, 72);
    setBed(state, 5, 'moonmelon', 3, 66);
    setBed(state, 8, 'starcarrot', 3, 58);
    setBed(state, 10, 'silverherb', 3, 77);
    state.message = 'Autumn harvest night — ripe crops ring the well, baskets full.';
    state.shotSeed = 3303;
  } else if (shotNumber === 4) {
    // Winter, night 24: Waning Crescent, calendar panel in focus.
    state.calendar.night = 24;
    state.coins = 198;
    state.wellWater = 9;
    state.tool = 'can';
    state.seeds = { moonmelon: 2, nightshade: 1, silverherb: 3, starcarrot: 4 };
    state.harvest = { moonmelon: 1, nightshade: 1, silverherb: 0, starcarrot: 3 };
    mixedRing(state, 'starcarrot');
    setBed(state, 3, 'starcarrot', 3, 88);
    state.message = 'A thin crescent over Winter beds — star carrots love this season.';
    state.shotSeed = 4404;
  }
  return state;
}

// Read ?shot= from the page URL; returns 0 for normal play.
export function readShotParam() {
  try {
    const raw = new URLSearchParams(window.location.search).get('shot');
    const n = Number.parseInt(raw ?? '', 10);
    return n >= 1 && n <= 4 ? n : 0;
  } catch {
    return 0;
  }
}
