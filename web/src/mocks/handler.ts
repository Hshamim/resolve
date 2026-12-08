import "server-only";
import type { UpstreamRequest, UpstreamResponse } from "@/lib/api/upstream";
import type {
  ActionOutcome,
  AiAction,
  CopilotMessage,
  RefundStatus,
  TicketDetail,
  TicketListItem,
  TicketMessage,
  TicketStatus,
  UsageResponse,
} from "@/lib/types";
import { runCopilot, estimateUsage } from "./copilot";
import { DAILY_LIMIT_USD, db, nextId, threadKey, type MockTicket, type MockUser } from "./db";
import { utcDay } from "./time";

// Dev-only stand-in for the Laravel API (docs/api-contract.md). Never loaded in production:
// see src/lib/api/upstream.ts and src/lib/api/mock-mode.ts.

type Req = UpstreamRequest & { method: NonNullable<UpstreamRequest["method"]> };

const ok = (data: unknown, status = 200): UpstreamResponse => ({ status, data });
const noContent = (): UpstreamResponse => ({ status: 204, data: null });
const fail = (status: number, message: string, code?: string, errors?: Record<string, string[]>): UpstreamResponse => ({
  status,
  data: { message, ...(code ? { code } : {}), ...(errors ? { errors } : {}) },
});

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function handleMockRequest(request: Req): Promise<UpstreamResponse> {
  // A little latency so loading states are visible, like a real network.
  await sleep(120 + Math.random() * 180);

  const segments = request.path.split("/").filter(Boolean);
  const params = new URLSearchParams(request.search ?? "");
  const body = (request.body && typeof request.body === "object" ? request.body : {}) as Record<string, unknown>;
  const { method } = request;

  if (segments.join("/") === "auth/login" && method === "POST") return login(body);

  const user = db().users.find((u) => request.token && u.token === request.token);
  if (!user) return fail(401, "Unauthenticated.");

  const [area, idText, action] = segments;
  const id = idText !== undefined ? Number(idText) : NaN;

  if (area === "auth" && idText === "logout" && method === "POST") return noContent();
  if (area === "me" && segments.length === 1 && method === "GET") return ok(publicUser(user));

  if (area === "tickets") {
    if (segments.length === 1 && method === "GET") return listTickets(params);
    if (!Number.isInteger(id)) return fail(404, "Not found.");
    const ticket = db().tickets.find((t) => t.id === id);
    if (!ticket) return fail(404, "Ticket not found.");
    if (segments.length === 2 && method === "GET") return ok(ticketDetail(ticket, user));
    if (segments.length === 2 && method === "PATCH") return updateStatus(ticket, body);
    if (action === "replies" && method === "POST") return addMessage(ticket, user, body, "agent");
    if (action === "notes" && method === "POST") return addMessage(ticket, user, body, "note");
    if (action === "copilot" && method === "POST") return copilotTurn(ticket, user, body);
    if (action === "copilot" && method === "DELETE") {
      delete db().copilot[threadKey(user.id, ticket.id)];
      return noContent();
    }
  }

  if (area === "refunds") {
    if (segments.length === 1 && method === "GET") return listRefunds(params);
    if ((action === "approve" || action === "reject") && method === "POST") return decideRefund(id, action, user, body);
  }

  if (area === "ai-actions" && segments.length === 1 && method === "GET") return listActions(params, user);
  if (area === "copilot" && idText === "usage" && method === "GET") return usage(user);

  return fail(404, "Not found.");
}

// ---------------------------------------------------------------- auth

const publicUser = ({ id, name, email, role, avatar_initials }: MockUser) => ({ id, name, email, role, avatar_initials });

function login(body: Record<string, unknown>): UpstreamResponse {
  const email = String(body.email ?? "").trim().toLowerCase();
  const user = db().users.find((u) => u.email === email && u.password !== null && u.password === body.password);
  if (!user) {
    return fail(422, "These credentials do not match our records.", undefined, {
      email: ["These credentials do not match our records."],
    });
  }
  return ok({ token: user.token, user: publicUser(user) });
}

// ---------------------------------------------------------------- tickets

function listItem(ticket: MockTicket): TicketListItem {
  const store = db();
  const customer = store.customers.find((c) => c.id === ticket.customer_id)!;
  const order = store.orders.find((o) => o.id === ticket.order_id);
  const visible = store.messages.filter((m) => m.ticket_id === ticket.id && m.author_type !== "note");
  const last = visible[visible.length - 1];
  return {
    id: ticket.id,
    subject: ticket.subject,
    status: ticket.status,
    priority: ticket.priority,
    channel: ticket.channel,
    customer: { id: customer.id, name: customer.name, email: customer.email },
    order_number: order?.number ?? null,
    last_message_preview: (last?.body ?? "").replace(/\s+/g, " ").trim().slice(0, 140),
    last_message_at: last?.created_at ?? ticket.created_at,
    has_pending_refund: store.refunds.some((r) => r.ticket_id === ticket.id && r.status === "pending_approval"),
    tags: ticket.tags,
  };
}

function listTickets(params: URLSearchParams): UpstreamResponse {
  const store = db();
  const status = (params.get("status") ?? "open") as TicketStatus;
  if (!["open", "pending", "solved"].includes(status)) {
    return fail(422, "The selected status is invalid.", undefined, { status: ["The selected status is invalid."] });
  }
  const q = (params.get("q") ?? "").trim().toLowerCase();
  const matches = (ticket: MockTicket) => {
    if (!q) return true;
    const item = listItem(ticket);
    return [item.subject, item.customer.name, item.customer.email, item.order_number ?? ""].some((value) =>
      value.toLowerCase().includes(q),
    );
  };

  const filtered = store.tickets.filter(matches);
  const counts = { open: 0, pending: 0, solved: 0 };
  filtered.forEach((t) => (counts[t.status] += 1));

  const data = filtered
    .filter((t) => t.status === status)
    .map(listItem)
    .sort((a, b) => b.last_message_at.localeCompare(a.last_message_at));
  return ok({ data, meta: { counts } });
}

function ticketDetail(ticket: MockTicket, user: MockUser) {
  const store = db();
  const assignee = store.users.find((u) => u.id === ticket.assigned_to);
  const detail: TicketDetail = {
    ...listItem(ticket),
    created_at: ticket.created_at,
    assigned_to: assignee ? { id: assignee.id, name: assignee.name } : null,
  };
  const messages: TicketMessage[] = store.messages
    .filter((m) => m.ticket_id === ticket.id)
    .map(({ ticket_id: _ticketId, ...message }) => {
      void _ticketId;
      return message;
    });
  const orders = store.orders
    .filter((o) => o.customer_id === ticket.customer_id)
    .sort((a, b) => b.placed_at.localeCompare(a.placed_at))
    .slice(0, 10)
    .map(({ customer_id: _customerId, ...order }) => {
      void _customerId;
      return order;
    });

  return {
    ticket: detail,
    messages,
    customer: store.customers.find((c) => c.id === ticket.customer_id)!,
    orders,
    refunds: store.refunds.filter((r) => r.ticket_id === ticket.id),
    copilot: { messages: store.copilot[threadKey(user.id, ticket.id)] ?? [] },
  };
}

function updateStatus(ticket: MockTicket, body: Record<string, unknown>): UpstreamResponse {
  const status = body.status;
  if (status !== "open" && status !== "pending" && status !== "solved") {
    return fail(422, "The selected status is invalid.", undefined, { status: ["The selected status is invalid."] });
  }
  ticket.status = status;
  return ok({ ticket: listItem(ticket) });
}

function addMessage(ticket: MockTicket, user: MockUser, body: Record<string, unknown>, type: "agent" | "note") {
  const text = typeof body.body === "string" ? body.body.trim() : "";
  if (!text) return fail(422, "The body field is required.", undefined, { body: ["The body field is required."] });
  if (text.length > 10_000) {
    return fail(422, "The body may not be greater than 10000 characters.", undefined, {
      body: ["The body may not be greater than 10000 characters."],
    });
  }

  const message = {
    id: nextId("message"),
    ticket_id: ticket.id,
    author_type: type,
    author_name: user.name,
    body: text,
    created_at: new Date().toISOString(),
    via_copilot: type === "agent" ? body.via_copilot === true : false,
  };
  db().messages.push(message);
  if (type === "agent") ticket.status = "pending";
  if (ticket.assigned_to === null) ticket.assigned_to = user.id;

  const { ticket_id: _ticketId, ...result } = message;
  void _ticketId;
  return ok(result, 201);
}

// ---------------------------------------------------------------- copilot

function spentToday(userId: number): number {
  const today = utcDay(Date.now());
  const total = db()
    .turns.filter((t) => t.user_id === userId && utcDay(t.created_at) === today)
    .reduce((sum, t) => sum + t.cost_usd, 0);
  return Math.round(total * 1000) / 1000;
}

async function copilotTurn(ticket: MockTicket, user: MockUser, body: Record<string, unknown>) {
  const store = db();
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) return fail(422, "The message field is required.", undefined, { message: ["The message field is required."] });
  if (message.length > 2000) {
    return fail(422, "The message may not be greater than 2000 characters.", undefined, {
      message: ["The message may not be greater than 2000 characters."],
    });
  }

  const delay = Number(process.env.RESOLVE_MOCK_COPILOT_DELAY_MS ?? 3500);
  const forced = process.env.RESOLVE_MOCK_COPILOT_ERROR;
  if (forced === "not_configured") {
    return fail(503, "Copilot is not configured on this server.", "copilot_not_configured");
  }
  if (forced === "budget" || spentToday(user.id) >= DAILY_LIMIT_USD) {
    return fail(429, "You have used today's Copilot budget.", "copilot_budget_exceeded");
  }
  await sleep(Number.isFinite(delay) ? Math.max(0, delay) : 3500);
  if (forced === "upstream") {
    return fail(502, "The AI provider did not respond. Please try again.", "copilot_upstream_error");
  }

  const customer = store.customers.find((c) => c.id === ticket.customer_id)!;
  const context = {
    user,
    ticket,
    customer,
    order: store.orders.find((o) => o.id === ticket.order_id),
    messages: store.messages.filter((m) => m.ticket_id === ticket.id),
  };
  const result = runCopilot(context, message);
  const usageNumbers = estimateUsage(result);
  const now = new Date();

  const turnId = nextId("turn");
  store.turns.push({ id: turnId, user_id: user.id, ticket_id: ticket.id, cost_usd: usageNumbers.cost_usd, created_at: now.toISOString() });
  for (const action of result.actions) {
    store.actions.push({
      ...action,
      id: nextId("action"),
      turn_id: turnId,
      user: { id: user.id, name: user.name },
      ticket: { id: ticket.id, subject: ticket.subject },
      created_at: now.toISOString(),
    });
  }

  const userMessage: CopilotMessage = {
    id: nextId("copilot"),
    role: "user",
    text: message,
    actions: [],
    draft: null,
    created_at: new Date(now.getTime() - (Number.isFinite(delay) ? delay : 0)).toISOString(),
  };
  const reply: CopilotMessage = {
    id: nextId("copilot"),
    role: "assistant",
    text: result.text,
    actions: result.actions.map(({ tool, label, outcome, summary }) => ({ tool, label, outcome, summary })),
    draft: result.draft ? { body: result.draft } : null,
    created_at: now.toISOString(),
  };
  const key = threadKey(user.id, ticket.id);
  store.copilot[key] = [...(store.copilot[key] ?? []), userMessage, reply];

  return ok({
    user_message: userMessage,
    reply,
    usage: usageNumbers,
    budget: { spent_today_usd: spentToday(user.id), limit_usd: DAILY_LIMIT_USD },
  });
}

// ---------------------------------------------------------------- refunds

function listRefunds(params: URLSearchParams): UpstreamResponse {
  const status = params.get("status") as RefundStatus | null;
  const data = db()
    .refunds.filter((r) => !status || r.status === status)
    .sort((a, b) => (b.decided_at ?? b.created_at).localeCompare(a.decided_at ?? a.created_at));
  return ok({ data });
}

function decideRefund(id: number, action: "approve" | "reject", user: MockUser, body: Record<string, unknown>) {
  if (user.role !== "manager") return fail(403, "Only managers can approve or reject refunds.");
  const store = db();
  const refund = store.refunds.find((r) => r.id === id);
  if (!refund) return fail(404, "Refund not found.");
  if (refund.status !== "pending_approval") {
    return fail(422, "This refund has already been decided.", undefined, { status: ["This refund has already been decided."] });
  }
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 500) : "";

  const order = store.orders.find((o) => o.number === refund.order_number);
  if (action === "approve" && order) {
    const remaining = order.total_cents - order.refunded_cents;
    if (refund.amount_cents > remaining) {
      return fail(422, "The refund is more than what is left to refund on the order.", undefined, {
        amount_cents: ["The refund is more than what is left to refund on the order."],
      });
    }
    order.refunded_cents += refund.amount_cents;
    order.status = order.refunded_cents >= order.total_cents ? "refunded" : "partially_refunded";
  }

  refund.status = action === "approve" ? "processed" : "rejected";
  refund.decided_by = { id: user.id, name: user.name };
  refund.decision_note = note || null;
  refund.decided_at = new Date().toISOString();
  return ok(refund);
}

// ---------------------------------------------------------------- activity and usage

const PER_PAGE = 15;

function listActions(params: URLSearchParams, user: MockUser): UpstreamResponse {
  const outcome = params.get("outcome") as ActionOutcome | null;
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
  const all = db()
    .actions.filter((a) => (user.role === "manager" || a.user.id === user.id) && (!outcome || a.outcome === outcome))
    .slice()
    .reverse();
  const lastPage = Math.max(1, Math.ceil(all.length / PER_PAGE));
  const data: AiAction[] = all
    .slice((page - 1) * PER_PAGE, page * PER_PAGE)
    .map(({ turn_id: _turnId, ...action }) => {
      void _turnId;
      return action;
    });
  return ok({ data, meta: { current_page: page, last_page: lastPage, total: all.length } });
}

function usage(user: MockUser): UpstreamResponse {
  const store = db();
  const inScope = (userId: number) => user.role === "manager" || userId === user.id;
  const turns = store.turns.filter((t) => inScope(t.user_id));
  const today = utcDay(Date.now());

  const days = Array.from({ length: 7 }, (_, index) => utcDay(Date.now() - (6 - index) * 86_400_000));
  const weekStart = days[0];
  const weekTurns = turns.filter((t) => utcDay(t.created_at) >= weekStart);
  const round = (value: number) => Math.round(value * 1000) / 1000;

  const outcomes: UsageResponse["outcomes"] = { ok: 0, denied: 0, needs_approval: 0, error: 0 };
  const toolCounts = new Map<string, number>();
  store.actions
    .filter((a) => inScope(a.user.id) && utcDay(a.created_at) >= weekStart)
    .forEach((a) => {
      outcomes[a.outcome] += 1;
      toolCounts.set(a.tool, (toolCounts.get(a.tool) ?? 0) + 1);
    });

  const todayTurns = turns.filter((t) => utcDay(t.created_at) === today);
  const response: UsageResponse = {
    today: {
      cost_usd: round(todayTurns.reduce((sum, t) => sum + t.cost_usd, 0)),
      turns: todayTurns.length,
      limit_usd_per_user: DAILY_LIMIT_USD,
      my_spend_usd: spentToday(user.id),
    },
    last_7_days: days.map((date) => {
      const dayTurns = turns.filter((t) => utcDay(t.created_at) === date);
      return { date, cost_usd: round(dayTurns.reduce((sum, t) => sum + t.cost_usd, 0)), turns: dayTurns.length };
    }),
    outcomes,
    top_tools: [...toolCounts.entries()]
      .map(([tool, count]) => ({ tool, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
    by_user: store.users
      .filter((u) => inScope(u.id))
      .map((u) => {
        const own = weekTurns.filter((t) => t.user_id === u.id);
        return {
          user: { id: u.id, name: u.name },
          cost_usd: round(own.reduce((sum, t) => sum + t.cost_usd, 0)),
          turns: own.length,
        };
      })
      .sort((a, b) => b.cost_usd - a.cost_usd),
  };
  return ok(response);
}
