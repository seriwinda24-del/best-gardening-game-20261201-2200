// Small deterministic random helpers. The weather forecast and aphid spawns
// are seeded per day, so the same day always plays the same way and a
// screenshot preset can rely on it.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickFrom(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// Weather for a day: seeded, so forecasts shown on the calendar are honest.
// Rain is rarer than sun; drought is the rarest and the scariest.
export function weatherForDay(day) {
  const rng = mulberry32(0x9e3779b9 + day * 7919);
  const roll = rng();
  if (roll < 0.22) return 'rain';
  if (roll < 0.34) return 'drought';
  return 'sunny';
}

// Which bed (if any) gets aphids on a morning, seeded per day.
export function aphidBedForDay(day, bedCount) {
  const rng = mulberry32(0x51ed + day * 104729);
  if (rng() < 0.45) return Math.floor(rng() * bedCount);
  return -1;
}
