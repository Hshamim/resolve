import {
  AlertTriangle,
  Ban,
  BookOpen,
  CheckCircle2,
  Hourglass,
  ListOrdered,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  PenLine,
  ReceiptText,
  Sparkles,
  Truck,
  UserRound,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import type {
  ActionOutcome,
  OrderStatus,
  RefundStatus,
  Role,
  ShipmentStatus,
  TicketChannel,
  TicketPriority,
  TicketStatus,
} from "@/lib/types";

// ---------------------------------------------------------------- tickets

const TICKET_STATUS: Record<TicketStatus, { tone: BadgeTone; label: string }> = {
  open: { tone: "accent", label: "Open" },
  pending: { tone: "amber", label: "Pending" },
  solved: { tone: "green", label: "Solved" },
};

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  const { tone, label } = TICKET_STATUS[status];
  return (
    <Badge tone={tone} dot>
      {label}
    </Badge>
  );
}

export const ticketStatusDot: Record<TicketStatus, string> = {
  open: "bg-accent-500",
  pending: "bg-amber-500",
  solved: "bg-emerald-500",
};

const PRIORITY: Record<TicketPriority, { label: string; bars: number; className: string }> = {
  urgent: { label: "Urgent", bars: 3, className: "text-rose-600" },
  high: { label: "High", bars: 3, className: "text-orange-600" },
  normal: { label: "Normal", bars: 2, className: "text-zinc-600" },
  low: { label: "Low", bars: 1, className: "text-zinc-500" },
};

/** Linear-style signal bars; urgent gets a filled alert square. */
export function PriorityIcon({ priority, className }: { priority: TicketPriority; className?: string }) {
  if (priority === "urgent") {
    return (
      <svg viewBox="0 0 16 16" className={cn("size-4 text-rose-600", className)} aria-hidden>
        <rect x="1.5" y="1.5" width="13" height="13" rx="3.5" fill="currentColor" />
        <path d="M8 4.6v4.2" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="8" cy="11.3" r="1.05" fill="#fff" />
      </svg>
    );
  }
  const { bars } = PRIORITY[priority];
  return (
    <svg viewBox="0 0 16 16" className={cn("size-4", PRIORITY[priority].className, className)} aria-hidden>
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          x={2 + i * 4.5}
          y={10 - i * 3.5}
          width="3"
          height={4 + i * 3.5}
          rx="1"
          fill="currentColor"
          fillOpacity={i < bars ? 1 : 0.2}
        />
      ))}
    </svg>
  );
}

export function PriorityBadge({ priority, showLow = true }: { priority: TicketPriority; showLow?: boolean }) {
  if (!showLow && (priority === "low" || priority === "normal")) return null;
  const tone: BadgeTone = priority === "urgent" ? "red" : priority === "high" ? "orange" : "outline";
  return (
    <Badge tone={tone} icon={<PriorityIcon priority={priority} className="size-3.5" />}>
      {PRIORITY[priority].label}
    </Badge>
  );
}

export const priorityLabel = (priority: TicketPriority) => PRIORITY[priority].label;

export function ChannelIcon({ channel, className }: { channel: TicketChannel; className?: string }) {
  const Icon = channel === "email" ? Mail : MessageCircle;
  return <Icon className={cn("size-3.5", className)} aria-label={channel === "email" ? "Email" : "Chat"} />;
}

// ---------------------------------------------------------------- Copilot

const OUTCOME: Record<ActionOutcome, { tone: BadgeTone; label: string; icon: LucideIcon }> = {
  ok: { tone: "green", label: "OK", icon: CheckCircle2 },
  denied: { tone: "red", label: "Denied", icon: Ban },
  needs_approval: { tone: "amber", label: "Needs approval", icon: Hourglass },
  error: { tone: "orange", label: "Error", icon: AlertTriangle },
};

export const outcomeLabel = (outcome: ActionOutcome) => OUTCOME[outcome].label;

export function OutcomeBadge({ outcome, size = "sm" }: { outcome: ActionOutcome; size?: "sm" | "md" }) {
  const { tone, label, icon: Icon } = OUTCOME[outcome];
  return (
    <Badge tone={tone} size={size} icon={<Icon className="size-3" aria-hidden />}>
      {label}
    </Badge>
  );
}

type ToolKind = "refund" | "address" | "shipment" | "orders" | "order" | "policy" | "customer" | "draft" | "other";

const TOOL_KINDS: [RegExp, ToolKind][] = [
  [/refund/, "refund"],
  [/address/, "address"],
  [/shipment|track|carrier/, "shipment"],
  [/list_orders|orders/, "orders"],
  [/order/, "order"],
  [/polic|faq|knowledge/, "policy"],
  [/customer/, "customer"],
  [/draft|reply|note/, "draft"],
];

function toolKind(tool: string): ToolKind {
  return TOOL_KINDS.find(([pattern]) => pattern.test(tool))?.[1] ?? "other";
}

/** Icon per Copilot tool, matched on the tool name so new tools still get a sensible icon. */
export function ToolIcon({ tool, className }: { tool: string; className?: string }) {
  const props = { className: cn("size-4", className), "aria-hidden": true } as const;
  switch (toolKind(tool)) {
    case "refund":
      return <ReceiptText {...props} />;
    case "address":
      return <MapPin {...props} />;
    case "shipment":
      return <Truck {...props} />;
    case "orders":
      return <ListOrdered {...props} />;
    case "order":
      return <Package {...props} />;
    case "policy":
      return <BookOpen {...props} />;
    case "customer":
      return <UserRound {...props} />;
    case "draft":
      return <PenLine {...props} />;
    default:
      return <Wrench {...props} />;
  }
}

/** "request_refund" -> "request_refund" in mono; used where the raw tool name helps (audit log). */
export function ToolName({ tool }: { tool: string }) {
  return <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-zinc-700">{tool}</code>;
}

export function ViaCopilotBadge({ className }: { className?: string }) {
  return (
    <Badge tone="accent" className={className} icon={<Sparkles className="size-3" aria-hidden />}>
      via Copilot
    </Badge>
  );
}

// ---------------------------------------------------------------- orders and refunds

const ORDER_STATUS: Record<OrderStatus, { tone: BadgeTone; label: string }> = {
  paid: { tone: "blue", label: "Paid" },
  packed: { tone: "violet", label: "Packed" },
  shipped: { tone: "sky", label: "Shipped" },
  delivered: { tone: "green", label: "Delivered" },
  cancelled: { tone: "neutral", label: "Cancelled" },
  refunded: { tone: "red", label: "Refunded" },
  partially_refunded: { tone: "amber", label: "Partly refunded" },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { tone, label } = ORDER_STATUS[status];
  return (
    <Badge tone={tone} dot>
      {label}
    </Badge>
  );
}

const REFUND_STATUS: Record<RefundStatus, { tone: BadgeTone; label: string; icon: LucideIcon }> = {
  pending_approval: { tone: "amber", label: "Waiting for approval", icon: Hourglass },
  processed: { tone: "green", label: "Processed", icon: CheckCircle2 },
  rejected: { tone: "red", label: "Rejected", icon: Ban },
};

export function RefundStatusBadge({ status }: { status: RefundStatus }) {
  const { tone, label, icon: Icon } = REFUND_STATUS[status];
  return (
    <Badge tone={tone} icon={<Icon className="size-3" aria-hidden />}>
      {label}
    </Badge>
  );
}

export function RoleBadge({ role }: { role: Role }) {
  return <Badge tone={role === "manager" ? "violet" : "neutral"}>{role === "manager" ? "Manager" : "Agent"}</Badge>;
}

export const SHIPMENT_STEPS: { status: Exclude<ShipmentStatus, "exception">; label: string }[] = [
  { status: "label_created", label: "Label created" },
  { status: "in_transit", label: "In transit" },
  { status: "out_for_delivery", label: "Out for delivery" },
  { status: "delivered", label: "Delivered" },
];
