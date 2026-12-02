// Game state: one plain object, built fresh by newGame() and mutated only
// by logic.js. No DOM, no canvas in here, so the rules can be tested in Node.

import { BEDS_COLS, BEDS_ROWS, CROP_ORDER, START_COINS, START_SEEDS } from './config.js';

export function newBed() {
  return {
    crop: null,      // crop id or null
    stage: 0,        // 0 seed .. crop.days ripe (growth stages shown)
    moisture: 0,     // 0..2 water drops held in the soil
    aphids: false,   // aphids eating this bed
    justPlanted: false,
    justWatered: false,
    justHarvested: false,
  };
}

export function newGame() {
  const seeds = {};
  for (const id of CROP_ORDER) seeds[id] = START_SEEDS;
  const harvest = {};
  for (const id of CROP_ORDER) harvest[id] = 0;
  return {
    screen: 'title', // title | play | summary | over
    day: 1,
    coins: START_COINS,
    earned: 0,
    harvestedCount: 0,
    seeds,
    harvest,
    beds: Array.from({ length: BEDS_COLS * BEDS_ROWS }, () => newBed()),
    pours: 6,
    selectedSeed: 'sunberry',
    weather: 'sunny',
    summary: null,   // day-end report lines, shown on the summary screen
    won: false,
    best: 0,
    message: '',
    messageUntil: 0,
  };
}

// A bed is ripe when it holds a crop whose stage reached its full days.
export function isRipe(bed, crops) {
  return bed.crop !== null && bed.stage >= crops[bed.crop].days;
}

// The single action a click on this bed will do next, in priority order.
// Shown beside the watering can so a click never surprises the player.
export function nextAction(state, bed, crops) {
  if (bed.aphids) return 'shoo aphids';
  if (bed.crop !== null && isRipe(bed, crops)) return 'harvest';
  if (bed.crop !== null) return state.pours > 0 ? 'water' : 'no pours left';
  return state.seeds[state.selectedSeed] > 0 ? `plant ${crops[state.selectedSeed].name}` : 'no seeds — buy more';
}
