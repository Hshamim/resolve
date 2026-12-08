"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Fragment, useState } from "react";
import { OutcomeBadge, ToolIcon, ToolName } from "@/components/domain/badges";
import { Avatar } from "@/components/ui/avatar";
import { Time } from "@/components/ui/time";
import { cn } from "@/lib/cn";
import type { AiAction } from "@/lib/types";

export function ActivityTable({ actions, showUser }: { actions: AiAction[]; showUser: boolean }) {
  const [open, setOpen] = useState<Set<number>>(() => new Set());

  const toggle = (id: number) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const columns = showUser ? 6 : 5;

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[820px] text-left text-[13px]">
        <thead className="border-b border-zinc-100 bg-zinc-50/70 text-[11px] font-medium tracking-wide text-zinc-500 uppercase">
          <tr>
            <th scope="col" className="w-10 py-2.5 pl-4">
              <span className="sr-only">Expand</span>
            </th>
            <th scope="col" className="px-3 py-2.5 font-medium whitespace-nowrap">Time</th>
            {showUser && <th scope="col" className="px-3 py-2.5 font-medium">User</th>}
            <th scope="col" className="px-3 py-2.5 font-medium">Action</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Outcome</th>
            <th scope="col" className="px-3 py-2.5 pr-4 font-medium">Ticket</th>
          </tr>
        </thead>
        <tbody>
          {actions.map((action) => {
            const expanded = open.has(action.id);
            const detailId = `action-${action.id}`;
            return (
              <Fragment key={action.id}>
                <tr
                  className={cn("border-b border-zinc-100 transition-colors hover:bg-zinc-50/70", expanded && "bg-zinc-50/70")}
                  onClick={(event) => {
                    if ((event.target as HTMLElement).closest("a,button")) return;
                    toggle(action.id);
                  }}
                >
                  <td className="py-3 pl-4">
                    <button
                      type="button"
                      onClick={() => toggle(action.id)}
                      aria-expanded={expanded}
                      aria-controls={detailId}
                      aria-label={`${expanded ? "Hide" : "Show"} details for ${action.label}`}
                      className="flex size-6 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                    >
                      <ChevronRight className={cn("size-4 transition-transform", expanded && "rotate-90")} />
                    </button>
                  </td>
                  <td className="px-3 py-3 text-xs whitespace-nowrap text-zinc-500 tabular-nums">
                    <Time iso={action.created_at} format="datetime" />
                  </td>
                  {showUser && (
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center gap-2 text-zinc-700">
                        <Avatar name={action.user.name} size="xs" />
                        {action.user.name}
                      </span>
                    </td>
                  )}
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500">
                        <ToolIcon tool={action.tool} className="size-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-zinc-900">{action.label}</p>
                        <p className="mt-0.5">
                          <ToolName tool={action.tool} />
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <OutcomeBadge outcome={action.outcome} />
                  </td>
                  <td className="max-w-56 px-3 py-3 pr-4">
                    {action.ticket ? (
                      <Link href={`/tickets/${action.ticket.id}`} className="group block truncate text-zinc-600 hover:text-accent-700">
                        <span className="text-zinc-400 tabular-nums group-hover:text-accent-500">#{action.ticket.id}</span>{" "}
                        {action.ticket.subject}
                      </Link>
                    ) : (
                      <span className="text-zinc-400">No ticket</span>
                    )}
                  </td>
                </tr>
                {expanded && (
                  <tr id={detailId} className="border-b border-zinc-100 bg-zinc-50/70">
                    <td />
                    <td colSpan={columns - 1} className="px-3 pt-1 pb-4 pr-4">
                      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
                        <div>
                          <p className="text-[11px] font-medium tracking-wide text-zinc-400 uppercase">Result</p>
                          <p className="mt-1 text-[13px] leading-relaxed text-zinc-700">{action.summary}</p>
                        </div>
                        <div>
                          <p className="text-[11px] font-medium tracking-wide text-zinc-400 uppercase">Input sent by the model</p>
                          <pre className="scroll-thin mt-1 max-h-60 overflow-auto rounded-lg bg-zinc-950 px-3.5 py-3 font-mono text-[12px] leading-relaxed text-zinc-100">
                            {JSON.stringify(action.input, null, 2)}
                          </pre>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
