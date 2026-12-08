"use client";

import { ArrowUpRight, Check, Lock, MessageSquareText, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { RefundStatusBadge, ViaCopilotBadge } from "@/components/domain/badges";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { Time } from "@/components/ui/time";
import { useToast } from "@/components/ui/toast";
import { isApiError } from "@/lib/api/errors";
import { approveRefund, rejectRefund } from "@/lib/api/client";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/format";
import type { Refund } from "@/lib/types";
import { OrderRefundBar } from "./order-refund-bar";

export function ApprovalCard({ refund, canDecide }: { refund: Refund; canDecide: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [note, setNote] = useState("");
  const [showNote, setShowNote] = useState(false);
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);
  const [decided, setDecided] = useState<Refund["status"] | null>(null);
  const amount = formatMoney(refund.amount_cents, refund.currency);

  async function decide(action: "approve" | "reject") {
    setBusy(action);
    try {
      const result = action === "approve" ? await approveRefund(refund.id, note.trim() || undefined) : await rejectRefund(refund.id, note.trim() || undefined);
      setDecided(result.status);
      toast(
        action === "approve"
          ? { title: `Approved ${amount} for ${refund.customer_name}`, description: `Refund on ${refund.order_number} is processed.` }
          : { title: `Rejected ${amount} for ${refund.customer_name}`, description: note.trim() ? "Your note is saved with the decision." : undefined, tone: "info" },
      );
      router.refresh();
    } catch (error) {
      toast({
        title: action === "approve" ? "Couldn't approve the refund" : "Couldn't reject the refund",
        description: isApiError(error) ? error.message : undefined,
        tone: "error",
      });
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card className={cn("flex flex-col transition-opacity", decided && "opacity-60")} aria-label={`Refund of ${amount} for ${refund.customer_name}`}>
      <div className="flex items-start justify-between gap-4 px-5 pt-5">
        <div>
          <p className="text-2xl font-semibold tracking-tight text-zinc-900">{amount}</p>
          <p className="mt-1 text-[13px] text-zinc-600">
            <span className="font-medium text-zinc-900">{refund.customer_name}</span>
            <span className="text-zinc-300"> · </span>
            <span className="font-mono text-xs">{refund.order_number}</span>
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          {decided ? <RefundStatusBadge status={decided} /> : <RefundStatusBadge status={refund.status} />}
          <span className="text-xs text-zinc-400">
            <Time iso={refund.created_at} />
          </span>
        </div>
      </div>

      <div className="mt-4 space-y-4 px-5">
        <blockquote className="rounded-lg border-l-2 border-amber-300 bg-amber-50/60 px-3 py-2 text-[13px] leading-relaxed text-zinc-700">
          {refund.reason}
        </blockquote>

        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
          <Avatar name={refund.requested_by.name} size="xs" />
          <span>
            Requested by <span className="font-medium text-zinc-700">{refund.requested_by.name}</span>
          </span>
          {refund.requested_via === "copilot" ? <ViaCopilotBadge /> : <Badge tone="outline">Manual</Badge>}
          {refund.ticket_id && (
            <Link
              href={`/tickets/${refund.ticket_id}`}
              className="ml-auto inline-flex items-center gap-0.5 font-medium text-accent-600 hover:text-accent-700 hover:underline"
            >
              Ticket #{refund.ticket_id}
              <ArrowUpRight className="size-3" aria-hidden />
            </Link>
          )}
        </div>

        <OrderRefundBar refund={refund} />
      </div>

      <div className="mt-5 border-t border-zinc-100 px-5 py-3.5">
        {canDecide ? (
          decided ? (
            <p className="text-[13px] text-zinc-500">{decided === "processed" ? "Approved. Updating the list…" : "Rejected. Updating the list…"}</p>
          ) : (
            <div className="space-y-3">
              {showNote ? (
                <div>
                  <label htmlFor={`note-${refund.id}`} className="mb-1 block text-xs font-medium text-zinc-600">
                    Note for the agent <span className="font-normal text-zinc-400">(optional, saved with your decision)</span>
                  </label>
                  <Textarea
                    id={`note-${refund.id}`}
                    rows={2}
                    maxLength={500}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g. Approved, photo confirms the damage."
                    autoFocus
                  />
                </div>
              ) : null}
              <div className="flex flex-wrap items-center gap-2">
                {!showNote && (
                  <Button size="sm" variant="ghost" onClick={() => setShowNote(true)} icon={<MessageSquareText className="size-3.5" />}>
                    Add note
                  </Button>
                )}
                <div className="ml-auto flex gap-2">
                  <Button size="sm" variant="danger" onClick={() => decide("reject")} loading={busy === "reject"} disabled={busy !== null} icon={<X className="size-3.5" />}>
                    Reject
                  </Button>
                  <Button size="sm" variant="success" onClick={() => decide("approve")} loading={busy === "approve"} disabled={busy !== null} icon={<Check className="size-3.5" />}>
                    Approve {amount}
                  </Button>
                </div>
              </div>
            </div>
          )
        ) : (
          <p className="flex items-center gap-2 text-xs text-zinc-500">
            <Lock className="size-3.5 text-zinc-400" aria-hidden />
            Waiting for a manager. You&apos;ll see the decision here and on the ticket.
          </p>
        )}
      </div>
    </Card>
  );
}
