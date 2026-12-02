// render.js — every pixel of Moonwell Garden, drawn on a 2D canvas.
// No images, no fonts to load, no network: shapes and system fonts only.
// The frame is 1280x720 and the whole HUD (calendar, inventories, tools,
// buttons, message log) is laid out to fit inside that height.

import { CROPS, CROP_ORDER, GARDEN, THEME, WELL_CAPACITY } from './config.js';
import { bedPosition, stageOf } from './garden.js';
import { dayOfSeason, moonIllumination, moonPhaseName, seasonOf } from './calendar.js';
import { makeRng } from './random.js';
import { TOOLS } from './tools.js';

// Click targets shared with main.js so drawing and hit-testing agree.
export const UI_RECTS = {
  tools: TOOLS.map((t, i) => ({ id: t.id, x: 884 + i * 96, y: 188, w: 90, h: 42 })),
  seedRows: CROP_ORDER.map((id, i) => ({ id, x: 884, y: 252 + i * 33, w: 372, h: 29 })),
  sellAll: { x: 884, y: 530, w: 372, h: 34 },
  endNight: { x: 884, y: 574, w: 372, h: 44 },
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = THEME.panel;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = THEME.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (title) {
    ctx.fillStyle = THEME.muted;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 14, y + 20);
  }
}

function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// --- sky, stars, moon -------------------------------------------------

function drawSky(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, THEME.skyTop);
  grad.addColorStop(0.55, THEME.skyBottom);
  grad.addColorStop(1, THEME.groundDark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);

  // Deterministic star field from the scene seed.
  const rng = makeRng(state.shotSeed + 77);
  ctx.fillStyle = THEME.moonSilver;
  for (let i = 0; i < 110; i++) {
    const x = rng() * 860;
    const y = 66 + rng() * 560;
    const r = rng() * 1.6 + 0.4;
    ctx.globalAlpha = 0.35 + rng() * 0.6;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Ground disc under the circular garden.
  ctx.fillStyle = THEME.ground;
  ctx.beginPath();
  ctx.ellipse(GARDEN.cx, GARDEN.cy + 16, 330, 268, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = THEME.indigo;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawMoonDisc(ctx, x, y, r, night, ringColour) {
  // Lit disc plus a shadow disc offset by phase: crescents stay visibly
  // crescent, the full moon is a complete silver circle.
  const illum = moonIllumination(night);
  circle(ctx, x, y, r + 5, 'rgba(199,210,254,0.18)');
  circle(ctx, x, y, r, THEME.moonSilver);
  if (illum < 1) {
    const shift = (1 - illum) * r * 1.5;
    const waxing = moonPhaseName(night).includes('Waxing') || moonPhaseName(night) === 'First Quarter';
    ctx.fillStyle = THEME.skyTop;
    ctx.beginPath();
    ctx.arc(x + (waxing ? -shift : shift), y, r * 0.96, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = ringColour;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

// --- crops --------------------------------------------------------------

function drawCrop(ctx, bed, x, y) {
  if (!bed.cropId) return;
  const crop = CROPS[bed.cropId];
  const stage = stageOf(bed);
  const c = crop.colours;
  const sway = Math.sin(x * 0.05 + y) * 2;

  // Stem, taller with every stage.
  const stemH = [10, 22, 34, 40][stage];
  ctx.strokeStyle = c.leaf;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y + 12);
  ctx.quadraticCurveTo(x + sway, y + 12 - stemH / 2, x + sway, y + 12 - stemH);
  ctx.stroke();

  if (stage === 0) {
    // Sprout: two small leaves only — clearly the youngest stage.
    ctx.fillStyle = c.sprout;
    ctx.beginPath(); ctx.ellipse(x - 6, y + 2, 7, 3.5, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 6, y + 2, 7, 3.5, 0.6, 0, Math.PI * 2); ctx.fill();
    return;
  }

  // Leaves for stages 1+.
  ctx.fillStyle = c.leaf;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + s * 10, y + 4 - stemH * 0.4, 10, 4.5, s * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  if (stage === 1) return; // young plant: stem + leaves, nothing more

  if (stage === 2) {
    // Flowering: small accent buds on thin stalks.
    ctx.fillStyle = c.accent;
    for (const [dx, dy] of [[-9, -stemH - 2], [0, -stemH - 8], [9, -stemH - 2]]) {
      ctx.beginPath(); ctx.arc(x + sway + dx, y + 12 + dy, 4, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }

  // Stage 3, ripe: big unmistakable produce in the crop's fruit colour.
  ctx.fillStyle = c.fruit;
  if (bed.cropId === 'moonmelon') {
    ctx.beginPath(); ctx.ellipse(x + sway, y - 18, 17, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = c.accent; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x + sway, y - 18, 9, 12, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (bed.cropId === 'nightshade') {
    for (const [dx, dy] of [[-11, -22], [0, -30], [11, -22], [-5, -13], [6, -13]]) {
      ctx.beginPath(); ctx.arc(x + sway + dx, y + dy, 6, 0, Math.PI * 2); ctx.fill();
    }
  } else if (bed.cropId === 'silverherb') {
    ctx.fillStyle = c.accent;
    for (const s of [-14, -7, 0, 7, 14]) {
      ctx.beginPath(); ctx.ellipse(x + sway + s * 0.6, y - 22 - Math.abs(s) * -0.4, 5, 15, s * 0.04, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // star carrot: golden star-tipped roots poking from the soil.
    for (const [dx] of [[-11], [0], [11]]) {
      ctx.fillStyle = c.fruit;
      ctx.beginPath();
      ctx.moveTo(x + dx - 6, y - 6);
      ctx.lineTo(x + dx + 6, y - 6);
      ctx.lineTo(x + dx, y + 12);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = c.accent;
      ctx.beginPath(); ctx.arc(x + dx, y - 10, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Ripe sparkle ring so mature beds read at a glance.
  ctx.strokeStyle = THEME.gold;
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.beginPath(); ctx.arc(x, y - 4, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
}

// --- beds and the moonwell ----------------------------------------------

function drawBed(ctx, state, bed, index) {
  const { x, y } = bedPosition(index, GARDEN);
  const dry = bed.moisture <= 25;
  // Soil mound: parched brown when dry, deep wet violet when watered.
  circle(ctx, x, y, GARDEN.bedRadius, THEME.soilRing);
  circle(ctx, x, y, GARDEN.bedRadius - 5, dry ? THEME.soilDry : THEME.soilWet);
  if (dry) {
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 22, y - 8); ctx.lineTo(x - 6, y + 4); ctx.lineTo(x - 16, y + 16);
    ctx.moveTo(x + 8, y - 16); ctx.lineTo(x + 18, y - 2);
    ctx.stroke();
  }
  drawCrop(ctx, bed, x, y);
  // Moisture meter under each bed.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(x - 26, y + GARDEN.bedRadius + 4, 52, 6);
  ctx.fillStyle = dry ? THEME.danger : THEME.cyan;
  ctx.fillRect(x - 26, y + GARDEN.bedRadius + 4, (52 * bed.moisture) / 100, 6);
  ctx.fillStyle = THEME.text;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const label = bed.cropId ? CROPS[bed.cropId].name : 'empty';
  ctx.fillText(`${index + 1} · ${label}${dry && bed.cropId ? ' · DRY' : ''}`, x, y + GARDEN.bedRadius + 24);
}

function drawWell(ctx, state) {
  const { cx, cy, wellRadius } = GARDEN;
  // Stone ring and glowing moon-water.
  circle(ctx, cx, cy, wellRadius + 10, '#3b3766');
  circle(ctx, cx, cy, wellRadius + 3, '#57519e');
  const grad = ctx.createRadialGradient(cx - 14, cy - 14, 8, cx, cy, wellRadius);
  grad.addColorStop(0, '#a5f3fc');
  grad.addColorStop(0.6, '#38bdf8');
  grad.addColorStop(1, '#1d4ed8');
  circle(ctx, cx, cy, wellRadius - 4, '#1d4ed8');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(cx, cy, wellRadius - 4, 0, Math.PI * 2); ctx.fill();
  // Moon reflection + water level text.
  ctx.fillStyle = 'rgba(238,242,255,0.75)';
  ctx.beginPath(); ctx.ellipse(cx - 12, cy - 10, 16, 8, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0b1026';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MOONWELL', cx, cy + 26);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`water ${state.wellWater}/${WELL_CAPACITY}`, cx, cy + 43);
  // Little roof posts over the well.
  ctx.strokeStyle = '#8f86c9';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - wellRadius - 6, cy - 20); ctx.lineTo(cx - wellRadius - 6, cy - 74);
  ctx.moveTo(cx + wellRadius + 6, cy - 20); ctx.lineTo(cx + wellRadius + 6, cy - 74);
  ctx.moveTo(cx - wellRadius - 14, cy - 74); ctx.lineTo(cx + wellRadius + 14, cy - 74);
  ctx.stroke();
}

// --- the gardener ---------------------------------------------------------

function drawGardener(ctx, state) {
  // The gardener stands at the well's lower-right rim, inside the ring.
  const x = GARDEN.cx + 96;
  const y = GARDEN.cy + 96;
  // Cloak, head, hat.
  ctx.fillStyle = THEME.violet;
  ctx.beginPath();
  ctx.moveTo(x - 15, y + 30);
  ctx.quadraticCurveTo(x, y - 12, x + 15, y + 30);
  ctx.closePath(); ctx.fill();
  circle(ctx, x, y - 18, 11, '#f2c9a0');
  ctx.fillStyle = THEME.indigo;
  ctx.beginPath();
  ctx.moveTo(x - 16, y - 24); ctx.lineTo(x + 16, y - 24); ctx.lineTo(x, y - 40); ctx.closePath(); ctx.fill();

  if (state.tool === 'can') {
    // Arm reaching out, watering can in hand, droplets falling.
    ctx.strokeStyle = '#f2c9a0';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x + 10, y + 4); ctx.lineTo(x + 30, y + 10); ctx.stroke();
    ctx.fillStyle = THEME.cyan;
    roundRect(ctx, x + 28, y + 2, 24, 18, 4); ctx.fill();
    ctx.strokeStyle = THEME.cyan; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + 52, y + 8); ctx.lineTo(x + 64, y + 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 30, y + 2); ctx.quadraticCurveTo(x + 40, y - 10, x + 48, y + 2); ctx.stroke();
    ctx.fillStyle = '#7dd3fc';
    for (const [dx, dy] of [[66, 24], [72, 32], [62, 34], [70, 42]]) {
      ctx.beginPath(); ctx.arc(x + dx, y + dy, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (state.tool === 'seed') {
    ctx.fillStyle = THEME.gold;
    circle(ctx, x + 26, y + 10, 7, THEME.gold);
  } else if (state.tool === 'harvest') {
    ctx.strokeStyle = '#d6a05a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + 22, y + 22); ctx.lineTo(x + 38, y + 22); ctx.stroke();
    ctx.fillStyle = '#a9743a';
    ctx.beginPath(); ctx.moveTo(x + 20, y + 22); ctx.lineTo(x + 40, y + 22); ctx.lineTo(x + 36, y + 36); ctx.lineTo(x + 24, y + 36); ctx.closePath(); ctx.fill();
  }
}

// --- HUD ------------------------------------------------------------------

function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(11,16,38,0.92)';
  ctx.fillRect(0, 0, 1280, 58);
  ctx.strokeStyle = THEME.panelEdge;
  ctx.beginPath(); ctx.moveTo(0, 58); ctx.lineTo(1280, 58); ctx.stroke();
  ctx.fillStyle = THEME.moonSilver;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌙 Moonwell Garden', 18, 38);
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = THEME.gold;
  ctx.fillText(`🪙 ${state.coins} coins`, 470, 37);
  ctx.fillStyle = THEME.cyan;
  ctx.fillText(`💧 Well ${state.wellWater}/${WELL_CAPACITY}`, 640, 37);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = THEME.muted;
  ctx.fillText('Keys 1-4 tools · click a bed · End Night grows crops', 830, 36);
  // Moon in the sky corner of the garden side.
  drawMoonDisc(ctx, 806, 118, 30, state.calendar.night, THEME.soilRing);
}

function drawCalendar(ctx, state) {
  const night = state.calendar.night;
  panel(ctx, 872, 66, 384, 112, '📅 SEASON CALENDAR');
  const season = seasonOf(night);
  ctx.fillStyle = THEME.text;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${season} — Night ${night}`, 886, 62 + 52);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = THEME.muted;
  ctx.fillText(`Day ${dayOfSeason(night)} of 7 · next season soon`, 886, 140);
  ctx.fillStyle = THEME.moonSilver;
  ctx.fillText(`Moon: ${moonPhaseName(night)}`, 886, 164);
  drawMoonDisc(ctx, 1216, 122, 30, night, THEME.gold);
  // Eight phase pips in a row beneath the moon disc, clear of the text.
  const idx = (night - 1) % 8;
  for (let i = 0; i < 8; i++) {
    circle(ctx, 1152 + i * 13, 164, 4.5, i === idx ? THEME.gold : '#3b3766');
  }
}

function drawTools(ctx, state) {
  for (const rect of UI_RECTS.tools) {
    const tool = TOOLS.find((t) => t.id === rect.id);
    const active = state.tool === rect.id;
    ctx.fillStyle = active ? THEME.violet : '#221e4e';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 9); ctx.fill();
    ctx.strokeStyle = active ? THEME.gold : THEME.panelEdge;
    ctx.lineWidth = active ? 3 : 1.5;
    ctx.stroke();
    ctx.fillStyle = THEME.text;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const icon = { seed: '🌱', can: '🪣', harvest: '🧺', info: '🔍' }[rect.id];
    ctx.fillText(`${icon} ${tool.key}`, rect.x + rect.w / 2, rect.y + 18);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(tool.label.replace('Watering ', ''), rect.x + rect.w / 2, rect.y + 34);
  }
}

function drawInventories(ctx, state) {
  panel(ctx, 872, 240, 384, 172, '🎒 SEED INVENTORY  (click a row to arm that seed)');
  CROP_ORDER.forEach((id, i) => {
    const rect = UI_RECTS.seedRows[i];
    const crop = CROPS[id];
    const armed = state.selectedSeed === id;
    ctx.fillStyle = armed ? 'rgba(124,107,217,0.5)' : 'rgba(255,255,255,0.05)';
    roundRect(ctx, rect.x + 8, rect.y, rect.w - 16, rect.h, 7); ctx.fill();
    if (armed) { ctx.strokeStyle = THEME.gold; ctx.lineWidth = 2; ctx.stroke(); }
    circle(ctx, rect.x + 24, rect.y + 15, 8, crop.colours.fruit);
    ctx.fillStyle = THEME.text;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, rect.x + 40, rect.y + 19);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = THEME.muted;
    ctx.fillText(`×${state.seeds[id]}`, rect.x + 178, rect.y + 19);
    ctx.fillText(`seed ${crop.seedCost}c`, rect.x + 222, rect.y + 19);
    ctx.fillText(`sells ${crop.sellPrice}c · ${crop.growPoints}n`, rect.x + 292, rect.y + 19);
  });

  panel(ctx, 872, 420, 384, 100, '🧺 HARVEST INVENTORY');
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const x = 886 + (i % 2) * 188;
    const y = 420 + 44 + Math.floor(i / 2) * 26;
    circle(ctx, x + 8, y - 4, 7, crop.colours.fruit);
    ctx.fillStyle = THEME.text;
    ctx.font = '14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${crop.name}: ×${state.harvest[id] || 0}`, x + 22, y);
  });
}

function drawButtons(ctx, state) {
  const sell = UI_RECTS.sellAll;
  ctx.fillStyle = '#8a6d1f';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 9); ctx.fill();
  ctx.fillStyle = '#fff7d6';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('💰 Sell All Harvest', sell.x + sell.w / 2, sell.y + 23);

  const end = UI_RECTS.endNight;
  ctx.fillStyle = THEME.indigo;
  roundRect(ctx, end.x, end.y, end.w, end.h, 10); ctx.fill();
  ctx.strokeStyle = THEME.cyan; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = THEME.moonSilver;
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('🌙 End Night →', end.x + end.w / 2, end.y + 29);

  ctx.fillStyle = THEME.muted;
  ctx.font = '12.5px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const season = seasonOf(state.calendar.night);
  ctx.fillText(`Tip: harvest in a crop's favourite season for double yield.`, 884, 640);
  ctx.fillText(`Tonight is ${season}; full moons speed up night crops.`, 884, 658);
}

function drawFireflies(ctx, state) {
  // Seeded fireflies — densest on Summer nights, always a few around.
  const rng = makeRng(state.shotSeed + 500);
  const count = seasonOf(state.calendar.night) === 'Summer' ? 30 : 12;
  for (let i = 0; i < count; i++) {
    const x = 90 + rng() * 720;
    const y = 90 + rng() * 520;
    const r = 1.6 + rng() * 2.2;
    ctx.fillStyle = 'rgba(165,243,252,0.25)';
    ctx.beginPath(); ctx.arc(x, y, r * 3, 0, Math.PI * 2); ctx.fill();
    circle(ctx, x, y, r, THEME.firefly);
  }
}

function drawSeasonDressing(ctx, state) {
  const season = seasonOf(state.calendar.night);
  const rng = makeRng(state.shotSeed + 900);
  if (season === 'Winter') {
    ctx.fillStyle = 'rgba(238,242,255,0.8)';
    for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(rng() * 860, 70 + rng() * 560, 2, 0, Math.PI * 2); ctx.fill(); }
  } else if (season === 'Autumn') {
    for (let i = 0; i < 22; i++) {
      ctx.fillStyle = i % 2 ? '#d97706' : '#b45309';
      ctx.beginPath(); ctx.ellipse(rng() * 860, 90 + rng() * 520, 6, 3, rng() * 3, 0, Math.PI * 2); ctx.fill();
    }
  } else if (season === 'Spring') {
    for (let i = 0; i < 22; i++) {
      ctx.fillStyle = 'rgba(249,168,212,0.75)';
      ctx.beginPath(); ctx.ellipse(rng() * 860, 90 + rng() * 520, 5, 2.6, rng() * 3, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// Full frame: sky, garden, characters, then every HUD panel.
export function drawScene(ctx, state) {
  drawSky(ctx, state);
  drawSeasonDressing(ctx, state);
  state.garden.beds.forEach((bed, i) => drawBed(ctx, state, bed, i));
  drawWell(ctx, state);
  drawGardener(ctx, state);
  drawFireflies(ctx, state);
  drawTopBar(ctx, state);
  drawCalendar(ctx, state);
  drawTools(ctx, state);
  drawInventories(ctx, state);
  drawButtons(ctx, state);
  // Message log along the very bottom of the 720-high frame.
  ctx.fillStyle = 'rgba(11,16,38,0.92)';
  ctx.fillRect(0, 672, 1280, 48);
  ctx.strokeStyle = THEME.panelEdge;
  ctx.beginPath(); ctx.moveTo(0, 672); ctx.lineTo(1280, 672); ctx.stroke();
  ctx.fillStyle = THEME.text;
  ctx.font = '16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(state.message, 18, 702);
}
