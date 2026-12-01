// Emberfall Vale — a small seeded random generator (mulberry32), so the
// screenshot scenes can replay the exact same world every time.

/** Returns a function that yields deterministic pseudo-random numbers in [0, 1). */
export function makeRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] using the given generator. */
export function randomInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** A number in [min, max) using the given generator. */
export function randomRange(rng, min, max) {
  return min + rng() * (max - min);
}

/** Pick one element of an array using the given generator. */
export function randomPick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
