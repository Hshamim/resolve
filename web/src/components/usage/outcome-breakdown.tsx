import { AlertTriangle, Ban, CheckCircle2, Hourglass, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatNumber, formatPercent } from "@/lib/format";
import type { ActionOutcome, UsageResponse } from "@/lib/types";

// Status colours (good / warning / critical / serious), always paired with an icon and a label.
const PARTS: { key: ActionOutcome; label: string; icon: LucideIcon; fill: string; ink: string; iconInk: string }[] = [
  { key: "ok", label: "OK", icon: CheckCircle2, fill: "bg-status-good", ink: "text-white", iconInk: "text-emerald-600" },
  { key: "needs_approval", label: "Needs approval", icon: Hourglass, fill: "bg-status-warning", ink: "text-zinc-950", iconInk: "text-amber-600" },
  { key: "denied", label: "Denied", icon: Ban, fill: "bg-status-critical", ink: "text-white", iconInk: "text-rose-600" },
  { key: "error", label: "Error", icon: AlertTriangle, fill: "bg-status-serious", ink: "text-white", iconInk: "text-orange-600" },
];

/** Tall segmented bar (one whole, split into parts) + a legend that carries names and counts. */
export function OutcomeBreakdown({ outcomes, total }: { outcomes: UsageResponse["outcomes"]; total: number }) {
  if (total === 0) {
    return <p className="px-5 pb-5 text-[13px] text-zinc-500">No tool calls in this period.</p>;
  }

  const description = PARTS.map((p) => `${p.label} ${outcomes[p.key]}`).join(", ");

  return (
    <div className="px-5 pb-5">
      <p className="text-[26px] leading-none font-semibold tracking-tight text-zinc-900">{formatNumber(total)}</p>
      <p className="mt-1 text-xs text-zinc-500">tool calls</p>

      <div className="mt-4 flex h-7 gap-0.5" role="img" aria-label={`Outcomes of ${total} tool calls: ${description}`}>
        {PARTS.map((part) => {
          const value = outcomes[part.key];
          if (value === 0) return null;
          const share = value / total;
          return (
            <div
              key={part.key}
              className={cn("flex h-full items-center overflow-hidden rounded-[4px]", part.fill)}
              style={{ width: `${share * 100}%` }}
              title={`${part.label}: ${value} (${formatPercent(share)})`}
            >
              {share >= 0.12 && <span className={cn("pl-2 text-[11px] font-semibold tabular-nums", part.ink)}>{formatPercent(share)}</span>}
            </div>
          );
        })}
      </div>

      <ul className="mt-5 space-y-2.5">
        {PARTS.map((part) => {
          const value = outcomes[part.key];
          return (
            <li key={part.key} className="flex items-center gap-2.5 text-[13px]">
              <span className={cn("size-2.5 rounded-sm", part.fill)} aria-hidden />
              <part.icon className={cn("size-3.5", part.iconInk)} aria-hidden />
              <span className="flex-1 text-zinc-700">{part.label}</span>
              <span className="font-medium text-zinc-900 tabular-nums">{formatNumber(value)}</span>
              <span className="w-10 text-right text-xs text-zinc-400 tabular-nums">{formatPercent(value / total)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
