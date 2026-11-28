/**
 * A tiny *seeded* pseudo-random number generator (mulberry32).
 *
 * Why not Math.random()? Because with a fixed seed we get the SAME simulated
 * fleet every time the app loads. That makes the prototype predictable to demo
 * and debug. Live simulation events (cameras dropping off, etc.) still use
 * Math.random() so the dashboard feels alive.
 */
export function createRng(seed = 1) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (min, max) => Math.floor(next() * (max - min + 1)) + min,
    float: (min, max) => next() * (max - min) + min,
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
  };
}
