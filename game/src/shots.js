// Screenshot presets: deterministic game states for the maker's own
// screenshots (?shot=start|play|harvest|end). The game renders them with its
// own code — no edited or borrowed images. Not used during normal play.

import { CROPS } from './config.js';
import { weatherForDay } from './rng.js';

function setBed(state, index, cropId, stage, moisture, aphids = false) {
  const bed = state.beds[index];
  bed.crop = cropId;
  bed.stage = stage;
  bed.moisture = moisture;
  bed.aphids = aphids;
}

function base(state, day, coins, earned, harvestedCount) {
  state.day = day;
  state.coins = coins;
  state.earned = earned;
  state.harvestedCount = harvestedCount;
  state.weather = weatherForDay(day);
  state.pours = 4;
}

export function applyShot(state, name) {
  if (name === 'start') {
    // Title screen over a garden already alive with every growth stage.
    base(state, 1, 20, 0, 0);
    setBed(state, 0, 'sunberry', 0, 1);
    setBed(state, 1, 'sunberry', 1, 2);
    setBed(state, 2, 'frostpea', 2, 1);
    setBed(state, 3, 'moonmelon', 3, 2);
    setBed(state, 4, 'goldpumpkin', 4, 2);
    setBed(state, 5, 'goldpumpkin', 5, 2);
    setBed(state, 6, 'frostpea', 1, 0);
    setBed(state, 7, 'sunberry', 2, 1);
    setBed(state, 8, 'moonmelon', 1, 1);
    setBed(state, 9, 'moonmelon', 4, 1);
    state.screen = 'title';
    return { x: 640, y: 400 };
  }
  if (name === 'play') {
    // Mid-Summer, day 9: every stage on show, aphids on one bed, basket started.
    base(state, 9, 118, 96, 8);
    state.pours = 4;
    state.harvest = { sunberry: 4, frostpea: 2, moonmelon: 2, goldpumpkin: 0 };
    state.seeds = { sunberry: 5, frostpea: 3, moonmelon: 2, goldpumpkin: 1 };
    state.selectedSeed = 'moonmelon';
    setBed(state, 0, 'sunberry', 0, 1);
    setBed(state, 1, 'sunberry', 1, 2);
    setBed(state, 2, 'sunberry', 2, 1);
    setBed(state, 3, 'frostpea', 2, 1);
    setBed(state, 4, 'frostpea', 3, 2);
    setBed(state, 5, 'moonmelon', 1, 1);
    setBed(state, 6, 'moonmelon', 3, 2);
    setBed(state, 7, 'moonmelon', 4, 1);
    setBed(state, 8, 'goldpumpkin', 2, 2);
    setBed(state, 9, 'goldpumpkin', 3, 2);
    setBed(state, 10, 'goldpumpkin', 0, 0);
    setBed(state, 11, 'frostpea', 1, 0, true);
    state.screen = 'play';
    return { x: 560, y: 320 };
  }
  if (name === 'harvest') {
    // Mid-Autumn, day 16: goldpumpkins ripe and glowing, basket full.
    base(state, 16, 262, 238, 19);
    state.pours = 2;
    state.harvest = { sunberry: 7, frostpea: 5, moonmelon: 4, goldpumpkin: 3 };
    state.seeds = { sunberry: 6, frostpea: 2, moonmelon: 3, goldpumpkin: 2 };
    state.selectedSeed = 'goldpumpkin';
    setBed(state, 0, 'goldpumpkin', 5, 2);
    setBed(state, 1, 'goldpumpkin', 5, 2);
    setBed(state, 2, 'goldpumpkin', 4, 2);
    setBed(state, 3, 'moonmelon', 4, 1);
    setBed(state, 4, 'moonmelon', 4, 2);
    setBed(state, 5, 'sunberry', 2, 1);
    setBed(state, 6, 'sunberry', 1, 2);
    setBed(state, 7, 'frostpea', 3, 1);
    setBed(state, 8, 'frostpea', 2, 0);
    setBed(state, 9, 'moonmelon', 2, 1);
    setBed(state, 10, 'goldpumpkin', 1, 1);
    setBed(state, 11, 'goldpumpkin', 0, 0);
    state.screen = 'play';
    return { x: 300, y: 300 };
  }
  if (name === 'end') {
    // The year is done: a win at 342 coins, basket full, garden spent.
    base(state, 28, 342, 318, 27);
    state.pours = 0;
    state.harvest = { sunberry: 9, frostpea: 7, moonmelon: 6, goldpumpkin: 5 };
    state.seeds = { sunberry: 2, frostpea: 1, moonmelon: 1, goldpumpkin: 0 };
    setBed(state, 0, 'goldpumpkin', 5, 0);
    setBed(state, 1, 'sunberry', 2, 0);
    setBed(state, 2, 'moonmelon', 4, 0);
    setBed(state, 3, 'frostpea', 3, 0);
    setBed(state, 4, 'sunberry', 1, 0);
    state.won = true;
    state.best = 342;
    state.screen = 'over';
    return { x: 640, y: 400 };
  }
  return null;
}
