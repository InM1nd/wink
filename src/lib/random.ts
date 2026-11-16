/** Deterministic PRNG so both phones derive the same deck/penalty from game.seed. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled<T>(items: readonly T[], seed: number): T[] {
  const rand = mulberry32(seed);
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Pick an item deterministically for (seed, salt). */
export function pick<T>(items: readonly T[], seed: number, salt: number): T {
  const r = mulberry32(seed ^ Math.imul(salt + 1, 2654435761))();
  return items[Math.floor(r * items.length)];
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 2 ** 31);
}

export function randomId(): string {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
}
