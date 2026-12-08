import { NextResponse, type NextRequest } from "next/server";
import { isSameOrigin, jsonError, readJsonBody, requestId } from "@/lib/api/bff";
import { callApi } from "@/lib/api/upstream";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";
import type { LoginResponse } from "@/lib/types";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return jsonError(403, "Invalid request origin.", "invalid_origin");

  const body = await readJsonBody(request, 4 * 1024);
  const { email, password } = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
    return Response.json(
      {
        message: "Enter your email and password.",
        errors: {
          ...(typeof email !== "string" || !email.trim() ? { email: ["Enter your email."] } : {}),
          ...(typeof password !== "string" || !password ? { password: ["Enter your password."] } : {}),
        },
      },
      { status: 422 },
    );
  }

  const upstream = await callApi({
    method: "POST",
    path: "auth/login",
    body: { email: email.trim(), password },
    requestId: requestId(request),
  });

  if (upstream.status < 200 || upstream.status >= 300) {
    return Response.json(upstream.data ?? { message: "Sign-in failed." }, { status: upstream.status });
  }

  const data = upstream.data as Partial<LoginResponse> | null;
  if (!data || typeof data.token !== "string" || !data.user) {
    return jsonError(502, "The Resolve API returned an unexpected response.", "upstream_invalid_response");
  }

  // The token stays server-side: the browser gets the user, the cookie gets the token.
  const response = NextResponse.json({ user: data.user }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set(SESSION_COOKIE, data.token, sessionCookieOptions());
  return response;
}
