// Types from docs/api-contract.md (Resolve API v1). Keep in sync with the contract.

export type Role = "agent" | "manager";

export type User = {
  id: number;
  name: string;
  email: string;
  role: Role;
  avatar_initials: string;
};

export type ApiErrorBody = {
  message: string;
  code?: string;
  errors?: Record<string, string[]>;
};

export type LoginResponse = { token: string; user: User };

// ---------------------------------------------------------------- Tickets

export type TicketStatus = "open" | "pending" | "solved";
export type TicketPriority = "low" | "normal" | "high" | "urgent";
export type TicketChannel = "email" | "chat";

export type TicketListItem = {
  id: number;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;
  channel: TicketChannel;
  customer: { id: number; name: string; email: string };
  order_number: string | null;
  last_message_preview: string;
  last_message_at: string;
  has_pending_refund: boolean;
  tags: string[];
};

export type TicketCounts = { open: number; pending: number; solved: number };

export type TicketListResponse = {
  data: TicketListItem[];
  meta: { counts: TicketCounts };
};

export type TicketMessage = {
  id: number;
  author_type: "customer" | "agent" | "note";
  author_name: string;
  body: string;
  created_at: string;
  via_copilot: boolean;
};

export type ShipmentStatus = "label_created" | "in_transit" | "out_for_delivery" | "delivered" | "exception";

export type Shipment = {
  carrier: string;
  tracking_number: string;
  status: ShipmentStatus;
  eta: string | null;
  last_event: string | null;
};

export type OrderStatus =
  | "paid"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded"
  | "partially_refunded";

export type Address = {
  line1: string;
  line2: string | null;
  city: string;
  region: string | null;
  postal_code: string;
  country: string;
};

export type OrderItem = { name: string; sku: string; qty: number; unit_price_cents: number };

export type OrderSummary = {
  id: number;
  number: string;
  status: OrderStatus;
  total_cents: number;
  refunded_cents: number;
  currency: string;
  placed_at: string;
  items: OrderItem[];
  shipping_address: Address;
  shipment: Shipment | null;
};

export type Customer = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  city: string;
  country: string;
  customer_since: string;
  orders_count: number;
  lifetime_value_cents: number;
  currency: string;
  notes: string | null;
};

export type ActionOutcome = "ok" | "denied" | "needs_approval" | "error";

export type CopilotAction = {
  tool: string;
  label: string;
  outcome: ActionOutcome;
  summary: string;
};

export type CopilotMessage = {
  id: number;
  role: "user" | "assistant";
  text: string;
  actions: CopilotAction[];
  draft: { body: string } | null;
  created_at: string;
};

export type TicketDetail = TicketListItem & {
  created_at: string;
  assigned_to: { id: number; name: string } | null;
};

export type TicketDetailResponse = {
  ticket: TicketDetail;
  messages: TicketMessage[];
  customer: Customer;
  orders: OrderSummary[];
  refunds: Refund[];
  copilot: { messages: CopilotMessage[] };
};

export type UpdateTicketResponse = { ticket: TicketListItem };

// ---------------------------------------------------------------- Copilot

export type CopilotBudget = { spent_today_usd: number; limit_usd: number };

export type CopilotTurnResponse = {
  user_message: CopilotMessage;
  reply: CopilotMessage;
  usage: { input_tokens: number; output_tokens: number; cost_usd: number };
  budget: CopilotBudget;
};

// ---------------------------------------------------------------- Refunds

export type RefundStatus = "pending_approval" | "processed" | "rejected";

export type Refund = {
  id: number;
  order_number: string;
  customer_name: string;
  ticket_id: number | null;
  amount_cents: number;
  currency: string;
  reason: string;
  status: RefundStatus;
  requested_by: { id: number; name: string };
  requested_via: "copilot" | "manual";
  decided_by: { id: number; name: string } | null;
  decision_note: string | null;
  order_total_cents: number;
  already_refunded_cents: number;
  created_at: string;
  decided_at: string | null;
};

export type RefundListResponse = { data: Refund[] };

// ---------------------------------------------------------------- AI activity and usage

export type AiAction = {
  id: number;
  tool: string;
  label: string;
  outcome: ActionOutcome;
  summary: string;
  input: Record<string, unknown>;
  user: { id: number; name: string };
  ticket: { id: number; subject: string } | null;
  created_at: string;
};

export type AiActionListResponse = {
  data: AiAction[];
  meta: { current_page: number; last_page: number; total: number };
};

export type UsageResponse = {
  today: { cost_usd: number; turns: number; limit_usd_per_user: number; my_spend_usd: number };
  last_7_days: { date: string; cost_usd: number; turns: number }[];
  outcomes: Record<ActionOutcome, number>;
  top_tools: { tool: string; count: number }[];
  by_user: { user: { id: number; name: string }; cost_usd: number; turns: number }[];
};
