// Deterministic seeded random: the same seed always builds the same fjord,
// so screenshot runs and replays match byte for byte.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function rngRange(rng, low, high) {
  return low + rng() * (high - low);
}

export function rngPick(rng, items) {
  return items[Math.floor(rng() * items.length) % items.length];
}

// Small hash so a word seed ("glassharbor") becomes a stable number.
export function seedFromText(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
