// random.js — tiny seeded random number generator (mulberry32).
// Screenshot scenes and firefly drift must look identical on every load,
// so the game never calls Math.random for anything visual.

// Returns a function producing floats in [0, 1), fully determined by seed.
export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Convenience helpers built on an rng function.
export function rngRange(rng, min, max) {
  return min + rng() * (max - min);
}

export function rngInt(rng, min, maxInclusive) {
  return min + Math.floor(rng() * (maxInclusive - min + 1));
}

export function rngPick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
