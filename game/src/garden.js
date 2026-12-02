// garden.js — the twelve beds around the moonwell and how crops grow.
// A bed is plain data: which crop sits in it, how many growth points it
// has banked, and how wet its soil is. Rendering lives elsewhere.

import { BED_COUNT, CROPS } from './config.js';
import { growthFor, seasonOf } from './calendar.js';

// One empty bed. Moisture is 0..100; freshly turned night soil starts dry.
export function emptyBed() {
  return { cropId: null, growth: 0, moisture: 25, wateredTonight: false };
}

export function createGarden() {
  const beds = [];
  for (let i = 0; i < BED_COUNT; i++) beds.push(emptyBed());
  return { beds };
}

// Visual growth stage 0..3 for a bed, or -1 when the bed is empty.
// Stage 3 means mature and ready to harvest.
export function stageOf(bed) {
  if (!bed.cropId) return -1;
  const need = CROPS[bed.cropId].growPoints;
  const ratio = bed.growth / need;
  if (ratio >= 1) return 3;
  if (ratio >= 0.66) return 2;
  if (ratio >= 0.33) return 1;
  return 0;
}

export function isMature(bed) {
  return stageOf(bed) === 3;
}

// Advance every bed by one night. Wet soil feeds growth and then dries
// out a little; soil moisture carries across nights, so skipping the
// watering can for two nights stalls a crop completely.
export function growOvernight(garden, night) {
  const season = seasonOf(night);
  let grew = 0;
  for (const bed of garden.beds) {
    if (bed.cropId) {
      const gain = growthFor(bed, CROPS[bed.cropId], night, season);
      if (gain > 0) {
        bed.growth = Math.min(CROPS[bed.cropId].growPoints, bed.growth + gain);
        grew++;
      }
    }
    // Evaporation: watered beds stay damp, dry beds stay dry.
    bed.moisture = Math.max(0, bed.moisture - (bed.wateredTonight ? 18 : 30));
    bed.wateredTonight = false;
  }
  return grew;
}

// Position of a bed on the ring, shared by rendering and click tests.
// Bed 0 sits at the top of the circle and the rest follow clockwise.
export function bedPosition(index, layout) {
  const angle = -Math.PI / 2 + (index / BED_COUNT) * Math.PI * 2;
  return {
    x: layout.cx + Math.cos(angle) * layout.ringRadius,
    y: layout.cy + Math.sin(angle) * layout.ringRadius,
    angle,
  };
}
