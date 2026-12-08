import type { ApiErrorBody } from "@/lib/types";

/** Error codes the API (or this app's BFF) can return, see docs/api-contract.md. */
export type ApiErrorCode =
  | "copilot_not_configured"
  | "copilot_budget_exceeded"
  | "copilot_upstream_error"
  | "upstream_unreachable"
  | "upstream_timeout"
  | (string & {});

export class ApiError extends Error {
  readonly status: number;
  readonly code?: ApiErrorCode;
  readonly errors?: Record<string, string[]>;

  constructor(status: number, message: string, code?: string, errors?: Record<string, string[]>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.errors = errors;
  }

  static from(status: number, body: unknown): ApiError {
    const parsed = isErrorBody(body) ? body : null;
    return new ApiError(status, parsed?.message || defaultMessage(status), parsed?.code, parsed?.errors);
  }

  /** First validation message for a field, if any. */
  fieldError(field: string): string | undefined {
    return this.errors?.[field]?.[0];
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

function isErrorBody(body: unknown): body is ApiErrorBody {
  return typeof body === "object" && body !== null && typeof (body as { message?: unknown }).message === "string";
}

function defaultMessage(status: number): string {
  if (status === 401) return "Your session has ended. Please sign in again.";
  if (status === 403) return "You don't have permission to do that.";
  if (status === 404) return "We couldn't find that.";
  if (status === 422) return "Please check the highlighted fields.";
  if (status === 429) return "Too many requests. Please wait a moment.";
  if (status >= 500) return "The server had a problem. Please try again.";
  return "Something went wrong.";
}
