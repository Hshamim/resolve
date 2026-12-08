// Fixture timestamps are relative to when the dev server first loads the mock,
// so the demo always looks "live" (2 h ago, yesterday...).
export const SEED_NOW = Date.now();

const MINUTE = 60_000;

export const minutesAgo = (minutes: number) => new Date(SEED_NOW - minutes * MINUTE).toISOString();
export const hoursAgo = (hours: number) => minutesAgo(hours * 60);
export const daysAgo = (days: number) => minutesAgo(days * 24 * 60);
export const inDays = (days: number) => new Date(SEED_NOW + days * 24 * 60 * MINUTE).toISOString();

export function utcDay(iso: string | number): string {
  return new Date(iso).toISOString().slice(0, 10);
}

/** Deterministic PRNG so the seeded activity log looks the same on every start. */
export function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
