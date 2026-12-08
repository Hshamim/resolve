import Link from "next/link";
import { cn } from "@/lib/cn";
import type { ActionOutcome } from "@/lib/types";

const FILTERS: { value: ActionOutcome | null; label: string; dot?: string }[] = [
  { value: null, label: "All" },
  { value: "ok", label: "OK", dot: "bg-emerald-500" },
  { value: "denied", label: "Denied", dot: "bg-rose-500" },
  { value: "needs_approval", label: "Needs approval", dot: "bg-amber-500" },
  { value: "error", label: "Error", dot: "bg-orange-500" },
];

export function OutcomeFilter({ active }: { active: ActionOutcome | null }) {
  return (
    <nav aria-label="Filter by outcome" className="flex flex-wrap gap-1.5">
      {FILTERS.map((filter) => {
        const selected = filter.value === active;
        return (
          <Link
            key={filter.label}
            href={filter.value ? `/activity?outcome=${filter.value}` : "/activity"}
            aria-current={selected ? "page" : undefined}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition",
              selected
                ? "border-zinc-900 bg-zinc-900 text-white"
                : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900",
            )}
          >
            {filter.dot && <span className={cn("size-1.5 rounded-full", filter.dot)} aria-hidden />}
            {filter.label}
          </Link>
        );
      })}
    </nav>
  );
}
