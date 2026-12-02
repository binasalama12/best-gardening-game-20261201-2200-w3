// tools.js — what each tool does when the player clicks a bed.
// Tools: 'seed' plants the selected seed, 'can' waters from the well,
// 'harvest' picks a mature crop, 'info' only inspects. Every action
// returns a short message for the log line at the bottom of the screen.

import { CROPS, WELL_CAPACITY } from './config.js';
import { isMature, stageOf } from './garden.js';
import { seasonOf } from './calendar.js';

export const TOOLS = [
  { id: 'seed', key: '1', label: 'Plant Seed' },
  { id: 'can', key: '2', label: 'Watering Can' },
  { id: 'harvest', key: '3', label: 'Harvest' },
  { id: 'info', key: '4', label: 'Inspect' },
];

// Plant the currently selected seed into an empty bed. Buying is folded
// into planting: picking a seed in the panel arms it, clicking a bed
// pays its seed cost and sows it.
export function plantBed(state, bedIndex) {
  const bed = state.garden.beds[bedIndex];
  if (bed.cropId) return `Bed ${bedIndex + 1} already grows ${CROPS[bed.cropId].name}.`;
  const crop = CROPS[state.selectedSeed];
  if (state.seeds[crop.id] <= 0) {
    if (state.coins < crop.seedCost) return `Not enough coins for a ${crop.name} seed (${crop.seedCost}c).`;
    state.coins -= crop.seedCost;
  } else {
    state.seeds[crop.id] -= 1;
  }
  bed.cropId = crop.id;
  bed.growth = 0;
  return `Planted ${crop.name} in bed ${bedIndex + 1}. It needs water tonight.`;
}

// Water one bed from the moonwell. The well holds WELL_CAPACITY units
// and refills at dawn, so late-night beds can be left thirsty.
export function waterBed(state, bedIndex) {
  const bed = state.garden.beds[bedIndex];
  if (state.wellWater <= 0) return 'The moonwell is empty — end the night to refill it.';
  state.wellWater -= 1;
  bed.moisture = 100;
  bed.wateredTonight = true;
  return bed.cropId
    ? `Watered the ${CROPS[bed.cropId].name} in bed ${bedIndex + 1} with well water.`
    : `Watered the soil of bed ${bedIndex + 1}.`;
}

// Pick a mature crop. Harvesting in the crop's favourite season yields
// two produce instead of one — the seasonal bonus.
export function harvestBed(state, bedIndex) {
  const bed = state.garden.beds[bedIndex];
  if (!bed.cropId) return `Bed ${bedIndex + 1} is empty.`;
  if (!isMature(bed)) return `The ${CROPS[bed.cropId].name} in bed ${bedIndex + 1} is not ripe yet.`;
  const crop = CROPS[bed.cropId];
  const season = seasonOf(state.calendar.night);
  const bonus = crop.bestSeason === season;
  const amount = bonus ? 2 : 1;
  state.harvest[crop.id] = (state.harvest[crop.id] || 0) + amount;
  bed.cropId = null;
  bed.growth = 0;
  return bonus
    ? `Harvested ${amount}× ${crop.name} — ${season} is its season, bonus yield!`
    : `Harvested 1× ${crop.name} from bed ${bedIndex + 1}.`;
}

// Plain-language description of a bed for the Inspect tool.
export function describeBed(state, bedIndex) {
  const bed = state.garden.beds[bedIndex];
  const wet = bed.moisture > 60 ? 'soaked' : bed.moisture > 25 ? 'damp' : 'DRY';
  if (!bed.cropId) return `Bed ${bedIndex + 1}: empty, soil ${wet} (${bed.moisture}%).`;
  const crop = CROPS[bed.cropId];
  const stageNames = ['sprout', 'young plant', 'flowering', 'ripe'];
  return `Bed ${bedIndex + 1}: ${crop.name}, ${stageNames[stageOf(bed)]}, soil ${wet} (${bed.moisture}%), loves ${crop.bestSeason}.`;
}

// Route a click through whichever tool is currently selected.
export function applyTool(state, bedIndex) {
  if (state.tool === 'seed') return plantBed(state, bedIndex);
  if (state.tool === 'can') return waterBed(state, bedIndex);
  if (state.tool === 'harvest') return harvestBed(state, bedIndex);
  return describeBed(state, bedIndex);
}

// Sell the whole harvest inventory at each crop's listed price.
export function sellAllHarvest(state) {
  let total = 0;
  let count = 0;
  for (const id of Object.keys(state.harvest)) {
    const n = state.harvest[id];
    if (n > 0) {
      total += n * CROPS[id].sellPrice;
      count += n;
      state.harvest[id] = 0;
    }
  }
  if (count === 0) return 'Nothing to sell yet — harvest something first.';
  state.coins += total;
  return `Sold ${count} produce for ${total} coins at the night market.`;
}

// Restock the well; called when a new night begins.
export function refillWell(state) {
  state.wellWater = WELL_CAPACITY;
}
