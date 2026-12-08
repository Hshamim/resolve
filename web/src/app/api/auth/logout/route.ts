import { NextResponse, type NextRequest } from "next/server";
import { isSameOrigin, jsonError, requestId } from "@/lib/api/bff";
import { callApi } from "@/lib/api/upstream";
import { SESSION_COOKIE } from "@/lib/session";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return jsonError(403, "Invalid request origin.", "invalid_origin");

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    // Revoke the token upstream; sign the user out locally even if the API is unreachable.
    await callApi({ method: "POST", path: "auth/logout", token, timeoutMs: 5_000, requestId: requestId(request) });
  }

  const response = new NextResponse(null, { status: 204 });
  response.cookies.delete({ name: SESSION_COOKIE, path: "/" });
  return response;
}
