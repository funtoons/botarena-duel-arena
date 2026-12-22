// Seeded pseudo-random generator: the same seed always yields the same stream,
// which is what makes every BotArena duel replayable bit for bit.
export function hashSeedString(text) {
  let h = 0x811c9dc5;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function createSeededPrng(seed) {
  let state = hashSeedString(seed) || 0x9e3779b9;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededInt(seed, salt, min, max) {
  const rand = createSeededPrng(`${seed}|${salt}`);
  return min + Math.floor(rand() * (max - min + 1));
}
