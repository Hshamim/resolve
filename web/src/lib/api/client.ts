// Browser-side API client. Every call goes through this app's own BFF (/api/proxy/*),
// which attaches the token from the httpOnly cookie. Throws ApiError on any non-2xx.
import type {
  CopilotTurnResponse,
  Refund,
  TicketMessage,
  TicketStatus,
  UpdateTicketResponse,
  User,
} from "@/lib/types";
import { ApiError } from "./errors";

type Method = "GET" | "POST" | "PATCH" | "DELETE";

async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/proxy/${path}`, {
      method,
      credentials: "same-origin",
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "You appear to be offline. Check your connection and try again.", "network_error");
  }

  if (response.status === 204) return undefined as T;

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== "undefined") {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      // A full page load (not router.push) drops all client state of the ended session.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/login?expired=1&next=${next}`);
    }
    throw ApiError.from(response.status, data);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body ?? {}),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
  delete: <T = void>(path: string) => request<T>("DELETE", path),
};

// ---- Typed endpoints (docs/api-contract.md)

export const sendReply = (ticketId: number, body: string, viaCopilot: boolean) =>
  api.post<TicketMessage>(`tickets/${ticketId}/replies`, { body, via_copilot: viaCopilot });

export const addNote = (ticketId: number, body: string) =>
  api.post<TicketMessage>(`tickets/${ticketId}/notes`, { body });

export const updateTicketStatus = (ticketId: number, status: TicketStatus) =>
  api.patch<UpdateTicketResponse>(`tickets/${ticketId}`, { status });

export const askCopilot = (ticketId: number, message: string) =>
  api.post<CopilotTurnResponse>(`tickets/${ticketId}/copilot`, { message });

export const resetCopilot = (ticketId: number) => api.delete(`tickets/${ticketId}/copilot`);

export const approveRefund = (refundId: number, note?: string) =>
  api.post<Refund>(`refunds/${refundId}/approve`, note ? { note } : {});

export const rejectRefund = (refundId: number, note?: string) =>
  api.post<Refund>(`refunds/${refundId}/reject`, note ? { note } : {});

// ---- Auth (this app's own Route Handlers, not the proxy)

export async function signIn(email: string, password: string): Promise<User> {
  let response: Response;
  try {
    response = await fetch("/api/auth/login", {
      method: "POST",
      credentials: "same-origin",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
  } catch {
    throw new ApiError(0, "You appear to be offline. Check your connection and try again.", "network_error");
  }
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) throw ApiError.from(response.status, data);
  return (data as { user: User }).user;
}

export async function signOut(): Promise<void> {
  await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" }).catch(() => undefined);
}
