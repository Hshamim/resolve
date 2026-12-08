import { CalendarDays, Mail, MapPin, Phone, ReceiptText, StickyNote } from "lucide-react";
import { RefundStatusBadge, ViaCopilotBadge } from "@/components/domain/badges";
import { Avatar } from "@/components/ui/avatar";
import { Time } from "@/components/ui/time";
import { formatMoney, formatMonthYear } from "@/lib/format";
import type { Customer, OrderSummary, Refund } from "@/lib/types";
import { OrderCard } from "./order-card";

type Props = { customer: Customer; orders: OrderSummary[]; refunds: Refund[]; ticketOrderNumber: string | null };

export function CustomerPanel({ customer, orders, refunds, ticketOrderNumber }: Props) {
  return (
    <div className="scroll-thin h-full space-y-6 overflow-y-auto px-4 py-4">
      <section aria-labelledby="customer-heading">
        <div className="flex items-start gap-3">
          <Avatar name={customer.name} size="xl" />
          <div className="min-w-0 pt-0.5">
            <h3 id="customer-heading" className="truncate text-[15px] font-semibold text-zinc-900">
              {customer.name}
            </h3>
            <a href={`mailto:${customer.email}`} className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-zinc-500 hover:text-accent-700">
              <Mail className="size-3.5 shrink-0" aria-hidden />
              {customer.email}
            </a>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-zinc-500">
              {customer.phone && (
                <span className="flex items-center gap-1.5">
                  <Phone className="size-3.5" aria-hidden />
                  {customer.phone}
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <MapPin className="size-3.5" aria-hidden />
                {customer.city}, {customer.country}
              </span>
            </div>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-3 divide-x divide-zinc-100 rounded-xl border border-zinc-200/80 bg-zinc-50/50">
          <Stat label="Customer since" value={formatMonthYear(customer.customer_since)} icon={<CalendarDays className="size-3" aria-hidden />} />
          <Stat label="Lifetime value" value={formatMoney(customer.lifetime_value_cents, customer.currency)} />
          <Stat label="Orders" value={String(customer.orders_count)} />
        </dl>

        {customer.notes && (
          <div className="mt-3 flex gap-2 rounded-lg border border-amber-200/80 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-900">
            <StickyNote className="mt-0.5 size-3.5 shrink-0 text-amber-600" aria-hidden />
            <p>
              <span className="font-semibold">Account notes · </span>
              {customer.notes}
            </p>
          </div>
        )}
      </section>

      <section aria-labelledby="orders-heading">
        <h3 id="orders-heading" className="mb-2.5 flex items-center justify-between text-xs font-semibold text-zinc-900">
          Orders
          <span className="font-normal text-zinc-400">{orders.length === 1 ? "1 order" : `${orders.length} orders, newest first`}</span>
        </h3>
        {orders.length === 0 ? (
          <p className="rounded-lg border border-dashed border-zinc-200 px-3 py-4 text-center text-xs text-zinc-500">No orders yet.</p>
        ) : (
          <div className="space-y-2.5">
            {orders.map((order) => (
              <OrderCard key={order.id} order={order} isTicketOrder={order.number === ticketOrderNumber} />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="refunds-heading">
        <h3 id="refunds-heading" className="mb-2.5 text-xs font-semibold text-zinc-900">
          Refunds on this ticket
        </h3>
        {refunds.length === 0 ? (
          <p className="flex items-center gap-2 rounded-lg border border-dashed border-zinc-200 px-3 py-3 text-xs text-zinc-500">
            <ReceiptText className="size-3.5 text-zinc-400" aria-hidden />
            No refunds requested on this ticket.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {refunds.map((refund) => (
              <li key={refund.id} className="rounded-xl border border-zinc-200/80 bg-white px-3.5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-zinc-900 tabular-nums">
                    {formatMoney(refund.amount_cents, refund.currency)}
                    <span className="ml-1.5 font-mono text-[11px] font-normal text-zinc-400">{refund.order_number}</span>
                  </span>
                  <RefundStatusBadge status={refund.status} />
                </div>
                <p className="mt-1 text-xs leading-relaxed text-zinc-600">{refund.reason}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-zinc-500">
                  <span>
                    Requested by {refund.requested_by.name} · <Time iso={refund.created_at} />
                  </span>
                  {refund.requested_via === "copilot" && <ViaCopilotBadge />}
                </div>
                {refund.decided_by && (
                  <p className="mt-1.5 text-[11px] text-zinc-500">
                    {refund.status === "rejected" ? "Rejected" : "Approved"} by {refund.decided_by.name}
                    {refund.decision_note && <span className="text-zinc-600">: “{refund.decision_note}”</span>}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="px-3 py-2.5">
      <dt className="flex items-center gap-1 text-[10.5px] font-medium tracking-wide text-zinc-400 uppercase">
        {icon}
        {label}
      </dt>
      <dd className="mt-0.5 text-[13px] font-semibold text-zinc-900">{value}</dd>
    </div>
  );
}
