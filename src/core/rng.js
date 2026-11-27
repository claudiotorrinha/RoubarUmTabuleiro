// Aleatoriedade utilitária.

export const rand = (min = 0, max = 1) => min + Math.random() * (max - min);
export const randInt = (min, max) => Math.floor(rand(min, max + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const chance = (p) => Math.random() < p;

/** Sorteia uma chave de um objeto { chave: peso }. */
export function weightedPick(weights) {
  let total = 0;
  for (const w of Object.values(weights)) total += Math.max(0, w);
  if (total <= 0) return Object.keys(weights)[0];
  let r = Math.random() * total;
  for (const [key, w] of Object.entries(weights)) {
    r -= Math.max(0, w);
    if (r <= 0) return key;
  }
  return Object.keys(weights).at(-1);
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
