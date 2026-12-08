import { formatMoney } from "@/lib/format";
import type { Refund } from "@/lib/types";

/**
 * One whole (the order total) split into: already refunded, this refund, and what stays.
 * Thin segmented bar + legend with amounts, so colour never carries the meaning alone.
 */
export function OrderRefundBar({ refund }: { refund: Refund }) {
  const total = Math.max(refund.order_total_cents, 1);
  const before = refund.already_refunded_cents;
  const now = refund.amount_cents;
  const left = Math.max(0, refund.order_total_cents - before - now);
  const parts = [
    { key: "before", value: before, label: "Already refunded", className: "bg-zinc-400" },
    { key: "now", value: now, label: "This refund", className: "bg-amber-500" },
    { key: "left", value: left, label: "Left after", className: "bg-zinc-200" },
  ].filter((p) => p.value > 0 || p.key !== "before");

  return (
    <div>
      <div className="flex items-baseline justify-between text-xs">
        <span className="text-zinc-500">Order total</span>
        <span className="font-medium text-zinc-800 tabular-nums">{formatMoney(refund.order_total_cents, refund.currency)}</span>
      </div>
      <div
        className="mt-1.5 flex h-2 gap-0.5 overflow-hidden rounded-full"
        role="img"
        aria-label={`${formatMoney(before, refund.currency)} already refunded, ${formatMoney(now, refund.currency)} in this refund, ${formatMoney(left, refund.currency)} left of ${formatMoney(refund.order_total_cents, refund.currency)}`}
      >
        {parts.map((part) =>
          part.value > 0 ? (
            <span key={part.key} className={`${part.className} h-full first:rounded-l-full last:rounded-r-full`} style={{ width: `${(part.value / total) * 100}%` }} />
          ) : null,
        )}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-zinc-500">
        {parts.map((part) => (
          <li key={part.key} className="inline-flex items-center gap-1.5">
            <span className={`size-2 rounded-sm ${part.className}`} aria-hidden />
            {part.label} <span className="font-medium text-zinc-700 tabular-nums">{formatMoney(part.value, refund.currency)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
