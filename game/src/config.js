// Taman Embun — constants: field, crops, seasons, prices, colours.
// One clear job: every number the game balances on lives here.
export const VIEW = { width: 1280, height: 720 };

export const FIELD = {
  x: 300, y: 150, cols: 4, rows: 3,
  plot: 132, gap: 14,
};

// Crops: name, days to mature, seed cost, sell price, colour, stage look.
export const CROPS = [
  { id: 0, name: 'Bayam', days: 1, cost: 2, sell: 4, leaf: '#3fae4a', fruit: '#7ed957', desc: 'Cepat panen, untung kecil' },
  { id: 1, name: 'Wortel', days: 2, cost: 4, sell: 9, leaf: '#2f9e44', fruit: '#ff8c42', desc: 'Setia, panen 2 hari' },
  { id: 2, name: 'Tomat', days: 3, cost: 7, sell: 16, leaf: '#2b8a3e', fruit: '#e03131', desc: 'Butuh siram tiap hari' },
  { id: 3, name: 'Labu', days: 4, cost: 12, sell: 26, leaf: '#2f9e44', fruit: '#f08c00', desc: 'Lama, untung besar' },
];

// Seasons: 3 x 7 days. Each season names one star crop worth 2x.
export const SEASONS = [
  { name: 'Semi', star: 0, sky: ['#bfe3ff', '#e8f7ff'], soil: '#8a5a3b' },
  { name: 'Kemarau', star: 2, sky: ['#ffe3a3', '#fff7dd'], soil: '#9c6b43' },
  { name: 'Gugur', star: 3, sky: ['#ffd9b3', '#fff0e0'], soil: '#7d5233' },
];
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = SEASONS.length * DAYS_PER_SEASON; // 21
export const GOAL_COINS = 300;

export const START = { coins: 20, seeds: [4, 3, 2, 1], water: 6, waterMax: 6 };
export const WEED_CHANCE = 0.15; // per empty plot, each night
export const MAX_WEEDS_PER_NIGHT = 3;

export const TOOL = { HAND: 0, WATER: 1, HOE: 2 };
export const TOOL_NAMES = ['Tangan', 'Siram', 'Cangkul'];

export const PALETTE = {
  skyTop: '#bfe3ff', skyBot: '#eaf7ff',
  grass: '#8fce62', grassDark: '#6db34e',
  bed: '#7a4a2b', bedEdge: '#5d3620', soilDry: '#a9744f', soilWet: '#6b4226',
  wood: '#8a5a3b', panel: '#fff8e7', panelEdge: '#d9b380',
  ink: '#3b2a1a', inkSoft: '#7a5c40', gold: '#f2b705', red: '#d64545',
  white: '#ffffff',
};

export const BEST_KEY = 'taman-embun-best';

// HUD layout on the 1280x720 canvas (shared by input hit-testing and render).
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 64 },
  seedPanel: { x: 16, y: 84, w: 268, h: 296 },
  canPanel: { x: 16, y: 392, w: 268, h: 116 },
  toolRow: { x: 16, y: 520, w: 268, h: 44 },
  harvestPanel: { x: 896, y: 84, w: 368, h: 180 },
  seasonPanel: { x: 896, y: 276, w: 368, h: 120 },
  endDay: { x: 896, y: 540, w: 368, h: 64 },
  hintBar: { x: 300, y: 596, w: 570, h: 60 },
  well: { x: 896, y: 408, w: 368, h: 44 },
  pause: { x: 1216, y: 12, w: 48, h: 40 },
};

export function plotRect(index) {
  const col = index % FIELD.cols;
  const row = Math.floor(index / FIELD.cols);
  return {
    x: FIELD.x + col * (FIELD.plot + FIELD.gap),
    y: FIELD.y + row * (FIELD.plot + FIELD.gap),
    w: FIELD.plot, h: FIELD.plot,
  };
}

export function seedRect(index) {
  return {
    x: LAYOUT.seedPanel.x + 8,
    y: LAYOUT.seedPanel.y + 36 + index * 64,
    w: LAYOUT.seedPanel.w - 16, h: 56,
  };
}
