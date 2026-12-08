"use client";

import { ChevronDown, MapPin } from "lucide-react";
import { useState } from "react";
import { OrderStatusBadge } from "@/components/domain/badges";
import { Badge } from "@/components/ui/badge";
import { Time } from "@/components/ui/time";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/format";
import type { OrderSummary } from "@/lib/types";
import { ShipmentTracker } from "./shipment-tracker";

export function OrderCard({ order, isTicketOrder }: { order: OrderSummary; isTicketOrder: boolean }) {
  const [open, setOpen] = useState(isTicketOrder);
  const panelId = `order-${order.id}`;
  const itemCount = order.items.reduce((sum, item) => sum + item.qty, 0);
  const a = order.shipping_address;

  return (
    <div className={cn("rounded-xl border bg-white", isTicketOrder ? "border-accent-200 ring-4 ring-accent-500/5" : "border-zinc-200/80")}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left hover:bg-zinc-50/60"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[13px] font-semibold text-zinc-900">{order.number}</span>
            <OrderStatusBadge status={order.status} />
            {isTicketOrder && <Badge tone="accent">This ticket</Badge>}
          </div>
          <p className="mt-1 text-xs text-zinc-500">
            <Time iso={order.placed_at} format="date" /> · {itemCount} {itemCount === 1 ? "item" : "items"}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[13px] font-semibold text-zinc-900 tabular-nums">{formatMoney(order.total_cents, order.currency)}</p>
          {order.refunded_cents > 0 && (
            <p className="text-[11px] text-rose-600 tabular-nums">−{formatMoney(order.refunded_cents, order.currency)} refunded</p>
          )}
        </div>
        <ChevronDown className={cn("size-4 shrink-0 text-zinc-400 transition-transform", open && "rotate-180")} aria-hidden />
      </button>

      {open && (
        <div id={panelId} className="space-y-3 border-t border-zinc-100 px-3.5 pt-3 pb-3.5">
          <ul className="space-y-1.5">
            {order.items.map((item) => (
              <li key={item.sku} className="flex items-baseline justify-between gap-3 text-xs">
                <span className="min-w-0">
                  <span className="text-zinc-800">
                    {item.qty > 1 && <span className="font-medium text-zinc-500">{item.qty} × </span>}
                    {item.name}
                  </span>
                  <span className="ml-1.5 font-mono text-[10.5px] text-zinc-400">{item.sku}</span>
                </span>
                <span className="shrink-0 text-zinc-600 tabular-nums">{formatMoney(item.unit_price_cents * item.qty, order.currency)}</span>
              </li>
            ))}
          </ul>

          {order.refunded_cents > 0 && <RefundedBar order={order} />}

          <div className="flex gap-2 text-xs text-zinc-600">
            <MapPin className="mt-0.5 size-3.5 shrink-0 text-zinc-400" aria-hidden />
            <address className="not-italic leading-relaxed">
              {a.line1}
              {a.line2 && <>, {a.line2}</>}
              <br />
              {a.city}
              {a.region && `, ${a.region}`} {a.postal_code} · {a.country}
            </address>
          </div>

          {order.shipment ? (
            <ShipmentTracker shipment={order.shipment} />
          ) : (
            <p className="rounded-lg border border-dashed border-zinc-200 px-3 py-2 text-xs text-zinc-500">
              {order.status === "cancelled" || order.status === "refunded"
                ? "Not shipped: the order was cancelled."
                : "Not shipped yet. The address can still be changed."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function RefundedBar({ order }: { order: OrderSummary }) {
  const ratio = Math.min(1, order.refunded_cents / order.total_cents);
  return (
    <div>
      <div className="flex justify-between text-[11px] text-zinc-500">
        <span>Refunded</span>
        <span className="tabular-nums">
          {formatMoney(order.refunded_cents, order.currency)} of {formatMoney(order.total_cents, order.currency)}
        </span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-100">
        <div className="h-full rounded-full bg-rose-400" style={{ width: `${ratio * 100}%` }} />
      </div>
    </div>
  );
}
