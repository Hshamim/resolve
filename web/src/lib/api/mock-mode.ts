import "server-only";

/**
 * True when the dev-only fixture API is switched on (RESOLVE_MOCK_API=1).
 * Throws in production: next.config.ts and instrumentation.ts already refuse to start,
 * this is the last guard at the point of use.
 */
export function isMockApi(): boolean {
  if (process.env.RESOLVE_MOCK_API !== "1") return false;
  if (process.env.NODE_ENV === "production") {
    throw new Error("RESOLVE_MOCK_API=1 is development-only and cannot be used when NODE_ENV=production.");
  }
  return true;
}
