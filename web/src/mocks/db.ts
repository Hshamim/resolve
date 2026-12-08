import "server-only";
import type {
  AiAction,
  CopilotMessage,
  Customer,
  OrderSummary,
  Refund,
  TicketChannel,
  TicketMessage,
  TicketPriority,
  TicketStatus,
  User,
} from "@/lib/types";
import { seedDatabase } from "./seed";

export type MockUser = User & { password: string | null; token: string };

export type MockOrder = OrderSummary & { customer_id: number };

export type MockTicket = {
  id: number;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;
  channel: TicketChannel;
  customer_id: number;
  order_id: number | null;
  tags: string[];
  created_at: string;
  assigned_to: number | null;
};

export type MockMessage = TicketMessage & { ticket_id: number };

export type MockTurn = {
  id: number;
  user_id: number;
  ticket_id: number;
  cost_usd: number;
  created_at: string;
};

export type MockAction = AiAction & { turn_id: number };

export type MockDb = {
  users: MockUser[];
  customers: Customer[];
  orders: MockOrder[];
  tickets: MockTicket[];
  messages: MockMessage[];
  refunds: Refund[];
  turns: MockTurn[];
  actions: MockAction[];
  /** Copilot chats keyed by `${userId}:${ticketId}`. */
  copilot: Record<string, CopilotMessage[]>;
  seq: { message: number; refund: number; copilot: number; turn: number; action: number };
};

export const DAILY_LIMIT_USD = 2;

// Kept on globalThis so Route Handlers and Server Components share one in-memory
// database in the dev server (they can load separate copies of this module).
const globalStore = globalThis as typeof globalThis & { __resolveMockDb?: MockDb };

export function db(): MockDb {
  globalStore.__resolveMockDb ??= seedDatabase();
  return globalStore.__resolveMockDb;
}

export function nextId(key: keyof MockDb["seq"]): number {
  const store = db();
  store.seq[key] += 1;
  return store.seq[key];
}

export const threadKey = (userId: number, ticketId: number) => `${userId}:${ticketId}`;
