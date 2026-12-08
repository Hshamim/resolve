# Resolve API contract (v1)

Backend: Laravel 13 at `API_URL` (local: `http://127.0.0.1:8000`). All routes are under `/api`, JSON in and out.
Auth: `Authorization: Bearer <token>` (Laravel Sanctum personal access token). The browser never sees the token:
the Next.js app keeps it in an httpOnly cookie and forwards it from its own Route Handlers.

Money is always integer cents plus a `currency` (ISO code, e.g. `"USD"`). Dates are ISO 8601 strings (UTC).

Errors: `{ "message": string, "code"?: string, "errors"?: { [field]: string[] } }` with the HTTP status.
Special codes:
- `401` – not signed in / token revoked.
- `403` – role not allowed (e.g. an agent approving a refund).
- `422` – validation (`errors` filled).
- `503` + `code: "copilot_not_configured"` – no Anthropic credentials on the server.
- `429` + `code: "copilot_budget_exceeded"` – the user's daily AI budget is used up.
- `502` + `code: "copilot_upstream_error"` – the AI provider failed; safe to retry.

Roles: `agent` (support agent) and `manager`. Seeded demo users (local only):
`maya@kestrel.test` (agent) and `tom@kestrel.test` (manager), password `password`.

---

## Auth

### `POST /api/auth/login`
Body `{ email, password }` → `200 { token: string, user: User }`; `422` on bad credentials.

### `POST /api/auth/logout` → `204`
### `GET /api/me` → `200 User`

```ts
type User = { id: number; name: string; email: string; role: "agent" | "manager"; avatar_initials: string };
```

---

## Tickets

### `GET /api/tickets?status=open|pending|solved&q=<search>`
Default `status=open`. `q` searches subject, customer name/email and order number.

```ts
type TicketListItem = {
  id: number;
  subject: string;
  status: "open" | "pending" | "solved";
  priority: "low" | "normal" | "high" | "urgent";
  channel: "email" | "chat";
  customer: { id: number; name: string; email: string };
  order_number: string | null;
  last_message_preview: string;          // first ~140 chars of the newest customer/agent message
  last_message_at: string;
  has_pending_refund: boolean;           // a refund on this ticket waits for manager approval
  tags: string[];                        // e.g. ["shipping"], ["refund"], ["damaged-item"]
};
// 200 { data: TicketListItem[], meta: { counts: { open: number; pending: number; solved: number } } }
```

### `GET /api/tickets/{id}`
```ts
type TicketMessage = {
  id: number;
  author_type: "customer" | "agent" | "note";   // "note" = internal note, never sent to the customer
  author_name: string;
  body: string;                                  // plain text, may contain newlines
  created_at: string;
  via_copilot: boolean;                          // agent reply or note that started as a Copilot draft
};
type Shipment = { carrier: string; tracking_number: string; status: "label_created" | "in_transit" | "out_for_delivery" | "delivered" | "exception"; eta: string | null; last_event: string | null };
type OrderSummary = {
  id: number; number: string;                    // e.g. "KS-10421"
  status: "paid" | "packed" | "shipped" | "delivered" | "cancelled" | "refunded" | "partially_refunded";
  total_cents: number; refunded_cents: number; currency: string;
  placed_at: string; items: { name: string; sku: string; qty: number; unit_price_cents: number }[];
  shipping_address: { line1: string; line2: string | null; city: string; region: string | null; postal_code: string; country: string };
  shipment: Shipment | null;
};
type Customer = { id: number; name: string; email: string; phone: string | null; city: string; country: string; customer_since: string; orders_count: number; lifetime_value_cents: number; currency: string; notes: string | null };
type CopilotAction = {
  tool: string;                                  // e.g. "get_order", "request_refund"
  label: string;                                 // short human text, e.g. "Looked up order KS-10421"
  outcome: "ok" | "denied" | "needs_approval" | "error";
  summary: string;                               // one sentence result, e.g. "Refund of $84.00 waits for manager approval"
};
type CopilotMessage = {
  id: number;
  role: "user" | "assistant";
  text: string;                                  // markdown-light: paragraphs, "- " bullet lists, **bold**
  actions: CopilotAction[];                      // assistant only, in the order they ran
  draft: { body: string } | null;                // assistant only: a reply draft the agent can insert
  created_at: string;
};
// 200 {
//   ticket: TicketListItem & { created_at: string; assigned_to: { id: number; name: string } | null },
//   messages: TicketMessage[],                   // oldest first
//   customer: Customer,
//   orders: OrderSummary[],                      // this customer's orders, newest first (max 10)
//   refunds: Refund[],                           // refunds linked to this ticket
//   copilot: { messages: CopilotMessage[] }      // this user's Copilot chat on this ticket, oldest first
// }
```

### `POST /api/tickets/{id}/replies` – body `{ body: string, via_copilot?: boolean }` → `201 TicketMessage` (ticket becomes `pending`)
### `POST /api/tickets/{id}/notes` – body `{ body: string }` → `201 TicketMessage`
### `PATCH /api/tickets/{id}` – body `{ status: "open" | "pending" | "solved" }` → `200 { ticket: TicketListItem }`

---

## Copilot (AI assistant on a ticket)

The Copilot only sees and acts on **this ticket's customer and their orders**. Every tool call is logged.

### `POST /api/tickets/{id}/copilot`
Body `{ message: string }` (max 2000 chars). Takes 5–40 s (several model calls + tool calls). Show a progress state.
```ts
// 200 {
//   user_message: CopilotMessage,
//   reply: CopilotMessage,                       // role "assistant", with actions and optional draft
//   usage: { input_tokens: number; output_tokens: number; cost_usd: number },
//   budget: { spent_today_usd: number; limit_usd: number }
// }
```
Suggested quick prompts for the UI: "Summarize this ticket", "Where is the order?", "Draft a reply", "What does our return policy say?".

### `DELETE /api/tickets/{id}/copilot` → `204` (starts a fresh Copilot chat for this user on this ticket)

---

## Refunds and approvals

```ts
type Refund = {
  id: number;
  order_number: string;
  customer_name: string;
  ticket_id: number | null;
  amount_cents: number; currency: string;
  reason: string;
  status: "pending_approval" | "processed" | "rejected";
  requested_by: { id: number; name: string };
  requested_via: "copilot" | "manual";
  decided_by: { id: number; name: string } | null;
  decision_note: string | null;
  order_total_cents: number;
  already_refunded_cents: number;               // before this refund
  created_at: string; decided_at: string | null;
};
```
Rules (enforced by the server, shown in the UI as help text): an agent's refund up to $50.00 is processed at once;
above that it waits for a manager. A manager's refund up to $500.00 is processed at once. A refund can never exceed
what is left to refund on the order.

### `GET /api/refunds?status=pending_approval|processed|rejected` → `200 { data: Refund[] }`
### `POST /api/refunds/{id}/approve` – body `{ note?: string }` → `200 Refund` (manager only, else `403`)
### `POST /api/refunds/{id}/reject` – body `{ note?: string }` → `200 Refund` (manager only)

---

## AI activity (audit log) and usage

### `GET /api/ai-actions?outcome=ok|denied|needs_approval|error&page=1` (manager: all users; agent: own only)
```ts
type AiAction = {
  id: number; tool: string; label: string;
  outcome: "ok" | "denied" | "needs_approval" | "error";
  summary: string;
  input: Record<string, unknown>;               // the tool input the model sent
  user: { id: number; name: string };
  ticket: { id: number; subject: string } | null;
  created_at: string;
};
// 200 { data: AiAction[], meta: { current_page: number; last_page: number; total: number } }
```

### `GET /api/copilot/usage` (manager: whole team; agent: own)
```ts
// 200 {
//   today: { cost_usd: number; turns: number; limit_usd_per_user: number;
//            my_spend_usd: number },                                   // my_spend_usd: the signed-in user's own spend today (for the budget meter)
//   last_7_days: { date: string; cost_usd: number; turns: number }[],     // oldest first, 7 entries
//   outcomes: { ok: number; denied: number; needs_approval: number; error: number },
//   top_tools: { tool: string; count: number }[],
//   by_user: { user: { id: number; name: string }; cost_usd: number; turns: number }[]
// }
```

---

## MCP server (for managers, from Claude or ChatGPT)

`POST /mcp/resolve` (Streamable HTTP, `Authorization: Bearer <token>`, manager only). Read-only tools:
`support_overview`, `search_tickets`, `list_pending_refunds`. Not used by the web app.
