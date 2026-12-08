import { cn } from "@/lib/cn";
import { formatDayLabel, formatNumber, formatUsd } from "@/lib/format";
import type { UsageResponse } from "@/lib/types";

type Day = UsageResponse["last_7_days"][number];

function niceMax(value: number): number {
  if (value <= 0) return 1;
  const exponent = 10 ** Math.floor(Math.log10(value));
  const fraction = value / exponent;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * exponent;
}

const PLOT_HEIGHT = 180;

/**
 * Single-series column chart in plain HTML/CSS: thin bars (24px max) with 4px rounded tops and a
 * square baseline, hairline grid, selective labels (highest day and today), a tooltip on hover
 * and keyboard focus, and a table twin.
 */
export function SpendChart({ days }: { days: Day[] }) {
  const max = niceMax(Math.max(...days.map((d) => d.cost_usd)));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const highest = days.reduce((best, d, i) => (d.cost_usd > days[best].cost_usd ? i : best), 0);
  const todayIndex = days.length - 1;

  return (
    <div className="px-5 pb-5">
      <div className="flex gap-3 pt-5">
        {/* y-axis */}
        <div className="relative w-11 shrink-0 text-right text-[11px] text-zinc-400 tabular-nums" style={{ height: PLOT_HEIGHT }} aria-hidden>
          {ticks.map((tick) => (
            <span key={tick} className="absolute right-0 translate-y-1/2" style={{ bottom: `${(tick / max) * PLOT_HEIGHT}px` }}>
              {formatUsd(tick)}
            </span>
          ))}
        </div>

        <div className="relative min-w-0 flex-1">
          {/* gridlines */}
          <div className="pointer-events-none absolute inset-x-0 top-0" style={{ height: PLOT_HEIGHT }} aria-hidden>
            {ticks.map((tick) => (
              <span
                key={tick}
                className={cn("absolute inset-x-0 h-px", tick === 0 ? "bg-zinc-300" : "bg-zinc-100")}
                style={{ bottom: `${(tick / max) * PLOT_HEIGHT}px` }}
              />
            ))}
          </div>

          <ol className="relative flex" aria-label="Copilot spend per day, last 7 days">
            {days.map((day, index) => {
              const { weekday, date } = formatDayLabel(day.date);
              const height = Math.max(day.cost_usd > 0 ? 3 : 0, (day.cost_usd / max) * PLOT_HEIGHT);
              const isToday = index === todayIndex;
              const labelled = isToday || index === highest;
              return (
                <li
                  key={day.date}
                  tabIndex={0}
                  aria-label={`${weekday} ${date}${isToday ? " (today)" : ""}: ${formatUsd(day.cost_usd)}, ${day.turns} turns`}
                  className="group relative flex flex-1 flex-col items-center rounded-md focus-visible:outline-offset-4"
                >
                  <div className="relative flex w-full items-end justify-center" style={{ height: PLOT_HEIGHT }}>
                    {labelled && (
                      <span
                        className={cn(
                          "absolute text-[11px] font-medium tabular-nums transition-opacity group-hover:opacity-0 group-focus-visible:opacity-0",
                          isToday ? "text-zinc-900" : "text-zinc-500",
                        )}
                        style={{ bottom: height + 6 }}
                        aria-hidden
                      >
                        {formatUsd(day.cost_usd)}
                      </span>
                    )}
                    <span
                      className={cn(
                        "w-full max-w-6 rounded-t-[4px] transition-colors",
                        isToday ? "bg-accent-600 group-hover:bg-accent-700" : "bg-accent-300 group-hover:bg-accent-400",
                      )}
                      style={{ height }}
                      aria-hidden
                    />
                    {/* tooltip: value first, then the label */}
                    <span
                      role="presentation"
                      className="pointer-events-none absolute z-10 hidden w-max -translate-x-1/2 rounded-lg bg-zinc-900 px-2.5 py-1.5 text-left shadow-lg group-hover:block group-focus-visible:block"
                      style={{ bottom: height + 8, left: "50%" }}
                    >
                      <span className="block text-[13px] font-semibold text-white tabular-nums">{formatUsd(day.cost_usd)}</span>
                      <span className="block text-[11px] text-zinc-400">
                        {weekday} {date} · {formatNumber(day.turns)} turns
                      </span>
                    </span>
                  </div>
                  <span className={cn("mt-2 text-[11px] leading-tight", isToday ? "font-semibold text-zinc-900" : "text-zinc-500")} aria-hidden>
                    {isToday ? "Today" : weekday}
                  </span>
                  <span className="text-[10.5px] text-zinc-400" aria-hidden>
                    {date}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      <details className="group/table mt-4 border-t border-zinc-100 pt-3">
        <summary className="cursor-pointer text-xs font-medium text-zinc-500 select-none hover:text-zinc-800">Show as table</summary>
        <table className="mt-2 w-full text-xs">
          <thead className="text-zinc-400">
            <tr>
              <th scope="col" className="py-1 text-left font-medium">Day (UTC)</th>
              <th scope="col" className="py-1 text-right font-medium">Spend</th>
              <th scope="col" className="py-1 text-right font-medium">Turns</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 text-zinc-700 tabular-nums">
            {days.map((day) => (
              <tr key={day.date}>
                <td className="py-1.5">{day.date}</td>
                <td className="py-1.5 text-right">{formatUsd(day.cost_usd, { precise: true })}</td>
                <td className="py-1.5 text-right">{formatNumber(day.turns)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
