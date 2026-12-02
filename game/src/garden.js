// Taman Embun — the garden's rules and state, with no drawing and no browser
// in it. Plots, soil moisture, crops, weeds, seeds, coins, days and seasons.
// Every action returns true when it did something, so the caller can answer
// at once with a sound and a particle. endDay() resolves one night and
// reports what happened, so the caller can show the day summary.
import {
  CROPS, DAYS_PER_SEASON, FIELD, GOAL_COINS, MAX_WEEDS_PER_NIGHT,
  SEASONS, START, TOTAL_DAYS, WEED_CHANCE,
} from './config.js';

export const PLOT_COUNT = FIELD.cols * FIELD.rows;

export function seasonOf(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function starCropOf(day) {
  return SEASONS[seasonOf(day)].star;
}

export function createGarden(random) {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    plots.push({ crop: -1, stage: 0, moisture: 0, weed: false });
  }
  const state = {
    plots,
    seeds: [...START.seeds],
    coins: START.coins,
    water: START.water,
    waterMax: START.waterMax,
    day: 1,
    harvested: 0,
    earned: 0,
    won: false,
    over: false,
  };

  function isMature(plot) {
    return plot.crop >= 0 && plot.stage >= CROPS[plot.crop].days;
  }

  function sellPrice(cropId) {
    const base = CROPS[cropId].sell;
    return cropId === starCropOf(state.day) ? base * 2 : base;
  }

  /** Plant the selected seed on an empty, weed-free plot. */
  function plant(index, cropId) {
    const plot = plots[index];
    if (!plot || plot.crop >= 0 || plot.weed) return false;
    if (cropId < 0 || cropId >= CROPS.length) return false;
    if (state.seeds[cropId] <= 0) return false;
    state.seeds[cropId] -= 1;
    plot.crop = cropId;
    plot.stage = 0;
    return true;
  }

  /** Buy one more seed of this crop, when the coins cover it. */
  function buySeed(cropId) {
    if (cropId < 0 || cropId >= CROPS.length) return false;
    if (state.coins < CROPS[cropId].cost) return false;
    state.coins -= CROPS[cropId].cost;
    state.seeds[cropId] += 1;
    return true;
  }

  /** Water one plot: soil goes wet (moisture 2), the can loses one water. */
  function water(index) {
    const plot = plots[index];
    if (!plot || state.water <= 0) return false;
    if (plot.moisture >= 2) return false;
    plot.moisture = 2;
    state.water -= 1;
    return true;
  }

  /** Refill the can at the well. Free, instant. */
  function refill() {
    if (state.water >= state.waterMax) return false;
    state.water = state.waterMax;
    return true;
  }

  /** Harvest a mature crop: coins in (x2 for the season's star crop). */
  function harvest(index) {
    const plot = plots[index];
    if (!plot || !isMature(plot)) return 0;
    const price = sellPrice(plot.crop);
    state.coins += price;
    state.earned += price;
    state.harvested += 1;
    plot.crop = -1;
    plot.stage = 0;
    return price;
  }

  /** Hoe a plot: clears a weed, or pulls out a planted crop. */
  function hoe(index) {
    const plot = plots[index];
    if (!plot) return false;
    if (plot.weed) { plot.weed = false; return true; }
    if (plot.crop >= 0) { plot.crop = -1; plot.stage = 0; return true; }
    return false;
  }

  /** Resolve one night: watered crops grow, soil dries, weeds may sprout. */
  function endDay() {
    let grown = 0;
    let thirsty = 0;
    let matured = 0;
    for (const plot of plots) {
      if (plot.crop < 0) continue;
      if (plot.moisture > 0) {
        plot.stage += 1;
        plot.moisture -= 1;
        grown += 1;
        if (isMature(plot)) matured += 1;
      } else {
        thirsty += 1;
      }
    }
    // Weeds sprout on empty plots.
    let weeds = 0;
    const empties = plots.filter((p) => p.crop < 0 && !p.weed);
    for (const plot of empties) {
      if (weeds >= MAX_WEEDS_PER_NIGHT) break;
      if (random() < WEED_CHANCE) { plot.weed = true; weeds += 1; }
    }
    const seasonEnd = dayInSeason(state.day) === DAYS_PER_SEASON;
    state.day += 1;
    if (state.day > TOTAL_DAYS) {
      state.over = true;
      state.won = state.coins >= GOAL_COINS;
    }
    return { grown, thirsty, matured, weeds, seasonEnd, won: state.won, over: state.over };
  }

  function matureCount() {
    return plots.filter(isMature).length;
  }

  function plantedCount() {
    return plots.filter((p) => p.crop >= 0).length;
  }

  return {
    state, plots, isMature, sellPrice,
    plant, buySeed, water, refill, harvest, hoe, endDay,
    matureCount, plantedCount,
  };
}
