import Link from "next/link";
import { RefundStatusBadge, ViaCopilotBadge } from "@/components/domain/badges";
import { Card } from "@/components/ui/card";
import { Time } from "@/components/ui/time";
import { formatMoney } from "@/lib/format";
import type { Refund } from "@/lib/types";

export function RefundHistory({ refunds }: { refunds: Refund[] }) {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-[13px]">
          <thead className="border-b border-zinc-100 bg-zinc-50/70 text-[11px] font-medium tracking-wide text-zinc-500 uppercase">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">Amount</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Customer and order</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Requested</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Decision</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {refunds.map((refund) => (
              <tr key={refund.id} className="align-top">
                <td className="px-4 py-3.5">
                  <p className="font-semibold text-zinc-900 tabular-nums">{formatMoney(refund.amount_cents, refund.currency)}</p>
                  <div className="mt-1.5">
                    <RefundStatusBadge status={refund.status} />
                  </div>
                </td>
                <td className="max-w-sm px-4 py-3.5">
                  <p className="font-medium text-zinc-900">
                    {refund.customer_name} <span className="font-mono text-xs font-normal text-zinc-500">{refund.order_number}</span>
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-zinc-500">{refund.reason}</p>
                  {refund.ticket_id && (
                    <Link href={`/tickets/${refund.ticket_id}`} className="mt-1 inline-block text-xs font-medium text-accent-600 hover:underline">
                      Ticket #{refund.ticket_id}
                    </Link>
                  )}
                </td>
                <td className="px-4 py-3.5 text-xs text-zinc-500">
                  <p className="text-[13px] text-zinc-800">{refund.requested_by.name}</p>
                  <p className="mt-0.5">
                    <Time iso={refund.created_at} format="datetime" />
                  </p>
                  {refund.requested_via === "copilot" && <ViaCopilotBadge className="mt-1.5" />}
                </td>
                <td className="max-w-xs px-4 py-3.5 text-xs text-zinc-500">
                  {refund.decided_by ? (
                    <>
                      <p className="text-[13px] text-zinc-800">
                        {refund.status === "rejected" ? "Rejected" : "Approved"} by {refund.decided_by.name}
                      </p>
                      {refund.decided_at && (
                        <p className="mt-0.5">
                          <Time iso={refund.decided_at} format="datetime" />
                        </p>
                      )}
                      {refund.decision_note && <p className="mt-1.5 leading-relaxed text-zinc-600">“{refund.decision_note}”</p>}
                    </>
                  ) : (
                    <p className="text-[13px] text-zinc-600">Processed at once (within the requester&apos;s limit)</p>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
