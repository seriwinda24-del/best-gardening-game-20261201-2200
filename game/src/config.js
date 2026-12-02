// EMBERGARDEN — tuning data: crops, seasons, weather, economy.
// One job: every number the game balances on lives here, so tuning never
// hides inside the drawing or the rules code.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;

export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;
export const WIN_COINS = 300;
export const POURS_PER_DAY = 6;
export const START_COINS = 20;
export const START_SEEDS = 3;
export const BEDS_COLS = 4;
export const BEDS_ROWS = 3;

// A crop: days = watered days to ripen, need = moisture drops a day must
// hold to advance, cost = coins per seed, sell = coins per harvest.
export const CROPS = {
  sunberry: {
    id: 'sunberry', name: 'Sunberry', short: 'SUN',
    days: 2, need: 1, cost: 2, sell: 6,
    color: '#ffcf3d', dark: '#e09a00', leaf: '#3f9e4d',
    blurb: 'Fast & safe, any season',
    bonusSeason: null, hatesSeason: null,
  },
  frostpea: {
    id: 'frostpea', name: 'Frostpea', short: 'FROST',
    days: 3, need: 1, cost: 4, sell: 12,
    color: '#7fd4ff', dark: '#2f7fb8', leaf: '#2e7d6b',
    blurb: 'Loves Winter, rots in Summer',
    bonusSeason: 'Winter', hatesSeason: 'Summer',
  },
  moonmelon: {
    id: 'moonmelon', name: 'Moonmelon', short: 'MOON',
    days: 4, need: 1, cost: 6, sell: 16,
    color: '#c9a7ff', dark: '#7a4fd0', leaf: '#4d8a3f',
    blurb: 'Loves Summer, wilts in Winter',
    bonusSeason: 'Summer', hatesSeason: 'Winter',
  },
  goldpumpkin: {
    id: 'goldpumpkin', name: 'Goldpumpkin', short: 'GOLD',
    days: 5, need: 2, cost: 10, sell: 40,
    color: '#ff9a2a', dark: '#c25e00', leaf: '#2f7a33',
    blurb: 'Thirsty: 2 pours a day. Autumn gold',
    bonusSeason: 'Autumn', hatesSeason: null,
  },
};

export const CROP_ORDER = ['sunberry', 'frostpea', 'moonmelon', 'goldpumpkin'];

export const SEASONS = [
  { id: 'Spring', icon: '🌱', tint: '#8fce6e', sky: '#bfe3a8', soil: '#7a5230' },
  { id: 'Summer', icon: '☀️', tint: '#ffd23d', sky: '#ffe9a8', soil: '#8a5a30' },
  { id: 'Autumn', icon: '🍂', tint: '#ff9a3d', sky: '#f7c98a', soil: '#6e4526' },
  { id: 'Winter', icon: '❄️', tint: '#9fd8ff', sky: '#cfe8f7', soil: '#5d4030' },
];

export const SEASON_BONUS = 0.5; // +50% sell price in the crop's bonus season

// Weather ids: sunny (nothing), rain (+1 moisture to every bed at dawn),
// drought (moisture drains twice as fast at dusk).
export const WEATHERS = {
  sunny: { id: 'sunny', icon: '☀️', label: 'Sunny' },
  rain: { id: 'rain', icon: '🌧️', label: 'Rain' },
  drought: { id: 'drought', icon: '🏜️', label: 'Drought' },
};

// How many coins a ripe crop sells for on a given day.
export function sellPrice(crop, seasonId) {
  if (crop.bonusSeason === seasonId) return Math.round(crop.sell * (1 + SEASON_BONUS));
  return crop.sell;
}

export function seasonOf(day) {
  const idx = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[idx];
}
