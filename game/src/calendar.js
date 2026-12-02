// calendar.js — nights, seasons and moon phases.
// One "day" in Moonwell Garden is one night of work: the player tends the
// beds, presses End Night, and the calendar advances by one.

import { DAYS_PER_SEASON, MOON_PHASES, SEASONS } from './config.js';

// Calendar state is a single absolute night counter starting at 1.
export function createCalendar(startNight = 1) {
  return { night: startNight };
}

// Season for an absolute night: blocks of DAYS_PER_SEASON, cycling.
export function seasonOf(night) {
  const block = Math.floor((night - 1) / DAYS_PER_SEASON);
  return SEASONS[block % SEASONS.length];
}

// Day number inside the current season, 1-based.
export function dayOfSeason(night) {
  return ((night - 1) % DAYS_PER_SEASON) + 1;
}

// Moon phase index for a night, cycling through all eight phases.
export function moonPhaseIndex(night) {
  return (night - 1) % MOON_PHASES.length;
}

export function moonPhaseName(night) {
  return MOON_PHASES[moonPhaseIndex(night)];
}

export function isFullMoon(night) {
  return moonPhaseName(night) === 'Full Moon';
}

export function isCrescent(night) {
  const name = moonPhaseName(night);
  return name.includes('Crescent');
}

// How much a crop grows overnight. Watered soil is required; night crops
// gain a bonus point under a full moon, and every crop gains a smaller
// bonus when the season matches the one it loves.
export function growthFor(bed, crop, night, season) {
  if (!bed.cropId || bed.moisture <= 15) return 0;
  let points = 1;
  if (crop.nightCrop && isFullMoon(night)) points += 1;
  if (crop.bestSeason === season) points += 0; // season bonus is paid at harvest, not growth
  return points;
}

// Fraction of the moon disc that is lit, for drawing: 0 at new moon,
// 1 at full moon, following a simple triangle wave over the cycle.
export function moonIllumination(night) {
  const idx = moonPhaseIndex(night);
  return idx <= 4 ? idx / 4 : (8 - idx) / 4;
}
