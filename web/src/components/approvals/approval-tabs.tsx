"use client";

import { Ban, CheckCircle2, Hourglass } from "lucide-react";
import { LinkTabs } from "@/components/ui/tabs";
import type { RefundStatus } from "@/lib/types";

export function ApprovalTabs({ active, counts }: { active: RefundStatus; counts: Record<RefundStatus, number> }) {
  return (
    <LinkTabs
      label="Refund status"
      className="mt-5"
      active={active}
      hrefFor={(value) => (value === "pending_approval" ? "/approvals" : `/approvals?status=${value}`)}
      items={[
        { value: "pending_approval", label: "Waiting", count: counts.pending_approval, icon: <Hourglass className="size-3.5" aria-hidden /> },
        { value: "processed", label: "Processed", count: counts.processed, icon: <CheckCircle2 className="size-3.5" aria-hidden /> },
        { value: "rejected", label: "Rejected", count: counts.rejected, icon: <Ban className="size-3.5" aria-hidden /> },
      ]}
    />
  );
}
