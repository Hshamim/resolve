import { Avatar } from "@/components/ui/avatar";
import { formatNumber, formatPercent, formatUsd } from "@/lib/format";
import type { UsageResponse } from "@/lib/types";

export function UserTable({ rows }: { rows: UsageResponse["by_user"] }) {
  if (rows.length === 0) return <p className="px-5 pb-5 text-[13px] text-zinc-500">No usage yet.</p>;
  const total = rows.reduce((sum, r) => sum + r.cost_usd, 0);

  return (
    <div className="overflow-x-auto px-2 pb-3">
      <table className="w-full min-w-[440px] text-left text-[13px]">
        <thead className="text-[11px] font-medium tracking-wide text-zinc-400 uppercase">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">Person</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">Turns</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">Spend</th>
            <th scope="col" className="w-[34%] px-3 py-2 font-medium">Share of spend</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {rows.map((row) => {
            const share = total > 0 ? row.cost_usd / total : 0;
            return (
              <tr key={row.user.id}>
                <td className="px-3 py-2.5">
                  <span className="inline-flex items-center gap-2.5 font-medium text-zinc-900">
                    <Avatar name={row.user.name} size="sm" />
                    {row.user.name}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-right text-zinc-600 tabular-nums">{formatNumber(row.turns)}</td>
                <td className="px-3 py-2.5 text-right font-medium text-zinc-900 tabular-nums">{formatUsd(row.cost_usd)}</td>
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-accent-100">
                      <div className="h-full rounded-full bg-accent-500" style={{ width: `${share * 100}%` }} />
                    </div>
                    <span className="w-9 text-right text-xs text-zinc-500 tabular-nums">{formatPercent(share)}</span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
