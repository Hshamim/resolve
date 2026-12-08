import { ToolIcon } from "@/components/domain/badges";
import { formatNumber } from "@/lib/format";
import type { UsageResponse } from "@/lib/types";

/** Ranked horizontal bars, one colour, count at the bar tip. */
export function TopTools({ tools }: { tools: UsageResponse["top_tools"] }) {
  if (tools.length === 0) return <p className="px-5 pb-5 text-[13px] text-zinc-500">No tool calls yet.</p>;
  const max = Math.max(...tools.map((t) => t.count));

  return (
    <ol className="space-y-3.5 px-5 pb-5" aria-label="Most used Copilot tools">
      {tools.map((tool) => (
        <li key={tool.tool}>
          <div className="flex items-center gap-2 text-xs">
            <ToolIcon tool={tool.tool} className="size-3.5 text-zinc-400" />
            <code className="font-mono text-[12px] text-zinc-700">{tool.tool}</code>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-2 flex-1">
              <div className="h-full rounded-r-[4px] bg-accent-500" style={{ width: `${Math.max(2, (tool.count / max) * 100)}%` }} />
            </div>
            <span className="w-8 text-right text-xs font-medium text-zinc-700 tabular-nums">{formatNumber(tool.count)}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}
