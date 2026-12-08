import "server-only";
import type { NextRequest } from "next/server";

/**
 * CSRF guard for mutating BFF requests: the browser's Origin must match the host the
 * request was sent to. Browsers always send Origin on cross-site POST/PATCH/DELETE.
 */
export function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }

  const hosts = [request.headers.get("x-forwarded-host"), request.headers.get("host"), request.nextUrl.host]
    .flatMap((value) => (value ? value.split(",") : []))
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);

  return hosts.includes(originHost.toLowerCase());
}

export function jsonError(status: number, message: string, code?: string) {
  return Response.json(code ? { message, code } : { message }, { status });
}

/** Reads a JSON object body. Returns undefined for an empty body, null when it isn't valid JSON. */
export async function readJsonBody(request: NextRequest, maxBytes = 64 * 1024): Promise<unknown> {
  const text = await request.text();
  if (!text) return undefined;
  if (text.length > maxBytes) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Keeps a caller-supplied X-Request-Id if it is well formed, else makes one. */
export function requestId(request: NextRequest): string {
  const incoming = request.headers.get("x-request-id");
  if (incoming && /^[A-Za-z0-9-]{8,64}$/.test(incoming)) return incoming;
  return crypto.randomUUID();
}
