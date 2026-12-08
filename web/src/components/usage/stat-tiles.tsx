import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { formatNumber, formatPercent, formatUsd } from "@/lib/format";
import type { UsageResponse } from "@/lib/types";

export function StatTiles({ usage, isManager, totalActions }: { usage: UsageResponse; isManager: boolean; totalActions: number }) {
  const weekCost = usage.last_7_days.reduce((sum, d) => sum + d.cost_usd, 0);
  const weekTurns = usage.last_7_days.reduce((sum, d) => sum + d.turns, 0);
  const perTurn = weekTurns > 0 ? weekCost / weekTurns : 0;
  const limit = usage.today.limit_usd_per_user;
  const ratio = limit > 0 ? usage.today.cost_usd / limit : 0;
  const flagged = usage.outcomes.needs_approval + usage.outcomes.denied;

  return (
    <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      <Tile label={isManager ? "Team spend today" : "Spent today"} value={formatUsd(usage.today.cost_usd)}>
        {isManager ? (
          <p className="text-xs text-zinc-500">Limit {formatUsd(limit)} per person per day</p>
        ) : (
          <BudgetMeter ratio={ratio} limit={limit} />
        )}
      </Tile>
      <Tile label="Copilot turns today" value={formatNumber(usage.today.turns)}>
        <p className="text-xs text-zinc-500">One turn is one question and its answer</p>
      </Tile>
      <Tile label="Last 7 days" value={formatUsd(weekCost)}>
        <p className="text-xs text-zinc-500">
          {formatNumber(weekTurns)} turns · {formatUsd(perTurn, { precise: true })} per turn on average
        </p>
      </Tile>
      <Tile label="Tool calls logged" value={formatNumber(totalActions)}>
        <p className="text-xs text-zinc-500">
          {formatNumber(flagged)} stopped by a rule or sent for approval
        </p>
      </Tile>
    </div>
  );
}

function Tile({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <Card className="px-4 py-4 sm:px-5">
      <p className="text-xs font-medium text-zinc-500">{label}</p>
      <p className="mt-1.5 text-[26px] leading-none font-semibold tracking-tight text-zinc-900">{value}</p>
      <div className="mt-3">{children}</div>
    </Card>
  );
}

/** Fill carries severity (accent → warning → danger); the track is a lighter step of the same ramp. */
function BudgetMeter({ ratio, limit }: { ratio: number; limit: number }) {
  const clamped = Math.min(1, Math.max(0, ratio));
  const fill = ratio >= 1 ? "bg-rose-500" : ratio >= 0.8 ? "bg-amber-500" : "bg-accent-500";
  const track = ratio >= 1 ? "bg-rose-100" : ratio >= 0.8 ? "bg-amber-100" : "bg-accent-100";
  return (
    <div>
      <div
        className={cn("h-1.5 overflow-hidden rounded-full", track)}
        role="meter"
        aria-label="Share of today's AI budget used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(clamped * 100)}
      >
        <div className={cn("h-full rounded-full", fill)} style={{ width: `${Math.max(2, clamped * 100)}%` }} />
      </div>
      <p className="mt-1.5 text-xs text-zinc-500">
        {formatPercent(clamped)} of your {formatUsd(limit)} daily limit
      </p>
    </div>
  );
}
