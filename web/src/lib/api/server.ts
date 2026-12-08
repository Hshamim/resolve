import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { SESSION_COOKIE } from "@/lib/session";
import type {
  AiActionListResponse,
  RefundListResponse,
  RefundStatus,
  TicketDetailResponse,
  TicketListResponse,
  TicketStatus,
  UsageResponse,
  User,
} from "@/lib/types";
import { ApiError } from "./errors";
import { callApi } from "./upstream";

/** Reads the session token. Server Components only (Route Handlers read it from the request). */
export async function getSessionToken(): Promise<string | null> {
  return (await cookies()).get(SESSION_COOKIE)?.value ?? null;
}

/**
 * GET from the API on the server with the cookie token. Redirects to /login when the
 * session is missing or revoked, calls notFound() on 404, throws ApiError otherwise.
 */
export async function serverGet<T>(path: string, search = ""): Promise<T> {
  const token = await getSessionToken();
  if (!token) redirect("/login");

  const response = await callApi({ path, search, token });
  if (response.status === 401) redirect("/login?expired=1");
  if (response.status === 404) notFound();
  if (response.status < 200 || response.status >= 300) throw ApiError.from(response.status, response.data);
  return response.data as T;
}

function query(params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

// React cache() dedupes these per request (layout + page may both ask for the user).
export const getMe = cache(() => serverGet<User>("me"));

export const getTickets = cache((status: TicketStatus, q?: string) =>
  serverGet<TicketListResponse>("tickets", query({ status, q })),
);

export function getTicket(id: number) {
  return serverGet<TicketDetailResponse>(`tickets/${id}`);
}

export const getRefunds = cache((status: RefundStatus) =>
  serverGet<RefundListResponse>("refunds", query({ status })),
);

export function getAiActions(params: { outcome?: string; page?: number }) {
  return serverGet<AiActionListResponse>("ai-actions", query(params));
}

export function getUsage() {
  return serverGet<UsageResponse>("copilot/usage");
}
