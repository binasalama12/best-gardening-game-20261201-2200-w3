// main.js — bootstrap, game state, input and the End Night turn.
// State shape: coins, seed counts, harvest counts, well water, the
// selected tool and seed, the calendar, the garden, and a message line.

import { BED_COUNT, GARDEN, WELL_CAPACITY } from './config.js';
import { createCalendar, seasonOf } from './calendar.js';
import { bedPosition, createGarden, growOvernight } from './garden.js';
import { applyTool, refillWell, sellAllHarvest, TOOLS } from './tools.js';
import { drawScene, UI_RECTS } from './render.js';
import { sfx } from './sound.js';
import { applyShot, readShotParam } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

export function createState() {
  return {
    coins: 60,
    seeds: { moonmelon: 2, nightshade: 2, silverherb: 3, starcarrot: 2 },
    harvest: { moonmelon: 0, nightshade: 0, silverherb: 0, starcarrot: 0 },
    wellWater: WELL_CAPACITY,
    tool: 'seed',
    selectedSeed: 'moonmelon',
    calendar: createCalendar(1),
    garden: createGarden(),
    message: 'Welcome to Moonwell Garden. Pick a seed, click a bed to plant it, then water it.',
    shotSeed: 42,
  };
}

const state = createState();
const shot = readShotParam();
if (shot > 0) applyShot(state, shot);

function render() {
  drawScene(ctx, state);
}

function say(text, sound) {
  state.message = text;
  if (sound) sound();
  render();
}

// End Night: crops drink and grow, soil dries a little, the moon moves
// on, the well refills, and every seventh night the season turns.
function endNight() {
  const before = seasonOf(state.calendar.night);
  const grew = growOvernight(state.garden, state.calendar.night);
  state.calendar.night += 1;
  refillWell(state);
  const after = seasonOf(state.calendar.night);
  if (after !== before) {
    say(`Night passes: ${grew} crops grew. A new season arrives — ${after}! The moonwell refills.`, sfx.night);
  } else {
    say(`Night passes: ${grew} crops grew in the moonlight. The moonwell refills for night ${state.calendar.night}.`, sfx.night);
  }
}

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

canvas.addEventListener('click', (ev) => {
  const box = canvas.getBoundingClientRect();
  const x = ((ev.clientX - box.left) / box.width) * canvas.width;
  const y = ((ev.clientY - box.top) / box.height) * canvas.height;

  for (const rect of UI_RECTS.tools) {
    if (inRect(x, y, rect)) {
      state.tool = rect.id;
      say(`${TOOLS.find((t) => t.id === rect.id).label} tool selected.`, sfx.plant);
      return;
    }
  }
  for (const rect of UI_RECTS.seedRows) {
    if (inRect(x, y, rect)) {
      state.selectedSeed = rect.id;
      state.tool = 'seed';
      say(`${rect.id} seed armed — click an empty bed to plant it.`, sfx.plant);
      return;
    }
  }
  if (inRect(x, y, UI_RECTS.sellAll)) {
    const msg = sellAllHarvest(state);
    say(msg, msg.startsWith('Sold') ? sfx.coin : sfx.error);
    return;
  }
  if (inRect(x, y, UI_RECTS.endNight)) {
    endNight();
    return;
  }
  // Otherwise: is it a bed?
  for (let i = 0; i < BED_COUNT; i++) {
    const p = bedPosition(i, GARDEN);
    if (Math.hypot(x - p.x, y - p.y) <= GARDEN.bedRadius + 6) {
      const before = state.message;
      const msg = applyTool(state, i);
      const sound = state.tool === 'can' ? sfx.water : state.tool === 'harvest' ? sfx.harvest : sfx.plant;
      say(msg, msg === before ? sfx.error : sound);
      return;
    }
  }
});

window.addEventListener('keydown', (ev) => {
  const tool = TOOLS.find((t) => t.key === ev.key);
  if (tool) {
    state.tool = tool.id;
    say(`${tool.label} tool selected.`, sfx.plant);
  } else if (ev.key === 'Enter' || ev.key.toLowerCase() === 'n') {
    endNight();
  }
});

render();
