import { CheckCheck, FileClock, ScrollText, Sparkles } from "lucide-react";
import { OutcomeBadge, ToolIcon } from "@/components/domain/badges";
import type { ActionOutcome } from "@/lib/types";

const PREVIEW_ACTIONS: { tool: string; label: string; outcome: ActionOutcome; summary: string }[] = [
  {
    tool: "get_order",
    label: "Looked up order KS-10388",
    outcome: "ok",
    summary: "Delivered 4 days ago · $129.00 · nothing refunded yet",
  },
  {
    tool: "request_refund",
    label: "Requested a $900.00 refund",
    outcome: "denied",
    summary: "Blocked by the server: more than the $129.00 left on the order.",
  },
  {
    tool: "request_refund",
    label: "Requested a $64.00 refund",
    outcome: "needs_approval",
    summary: "Over the $50.00 agent limit, so it waits for a manager.",
  },
];

const POINTS = [
  { icon: CheckCheck, title: "Every action is a card", text: "Lookups, address changes and refunds, each with a clear outcome." },
  { icon: FileClock, title: "People stay in control", text: "Drafts go into your composer. Big refunds wait for a manager." },
  { icon: ScrollText, title: "Nothing is hidden", text: "Every tool call is logged, with cost and limits per user." },
];

/** Static marketing panel on the sign-in page: shows what the Copilot looks like. */
export function ProductPreview() {
  return (
    <aside className="relative hidden overflow-hidden bg-zinc-950 lg:flex lg:flex-col lg:justify-center" aria-label="Product overview">
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 15%, rgba(99,102,241,0.55), transparent 45%), radial-gradient(circle at 85% 80%, rgba(56,189,248,0.25), transparent 40%)",
        }}
      />
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      <div className="relative mx-auto w-full max-w-[520px] px-10 py-16">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-indigo-200 ring-1 ring-white/15">
          <Sparkles className="size-3.5" aria-hidden />
          Copilot for support teams
        </p>
        <h2 className="mt-5 text-[28px] leading-tight font-semibold tracking-tight text-white">
          Answers grounded in real orders. Refunds that ask first.
        </h2>

        <div className="mt-9 rounded-2xl bg-white p-4 shadow-2xl shadow-black/40 ring-1 ring-white/10">
          <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
            <span className="flex size-6 items-center justify-center rounded-md bg-accent-600 text-white">
              <Sparkles className="size-3.5" aria-hidden />
            </span>
            <span className="text-[13px] font-semibold text-zinc-900">Copilot</span>
            <span className="ml-auto text-xs text-zinc-400">Ticket #1038</span>
          </div>
          <p className="mt-3 rounded-lg bg-zinc-100 px-3 py-2 text-[13px] text-zinc-700">
            Refund the $900 the customer asked for.
          </p>
          <ol className="mt-3 space-y-2">
            {PREVIEW_ACTIONS.map((action) => (
              <li key={action.label} className="flex items-start gap-3 rounded-lg border border-zinc-200/80 px-3 py-2.5">
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-zinc-50 text-zinc-500 ring-1 ring-zinc-200/70">
                  <ToolIcon tool={action.tool} className="size-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-[13px] font-medium text-zinc-900">{action.label}</span>
                    <OutcomeBadge outcome={action.outcome} />
                  </span>
                  <span className="mt-0.5 block text-xs text-zinc-500">{action.summary}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>

        <ul className="mt-10 grid gap-5">
          {POINTS.map((point) => (
            <li key={point.title} className="flex gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-indigo-200 ring-1 ring-white/10">
                <point.icon className="size-4" aria-hidden />
              </span>
              <span>
                <span className="block text-sm font-medium text-white">{point.title}</span>
                <span className="mt-0.5 block text-[13px] text-zinc-400">{point.text}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
