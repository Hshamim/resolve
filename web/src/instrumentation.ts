export function register() {
  // Second line of defence next to next.config.ts: a production server never runs on fixtures.
  if (process.env.RESOLVE_MOCK_API === "1" && process.env.NODE_ENV === "production") {
    throw new Error("RESOLVE_MOCK_API=1 is development-only and cannot be used when NODE_ENV=production.");
  }
}
