// Shared by the proxy (src/proxy.ts), Route Handlers and Server Components.
// The cookie holds the Sanctum token and is httpOnly: client code never reads it.
export const SESSION_COOKIE = "resolve_session";

// One working shift. The API token itself may live longer; signing in again replaces it.
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12;

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

/** Only allow same-site relative paths as a post-login destination. */
export function safeNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return "/tickets";
  }
  if (value.startsWith("/login") || value.startsWith("/api/")) return "/tickets";
  return value;
}
