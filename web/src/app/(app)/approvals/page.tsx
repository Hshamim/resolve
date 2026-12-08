import { CheckCheck, Info, Inbox } from "lucide-react";
import type { Metadata } from "next";
import { ApprovalCard } from "@/components/approvals/approval-card";
import { RefundHistory } from "@/components/approvals/refund-history";
import { ApprovalTabs } from "@/components/approvals/approval-tabs";
import { PageHeader } from "@/components/shell/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { getMe, getRefunds } from "@/lib/api/server";
import type { Refund, RefundStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Approvals" };

const STATUSES: RefundStatus[] = ["pending_approval", "processed", "rejected"];

export default async function ApprovalsPage({ searchParams }: PageProps<"/approvals">) {
  const params = await searchParams;
  const status = STATUSES.find((s) => s === params.status) ?? "pending_approval";

  const [me, pending, processed, rejected] = await Promise.all([
    getMe(),
    getRefunds("pending_approval"),
    getRefunds("processed"),
    getRefunds("rejected"),
  ]);

  const isManager = me.role === "manager";
  // Agents get a read-only view of their own requests (filtered here as well, in case the API
  // returns the whole team's list).
  const visible = (list: Refund[]) => (isManager ? list : list.filter((r) => r.requested_by.id === me.id));
  const lists = {
    pending_approval: visible(pending.data),
    processed: visible(processed.data),
    rejected: visible(rejected.data),
  };
  const refunds = lists[status];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader
        title="Approvals"
        description={
          isManager
            ? "Refunds above an agent's $50.00 limit wait here. Nothing is paid out until you approve it."
            : "Refunds you asked for that are above $50.00. A manager approves or rejects them."
        }
      />

      {!isManager && (
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-accent-100 bg-accent-50/70 px-4 py-3 text-[13px] text-accent-900">
          <Info className="mt-0.5 size-4 shrink-0 text-accent-600" aria-hidden />
          <p>
            <span className="font-semibold">Only managers approve refunds.</span> You can follow your requests here; the
            decision also shows on the ticket. Refunds up to $50.00 that you or Copilot request are processed at once.
          </p>
        </div>
      )}

      <ApprovalTabs
        active={status}
        counts={{
          pending_approval: lists.pending_approval.length,
          processed: lists.processed.length,
          rejected: lists.rejected.length,
        }}
      />

      <div className="mt-5">
        {refunds.length === 0 ? (
          <Card>
            {status === "pending_approval" ? (
              <EmptyState
                tone="green"
                icon={<CheckCheck className="size-5" />}
                title={isManager ? "All caught up" : "Nothing waiting"}
                description={
                  isManager
                    ? "No refunds are waiting for approval. New requests from agents and Copilot will appear here."
                    : "None of your refund requests are waiting for a manager."
                }
              />
            ) : (
              <EmptyState
                icon={<Inbox className="size-5" />}
                title={status === "processed" ? "No processed refunds yet" : "No rejected refunds"}
                description="Decided refunds are listed here with who decided and why."
              />
            )}
          </Card>
        ) : status === "pending_approval" ? (
          <div className="grid gap-4 xl:grid-cols-2">
            {refunds.map((refund) => (
              <ApprovalCard key={refund.id} refund={refund} canDecide={isManager} />
            ))}
          </div>
        ) : (
          <RefundHistory refunds={refunds} />
        )}
      </div>
    </div>
  );
}
