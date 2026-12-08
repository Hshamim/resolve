import "server-only";
import { io } from "next/cache";
import { isMockApi } from "./mock-mode";

export type HttpMethod = "GET" | "POST" | "PATCH" | "DELETE";

export type UpstreamRequest = {
  method?: HttpMethod;
  /** Path below /api, without a leading slash, e.g. "tickets/12/copilot". */
  path: string;
  /** Query string including the leading "?", or "". */
  search?: string;
  token?: string | null;
  body?: unknown;
  timeoutMs?: number;
  requestId?: string;
};

export type UpstreamResponse = {
  status: number;
  /** Parsed JSON body, or null for 204 / empty responses. */
  data: unknown;
};

const DEFAULT_TIMEOUT_MS = 20_000;
// Copilot turns run several model and tool calls (5–40 s per the contract).
export const COPILOT_TIMEOUT_MS = 60_000;

export function apiBaseUrl(): string {
  return (process.env.API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");
}

/**
 * Calls the Laravel API (or the dev fixtures when RESOLVE_MOCK_API=1).
 * Never throws for HTTP errors or network failures: it returns a status and a JSON body
 * in the contract's error shape, so callers can pass it through or map it.
 */
export async function callApi(request: UpstreamRequest): Promise<UpstreamResponse> {
  const method = request.method ?? "GET";

  // Dead-code eliminated from production bundles; isMockApi() also throws in production.
  if (process.env.NODE_ENV !== "production" && isMockApi()) {
    // The fixtures answer from memory; io() tells Cache Components this is request-time I/O,
    // exactly like the fetch() below, so prerendering stops here instead of capturing it.
    await io();
    const { handleMockRequest } = await import("@/mocks/handler");
    return handleMockRequest({ ...request, method });
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (request.token) headers.Authorization = `Bearer ${request.token}`;
  if (request.body !== undefined) headers["Content-Type"] = "application/json";
  if (request.requestId) headers["X-Request-Id"] = request.requestId;

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}/api/${request.path}${request.search ?? ""}`, {
      method,
      headers,
      body: request.body !== undefined ? JSON.stringify(request.body) : undefined,
      signal: AbortSignal.timeout(request.timeoutMs ?? DEFAULT_TIMEOUT_MS),
      redirect: "manual",
    });
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === "TimeoutError";
    return timedOut
      ? { status: 504, data: { message: "The Resolve API took too long to answer.", code: "upstream_timeout" } }
      : { status: 502, data: { message: "Unable to reach the Resolve API.", code: "upstream_unreachable" } };
  }

  if (response.status === 204) return { status: 204, data: null };

  const text = await response.text();
  if (!text) return { status: response.status, data: null };

  const isJson = (response.headers.get("content-type") ?? "").includes("json");
  if (!isJson) {
    // Never pass HTML error pages or redirects through to the browser.
    return {
      status: response.ok ? 502 : response.status,
      data: { message: "The Resolve API returned an unexpected response.", code: "upstream_invalid_response" },
    };
  }

  try {
    return { status: response.status, data: JSON.parse(text) };
  } catch {
    return {
      status: 502,
      data: { message: "The Resolve API returned an unexpected response.", code: "upstream_invalid_response" },
    };
  }
}
