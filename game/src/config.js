// config.js — static data for Moonwell Garden: crops, seasons, theme.
// Nothing here changes at runtime; every other module reads from this file.

// The four original night crops. Each one lists the season it loves
// (harvesting in that season pays a bonus), how many growth points it
// needs to ripen, what a seed costs and what the harvest sells for.
export const CROPS = {
  moonmelon: {
    id: 'moonmelon',
    name: 'Moonmelon',
    seedCost: 12,
    sellPrice: 34,
    growPoints: 6,
    bestSeason: 'Summer',
    nightCrop: true,
    colours: { sprout: '#7fe3c0', leaf: '#3fae8a', fruit: '#bfe9ff', accent: '#5ec8e6' },
    blurb: 'Pale melon that drinks moonlight.',
  },
  nightshade: {
    id: 'nightshade',
    name: 'Nightshade Berry',
    seedCost: 9,
    sellPrice: 26,
    growPoints: 4,
    bestSeason: 'Autumn',
    nightCrop: true,
    colours: { sprout: '#c9a7ff', leaf: '#6b4fae', fruit: '#8b5cf6', accent: '#d8b4fe' },
    blurb: 'Deep violet berries, sweet after dark.',
  },
  silverherb: {
    id: 'silverherb',
    name: 'Silver Herb',
    seedCost: 6,
    sellPrice: 16,
    growPoints: 3,
    bestSeason: 'Spring',
    nightCrop: false,
    colours: { sprout: '#e8f4ff', leaf: '#9db8cc', fruit: '#dbeafe', accent: '#f8fafc' },
    blurb: 'Frosted leaves that shimmer at dusk.',
  },
  starcarrot: {
    id: 'starcarrot',
    name: 'Star Carrot',
    seedCost: 8,
    sellPrice: 22,
    growPoints: 5,
    bestSeason: 'Winter',
    nightCrop: true,
    colours: { sprout: '#ffe9a8', leaf: '#4c9a5f', fruit: '#ffb347', accent: '#ffd166' },
    blurb: 'Golden roots tipped like little stars.',
  },
};

export const CROP_ORDER = ['moonmelon', 'nightshade', 'silverherb', 'starcarrot'];

// Seasons rotate every seven nights, in this order, forever.
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 7;

// Moon phases cycle over eight nights. Night crops grow faster under a
// full moon; a crescent moon is the slowest night of the cycle.
export const MOON_PHASES = [
  'New Moon',
  'Waxing Crescent',
  'First Quarter',
  'Waxing Gibbous',
  'Full Moon',
  'Waning Gibbous',
  'Last Quarter',
  'Waning Crescent',
];
export const FULL_MOON_INDEX = 4;

// The moonwell refills to this level every night; watering one bed
// spends one unit of well water.
export const WELL_CAPACITY = 10;

// Indigo night palette shared by every drawing routine.
export const THEME = {
  skyTop: '#0b1026',
  skyBottom: '#1e1b4b',
  ground: '#232055',
  groundDark: '#191741',
  soilDry: '#5b4a3f',
  soilWet: '#2e2140',
  soilRing: '#8f86c9',
  indigo: '#312e81',
  violet: '#7c6bd9',
  silver: '#c7d2fe',
  moonSilver: '#eef2ff',
  cyan: '#67e8f9',
  firefly: '#a5f3fc',
  panel: '#17143a',
  panelEdge: '#4c4680',
  text: '#e0e7ff',
  muted: '#a5b4fc',
  gold: '#fbbf24',
  danger: '#fda4af',
};

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// Circular layout sized for the 1280x720 frame: twelve beds ring the
// moonwell, ring plus bed labels clear the top HUD and the bottom log.
export const GARDEN = { cx: 435, cy: 392, wellRadius: 66, ringRadius: 168, bedRadius: 50 };
export const BED_COUNT = 12;
