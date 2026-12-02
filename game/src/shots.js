// Taman Embun — staged scenes for screenshots. One job: given ?shot= and a
// seed, put the garden in a fixed, photogenic state, paint it twice and set
// window.__shotReady, exactly like the kit starter's shots.js.
import { CROPS, SEASONS } from './config.js';
import { seasonOf } from './garden.js';

function plantAt(garden, index, cropId, stage, moisture) {
  const plot = garden.plots[index];
  plot.crop = cropId;
  plot.stage = stage;
  plot.moisture = moisture;
}

/** Stage one of start|play|late|end. Returns the screen to show. */
export function stageShot(shot, garden, ui) {
  const s = garden.state;
  if (shot === 'start') {
    return 'title';
  }
  if (shot === 'play') {
    // Day 3, season Semi: crops at every stage, can in hand, mixed garden.
    s.day = 3;
    s.coins = 47;
    s.seeds = [2, 3, 1, 1];
    s.water = 4;
    s.harvested = 5;
    s.earned = 38;
    plantAt(garden, 0, 0, 1, 2); // bayam mature
    plantAt(garden, 1, 1, 1, 2); // wortel growing
    plantAt(garden, 2, 2, 1, 1); // tomat sprout
    plantAt(garden, 3, 3, 2, 2); // labu growing
    plantAt(garden, 4, 0, 0, 0); // bayam seed, dry
    plantAt(garden, 5, 1, 2, 0); // wortel mature, dry
    plantAt(garden, 6, 2, 2, 2); // tomat growing
    plantAt(garden, 8, 0, 1, 2); // bayam mature
    garden.plots[7].weed = true;
    garden.plots[10].weed = true;
    ui.tool = 1; // watering can in hand
    ui.selectedSeed = 1;
    ui.hover = { x: 560, y: 330 };
    return 'play';
  }
  if (shot === 'late') {
    // Day 13, season Gugur: a full garden, mature crops, rich inventory.
    s.day = 13;
    s.coins = 212;
    s.seeds = [5, 4, 3, 2];
    s.water = 6;
    s.harvested = 34;
    s.earned = 268;
    plantAt(garden, 0, 3, 4, 1); // labu mature
    plantAt(garden, 1, 2, 3, 2); // tomat mature
    plantAt(garden, 2, 1, 2, 2); // wortel mature
    plantAt(garden, 3, 0, 1, 2); // bayam mature
    plantAt(garden, 4, 3, 3, 0); // labu growing, dry
    plantAt(garden, 5, 2, 2, 1); // tomat growing
    plantAt(garden, 6, 1, 1, 2); // wortel sprout
    plantAt(garden, 7, 0, 0, 2); // bayam seed
    plantAt(garden, 8, 3, 4, 2); // labu mature
    plantAt(garden, 9, 2, 3, 2); // tomat mature
    plantAt(garden, 10, 1, 2, 0); // wortel mature dry
    plantAt(garden, 11, 0, 1, 2); // bayam mature
    ui.tool = 0;
    ui.selectedSeed = 3;
    ui.hover = { x: 700, y: 300 };
    return 'play';
  }
  if (shot === 'end') {
    // Season complete: the win screen over a full garden.
    s.day = 21;
    s.coins = 312;
    s.seeds = [3, 2, 1, 1];
    s.water = 5;
    s.harvested = 41;
    s.earned = 341;
    for (let i = 0; i < 12; i += 1) {
      plantAt(garden, i, i % CROPS.length, CROPS[i % CROPS.length].days, 1);
    }
    ui.best = 312;
    return 'win';
  }
  return 'play';
}

export function seasonNameOf(day) {
  return SEASONS[seasonOf(day)].name;
}
