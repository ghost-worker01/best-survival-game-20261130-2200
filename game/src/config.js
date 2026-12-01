// Emberfall Vale — tuning numbers, palette and HUD layout in one place.
// The playfield is a fixed 1280x720 logical screen; the renderer scales it to
// the window, and the world itself is larger than the screen (see world.js).

export const VIEW = { width: 1280, height: 720 };

export const WORLD = { width: 1800, height: 1200 };

/** One full day (morning to next morning), in seconds of play. */
export const DAY_LENGTH = 80;

/** Fractions of a day: [start, end) of each phase. */
export const PHASES = {
  day: [0.0, 0.55],
  dusk: [0.55, 0.65],
  night: [0.65, 0.95],
  dawn: [0.95, 1.0],
};

export const PLAYER = {
  radius: 16,
  speed: 230,
  maxHealth: 100,
  maxHunger: 100,
  /** Hunger points lost per second while awake and moving. */
  hungerDrain: 0.42,
  /** Health lost per second while starving (hunger at 0). */
  starveDamage: 2.0,
  /** Health regained per second while standing by a lit campfire. */
  fireHeal: 1.6,
  swingRange: 96,
  swingDamage: 20,
  swingCooldown: 0.5,
  gatherRange: 78,
  /** Seconds of work per gathered hit. */
  gatherTime: 0.45,
};

export const WOLF = {
  radius: 15,
  speed: 175,
  nightSpeed: 205,
  health: 30,
  damage: 8,
  attackCooldown: 1.0,
  attackRange: 42,
  /** Wolves will not come closer than this to a lit campfire. */
  fireKeepOut: 175,
  /** Wolves will not come closer than this to a lit torch. */
  torchKeepOut: 110,
};

/** What each resource node gives, and how many hits it takes. */
export const NODE = {
  tree: { hits: 3, yield: 1, item: 'wood', label: 'Pine' },
  rock: { hits: 3, yield: 1, item: 'stone', label: 'Rock' },
  bush: { hits: 2, yield: 2, item: 'berry', label: 'Berry bush' },
  grass: { hits: 2, yield: 1, item: 'fiber', label: 'Tall grass' },
};

export const BUILD = {
  campfire: { wood: 5, stone: 2, fiber: 0, berry: 0, label: 'Campfire', key: '1' },
  shelter: { wood: 8, stone: 0, fiber: 4, berry: 0, label: 'Shelter', key: '2' },
  torch: { wood: 2, stone: 0, fiber: 1, berry: 0, label: 'Torch', key: '3' },
};

/** Eating one berry restores this much hunger and health. */
export const EAT = { hunger: 30, health: 4 };

/** Survive this many nights with a shelter built to win the vale. */
export const NIGHTS_TO_WIN = 3;

export const PALETTE = {
  grassLight: '#7fae56',
  grassDark: '#6d9c48',
  grassDry: '#a8b060',
  dirt: '#8a6b46',
  water: '#4d8fb5',
  waterDeep: '#3a7396',
  treeTrunk: '#6b4a2f',
  treeCanopy: '#2f6b33',
  treeCanopyLight: '#3f8a3d',
  rock: '#8d8d94',
  rockDark: '#6e6e75',
  berry: '#c94f6d',
  bush: '#3e7d3a',
  grassTuft: '#c9d66b',
  playerCloak: '#d97b2f',
  playerHood: '#b85c1e',
  playerSkin: '#f2c9a0',
  wolf: '#7d7d88',
  wolfDark: '#5b5b66',
  wolfEye: '#ff5a4e',
  fireCore: '#ffd23f',
  fireMid: '#ff7b2f',
  fireOuter: '#ff4d1c',
  shelterWood: '#8a5a33',
  shelterCloth: '#c9a25e',
  torchFlame: '#ffb02f',
  hudPanel: 'rgba(12, 18, 12, 0.72)',
  hudText: '#f4ecd8',
  hudMuted: '#c9bd9f',
  barHealth: '#e5484d',
  barHunger: '#f2a33c',
  barBack: 'rgba(0, 0, 0, 0.55)',
  nightTint: 'rgba(10, 16, 48, 0.48)',
  duskTint: 'rgba(120, 50, 20, 0.22)',
  dawnTint: 'rgba(255, 170, 90, 0.12)',
};

/** HUD buttons on the right side of the 1280x720 screen (x, y, w, h). */
export const BUTTONS = [
  { id: 'campfire', x: 1128, y: 96, w: 136, h: 46 },
  { id: 'shelter', x: 1128, y: 150, w: 136, h: 46 },
  { id: 'torch', x: 1128, y: 204, w: 136, h: 46 },
  { id: 'eat', x: 1128, y: 258, w: 136, h: 46 },
];

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
