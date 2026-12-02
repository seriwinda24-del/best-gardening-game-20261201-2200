// The rules: planting, watering, harvesting, buying seeds, aphids, and the
// day cycle. Pure functions over the state object — no drawing, no input.

import {
  CROPS, POURS_PER_DAY, TOTAL_DAYS, WIN_COINS, seasonOf, sellPrice,
} from './config.js';
import { aphidBedForDay, weatherForDay } from './rng.js';
import { isRipe, newGame } from './state.js';

export function startDay(state) {
  state.weather = weatherForDay(state.day);
  state.pours = POURS_PER_DAY;
  if (state.weather === 'rain') {
    for (const bed of state.beds) bed.moisture = Math.min(2, bed.moisture + 1);
  }
  // Aphids arrive some mornings on one planted bed.
  const idx = aphidBedForDay(state.day, state.beds.length);
  if (idx >= 0 && state.beds[idx].crop !== null && !state.beds[idx].aphids) {
    state.beds[idx].aphids = true;
  }
}

export function plantBed(state, index) {
  const bed = state.beds[index];
  if (bed.crop !== null || bed.aphids) return false;
  const id = state.selectedSeed;
  if (state.seeds[id] <= 0) return false;
  state.seeds[id] -= 1;
  bed.crop = id;
  bed.stage = 0;
  bed.moisture = 0;
  bed.justPlanted = true;
  return true;
}

export function waterBed(state, index) {
  const bed = state.beds[index];
  if (bed.crop === null || bed.aphids) return false;
  if (state.pours <= 0) return false;
  if (bed.moisture >= 2) return false;
  state.pours -= 1;
  bed.moisture += 1;
  bed.justWatered = true;
  return true;
}

export function harvestBed(state, index) {
  const bed = state.beds[index];
  if (bed.crop === null || !isRipe(bed, CROPS)) return 0;
  const crop = CROPS[bed.crop];
  const price = sellPrice(crop, seasonOf(state.day).id);
  state.coins += price;
  state.earned += price;
  state.harvestedCount += 1;
  state.harvest[bed.crop] += 1;
  bed.crop = null;
  bed.stage = 0;
  bed.moisture = 0;
  bed.justHarvested = true;
  return price;
}

export function shooAphids(state, index) {
  const bed = state.beds[index];
  if (!bed.aphids) return false;
  bed.aphids = false;
  return true;
}

// One click on a bed does exactly one thing, in the priority the HUD shows.
export function clickBed(state, index) {
  const bed = state.beds[index];
  if (bed.aphids) return shooAphids(state, index) ? 'shoo' : 'none';
  if (bed.crop !== null && isRipe(bed, CROPS)) {
    return harvestBed(state, index) > 0 ? 'harvest' : 'none';
  }
  if (bed.crop !== null) return waterBed(state, index) ? 'water' : 'none';
  return plantBed(state, index) ? 'plant' : 'none';
}

export function buySeed(state, id) {
  const crop = CROPS[id];
  if (state.coins < crop.cost) return false;
  state.coins -= crop.cost;
  state.seeds[id] += 1;
  return true;
}

// End the day: crops drink, grow, wilt or rot; aphids bite; then dawn.
// Returns the summary lines for the day-end card.
export function endDay(state) {
  const season = seasonOf(state.day);
  const lines = [];
  let grew = 0;
  let lost = 0;
  let wilted = 0;
  for (const bed of state.beds) {
    bed.justPlanted = false;
    bed.justWatered = false;
    bed.justHarvested = false;
    if (bed.crop === null) continue;
    const crop = CROPS[bed.crop];
    if (bed.aphids) {
      // Aphids left overnight eat one growth stage (or the seedling).
      bed.stage = Math.max(0, bed.stage - 1);
      bed.aphids = false;
      lost += 1;
      continue;
    }
    if (crop.hatesSeason === season.id) {
      bed.crop = null;
      bed.stage = 0;
      bed.moisture = 0;
      wilted += 1;
      continue;
    }
    if (bed.moisture >= crop.need) {
      bed.stage = Math.min(crop.days, bed.stage + 1);
      grew += 1;
    }
    bed.moisture = Math.max(0, bed.moisture - (state.weather === 'drought' ? 2 : 1));
  }
  if (state.weather === 'rain') lines.push('🌧️ Rain soaked every bed (+1 moisture).');
  if (state.weather === 'drought') lines.push('🏜️ Drought dried the soil twice as fast.');
  if (grew > 0) lines.push(`🌱 ${grew} crop${grew > 1 ? 's' : ''} grew a stage overnight.`);
  if (lost > 0) lines.push(`🐛 Aphids ate a stage off ${lost} crop${lost > 1 ? 's' : ''} — shoo them before dusk!`);
  if (wilted > 0) lines.push(`🥀 ${wilted} crop${wilted > 1 ? 's' : ''} wilted in the ${season.id} heat/cold.`);
  if (lines.length === 0) lines.push('A quiet night. Nothing grew — water your beds!');

  if (state.day >= TOTAL_DAYS) {
    state.won = state.coins >= WIN_COINS;
    state.best = Math.max(state.best, state.coins);
    state.screen = 'over';
    state.summary = lines;
    return lines;
  }
  state.day += 1;
  state.screen = 'summary';
  state.summary = lines;
  startDay(state);
  return lines;
}

export function restart(state) {
  const best = state.best;
  const fresh = newGame();
  fresh.best = best;
  fresh.screen = 'play';
  startDay(fresh);
  return fresh;
}
