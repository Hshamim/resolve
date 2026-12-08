import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { OutcomeBadge, ToolIcon } from "@/components/domain/badges";
import { cn } from "@/lib/cn";
import type { ActionOutcome, CopilotAction } from "@/lib/types";

const RAIL: Record<ActionOutcome, string> = {
  ok: "bg-emerald-50 text-emerald-600 ring-emerald-200/70",
  denied: "bg-rose-50 text-rose-600 ring-rose-200/70",
  needs_approval: "bg-amber-50 text-amber-600 ring-amber-200/80",
  error: "bg-orange-50 text-orange-600 ring-orange-200/70",
};

/** The tool calls an assistant message made, in the order they ran, as a connected list. */
export function ActionList({ actions }: { actions: CopilotAction[] }) {
  if (actions.length === 0) return null;
  return (
    <div className="rounded-xl border border-zinc-200/80 bg-white">
      <p className="flex items-center justify-between border-b border-zinc-100 px-3 py-1.5 text-[11px] font-medium tracking-wide text-zinc-400 uppercase">
        <span>
          {actions.length} {actions.length === 1 ? "action" : "actions"}
        </span>
        <span className="normal-case tracking-normal">logged</span>
      </p>
      <ol className="relative px-3 py-1">
        {actions.map((action, index) => (
          <ActionCard key={index} action={action} last={index === actions.length - 1} />
        ))}
      </ol>
    </div>
  );
}

function ActionCard({ action, last }: { action: CopilotAction; last: boolean }) {
  return (
    <li className="relative flex gap-3 py-2">
      {!last && <span aria-hidden className="absolute top-10 bottom-0 left-[13px] w-px bg-zinc-200" />}
      <span
        className={cn(
          "relative z-10 mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset",
          RAIL[action.outcome],
        )}
      >
        <ToolIcon tool={action.tool} className="size-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[13px] leading-snug font-medium text-zinc-900">{action.label}</p>
          <OutcomeBadge outcome={action.outcome} />
        </div>
        <p className="mt-0.5 text-xs leading-relaxed text-zinc-500">{action.summary}</p>
        {action.outcome === "needs_approval" && /refund/.test(action.tool) && (
          <Link
            href="/approvals"
            className="mt-1 inline-flex items-center gap-0.5 text-xs font-medium text-amber-700 hover:text-amber-800 hover:underline"
          >
            Open Approvals
            <ArrowUpRight className="size-3" aria-hidden />
          </Link>
        )}
      </div>
    </li>
  );
}
