// Every tuning number and colour in one place: the 1280x720 playfield, the turkey's movement,
// the farmer's chase, the three stages and the HUD palette. The renderer scales the playfield to
// whatever window it gets, so nothing here depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 596, playerX: 344, step: 1 / 60 };

/** Ten world pixels to the metre, which is what the distance HUD counts. */
export const PX_PER_M = 10;

export const SCREEN = { TITLE: 'title', PLAY: 'play', PAUSED: 'paused', END: 'end' };

export const PLAYER = {
  width: 96,
  height: 102,
  duckHeight: 56,
  jump: 1000,
  minJump: 400,
  gravity: 2350,
  fastFall: 2200,
  coyote: 0.09,
  buffer: 0.12,
  stun: 0.45,
  invuln: 1.15,
  stunSpeed: 0.62,
  duckSpeed: 0.88,
};

/** The chase: the turkey is caught when the farmer's gap closes to `caught`. */
export const CHASE = {
  start: 260,
  max: 380,
  caught: 38,
  target: 195,
  pull: 0.75,
  lungeGap: 300,
};

export const FARMER = {
  lungeBoost: 170,
  lungeTime: 0.4,
  lungeWarn: 0.45,
  knifeWarn: 0.55,
  throwEvery: 3.2,
};

/** A ducking turkey is hidden while it overlaps cover; the farmer slows down and searches. */
export const COVER = { farmerSpeed: 0.22 };

export const KNIFE = { w: 88, h: 62, bottom: 72, speed: 980 };

export const SCORE = { dodge: 20, knife: 30, stage: 250 };

export const STAGES = [
  {
    id: 'farm',
    name: 'The Farmyard',
    short: 'FARMYARD',
    tagline: 'Open field. Nowhere to hide but the hay.',
    length: 620,
    speed: 480,
    chaseTarget: 200,
    hazardGap: [560, 860],
    coverGap: [2100, 2900],
    lungeEvery: 3.6,
    throws: false,
    hazards: [
      ['hay', 3],
      ['pumpkin', 2],
    ],
    palette: {
      skyTop: '#e9903c',
      skyLow: '#ffdca6',
      sun: '#fff6d2',
      cloud: '#ffe8c1',
      hillFar: '#c98046',
      hillNear: '#a9602f',
      ground: '#c98a45',
      groundDark: '#9a6229',
      soil: '#8a5624',
      wood: '#7d4d2a',
      woodDark: '#57331c',
      accent: '#f0b35c',
    },
  },
  {
    id: 'barn',
    name: 'The Barn',
    short: 'BARN',
    tagline: 'Low beams and loose hay. Duck or be caught.',
    length: 700,
    speed: 545,
    chaseTarget: 185,
    hazardGap: [520, 760],
    coverGap: [2100, 2800],
    lungeEvery: 2.9,
    throws: false,
    hazards: [
      ['crate', 2],
      ['beam', 2],
      ['hay', 1],
    ],
    palette: {
      skyTop: '#2a1911',
      skyLow: '#5a3721',
      sun: '#ffce86',
      cloud: '#6b4527',
      hillFar: '#3c2415',
      hillNear: '#2b1a10',
      ground: '#6f4a28',
      groundDark: '#4c3119',
      soil: '#432a15',
      wood: '#5e3c25',
      woodDark: '#3a2314',
      accent: '#e6a452',
    },
  },
  {
    id: 'kitchen',
    name: 'The Kitchen',
    short: 'KITCHEN',
    tagline: 'The oven is lit. The knife is flying. Do not stop.',
    length: 760,
    speed: 590,
    chaseTarget: 175,
    hazardGap: [530, 760],
    coverGap: [2000, 2700],
    lungeEvery: 2.3,
    throws: true,
    hazards: [
      ['counter', 2],
      ['flame', 2],
      ['shelf', 2],
    ],
    palette: {
      skyTop: '#3b3128',
      skyLow: '#8a7250',
      sun: '#ffb264',
      cloud: '#c9b894',
      hillFar: '#d9c9a8',
      hillNear: '#c2ad89',
      ground: '#d6c6a4',
      groundDark: '#a8845e',
      soil: '#8f6c48',
      wood: '#a0784a',
      woodDark: '#6d4c2b',
      accent: '#ff9a3c',
    },
  },
];

/** Hazard shapes. `low` must be jumped, `high` ducked under, `cover` is an alcove to hide in. */
export const HAZARDS = {
  hay: { kind: 'low', w: 112, h: 78 },
  pumpkin: { kind: 'low', w: 84, h: 54 },
  crate: { kind: 'low', w: 112, h: 84 },
  beam: { kind: 'high', w: 250, h: 72, lift: 78 },
  counter: { kind: 'low', w: 160, h: 92 },
  flame: { kind: 'low', w: 100, h: 112 },
  shelf: { kind: 'high', w: 228, h: 68, lift: 80 },
  cover: { kind: 'cover', w: 190, h: 138 },
};

export const PAL = {
  text: '#fff4dc',
  muted: '#cbb392',
  dim: 'rgba(255,244,220,0.55)',
  panel: 'rgba(26,15,10,0.74)',
  panelSoft: 'rgba(26,15,10,0.55)',
  line: 'rgba(255,214,160,0.26)',
  accent: '#ffbf5e',
  danger: '#ef4b32',
  good: '#9bd47c',
  best: '#ffd77a',
  shadow: 'rgba(0,0,0,0.35)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
