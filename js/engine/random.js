// Small seedable generator (mulberry32) so puzzles are reproducible in tests.
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const int = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
export const one = (rng, list) => list[Math.floor(rng() * list.length)];
export function shuffle(rng, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const sample = (rng, list, n) => shuffle(rng, list).slice(0, n);
// Tables hold one entry per level, 1 to 10.
export const at = (table, level) => table[Math.max(1, Math.min(10, level)) - 1];
