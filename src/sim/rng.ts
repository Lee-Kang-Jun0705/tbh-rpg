export type Rng = (() => number) & { seed: number; calls: number };

export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  const rng = (() => {
    rng.calls += 1;
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  }) as Rng;
  rng.seed = seed >>> 0;
  rng.calls = 0;
  return rng;
}

export function nextInt(rng: Rng, n: number): number {
  if (!Number.isFinite(n) || n <= 0) throw new RangeError("n must be positive");
  return Math.floor(rng() * Math.floor(n));
}

export function restoreRng(seed: number, calls: number): Rng {
  const rng = createRng(seed);
  for (let i = 0; i < calls; i += 1) rng();
  return rng;
}
