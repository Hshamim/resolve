import { NextResponse, type NextRequest } from "next/server";
import { isSameOrigin, jsonError, readJsonBody, requestId } from "@/lib/api/bff";
import { callApi, COPILOT_TIMEOUT_MS, type HttpMethod } from "@/lib/api/upstream";
import { SESSION_COOKIE } from "@/lib/session";

// Copilot turns can take up to ~40 s upstream.
export const maxDuration = 60;

// Only the API areas in docs/api-contract.md. Anything else is a 404 here, before any upstream call.
const ALLOWED_PREFIXES = new Set(["tickets", "refunds", "ai-actions", "copilot", "me"]);
const SAFE_SEGMENT = /^[A-Za-z0-9_-]{1,64}$/;

async function forward(request: NextRequest, context: RouteContext<"/api/proxy/[...path]">) {
  const { path } = await context.params;
  if (!path?.length || !ALLOWED_PREFIXES.has(path[0]) || !path.every((segment) => SAFE_SEGMENT.test(segment))) {
    return jsonError(404, "Not found.");
  }

  const method = request.method as HttpMethod;
  if (method !== "GET" && !isSameOrigin(request)) {
    return jsonError(403, "Invalid request origin.", "invalid_origin");
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return jsonError(401, "You are not signed in.", "unauthenticated");

  let body: unknown;
  if (method === "POST" || method === "PATCH") {
    body = await readJsonBody(request);
    if (body === null) return jsonError(400, "The request body must be valid JSON.", "invalid_json");
  }

  const id = requestId(request);
  const isCopilotTurn = method === "POST" && path.length === 3 && path[0] === "tickets" && path[2] === "copilot";

  const upstream = await callApi({
    method,
    path: path.join("/"),
    search: request.nextUrl.search,
    token,
    body,
    timeoutMs: isCopilotTurn ? COPILOT_TIMEOUT_MS : undefined,
    requestId: id,
  });

  const headers = { "Cache-Control": "no-store", "X-Request-Id": id };
  const response =
    upstream.data === null || upstream.status === 204
      ? new NextResponse(null, { status: upstream.status, headers })
      : NextResponse.json(upstream.data, { status: upstream.status, headers });

  // Token revoked or expired upstream: drop the stale cookie so the next page load goes to /login.
  if (upstream.status === 401) response.cookies.delete({ name: SESSION_COOKIE, path: "/" });
  return response;
}

export { forward as GET, forward as POST, forward as PATCH, forward as DELETE };
