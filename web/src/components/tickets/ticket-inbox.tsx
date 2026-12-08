"use client";

import { CheckCheck, Clock3, Hourglass, Inbox, SearchX, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { ChannelIcon, PriorityBadge, PriorityIcon, priorityLabel } from "@/components/domain/badges";
import { PageHeader } from "@/components/shell/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Badge, Tag } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Spinner } from "@/components/ui/spinner";
import { LinkTabs } from "@/components/ui/tabs";
import { Time } from "@/components/ui/time";
import { cn } from "@/lib/cn";
import type { TicketCounts, TicketListItem, TicketStatus } from "@/lib/types";

type Props = { status: TicketStatus; q: string; tickets: TicketListItem[]; counts: TicketCounts };

const TAB_LABELS: Record<TicketStatus, string> = { open: "Open", pending: "Pending", solved: "Solved" };

function inboxHref(status: TicketStatus, q: string) {
  const params = new URLSearchParams();
  if (status !== "open") params.set("status", status);
  if (q) params.set("q", q);
  const text = params.toString();
  return text ? `/tickets?${text}` : "/tickets";
}

export function TicketInbox({ status, q, tickets, counts }: Props) {
  const router = useRouter();
  const [navigating, startTransition] = useTransition();

  const go = (href: string) => startTransition(() => router.push(href));

  const waitingOnRefund = tickets.filter((t) => t.has_pending_refund).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader
        title="Inbox"
        description="Customer conversations for Kestrel Outdoor Co., newest activity first."
        actions={navigating ? <Spinner className="text-zinc-400" label="Loading" /> : null}
      />

      <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-b border-zinc-200">
        <LinkTabs
          label="Ticket status"
          className="border-b-0"
          active={status}
          items={(["open", "pending", "solved"] as const).map((value) => ({
            value,
            label: TAB_LABELS[value],
            count: counts[value],
          }))}
          hrefFor={(value) => inboxHref(value as TicketStatus, q)}
          onNavigate={(value, event) => {
            event.preventDefault();
            go(inboxHref(value as TicketStatus, q));
          }}
        />
        {q && (
          <div className="mb-2 flex items-center gap-2 text-[13px] text-zinc-500">
            Results for
            <span className="inline-flex items-center gap-1 rounded-md bg-accent-50 py-0.5 pr-1 pl-2 font-medium text-accent-700 ring-1 ring-accent-200/70 ring-inset">
              “{q}”
              <button
                type="button"
                onClick={() => go(inboxHref(status, ""))}
                className="rounded p-0.5 hover:bg-accent-100"
                aria-label="Clear search"
              >
                <X className="size-3" />
              </button>
            </span>
          </div>
        )}
      </div>

      <Card className={cn("mt-5 overflow-hidden transition-opacity", navigating && "opacity-60")} aria-busy={navigating}>
        {tickets.length === 0 ? (
          <InboxEmpty status={status} q={q} onClear={() => go(inboxHref(status, ""))} />
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-zinc-100 bg-zinc-50/60 px-4 py-2 text-xs text-zinc-500">
              <span>
                {tickets.length} {TAB_LABELS[status].toLowerCase()} {tickets.length === 1 ? "ticket" : "tickets"}
              </span>
              {waitingOnRefund > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Hourglass className="size-3.5 text-amber-500" aria-hidden />
                  {waitingOnRefund} waiting on refund approval
                </span>
              )}
            </div>
            <ul className="divide-y divide-zinc-100">
              {tickets.map((ticket) => (
                <TicketRow key={ticket.id} ticket={ticket} />
              ))}
            </ul>
          </>
        )}
      </Card>
    </div>
  );
}

function TicketRow({ ticket }: { ticket: TicketListItem }) {
  const urgent = ticket.priority === "urgent" || ticket.priority === "high";
  return (
    <li>
      <Link
        href={`/tickets/${ticket.id}`}
        className="group grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3.5 px-4 py-3.5 transition-colors hover:bg-zinc-50/80 focus-visible:bg-zinc-50"
      >
        <Avatar name={ticket.customer.name} size="lg" className="mt-0.5 size-9 text-[13px]" />

        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-2 text-[13px]">
            <span className="truncate font-semibold text-zinc-900">{ticket.customer.name}</span>
            <ChannelIcon channel={ticket.channel} className="shrink-0 text-zinc-400" />
            <span className="shrink-0 text-xs text-zinc-400 tabular-nums">#{ticket.id}</span>
            {ticket.has_pending_refund && (
              <Badge tone="amber" title="A refund on this ticket is waiting for a manager" icon={<Hourglass className="size-3" aria-hidden />}>
                <span className="max-sm:sr-only">Refund pending</span>
              </Badge>
            )}
          </div>
          <p className="mt-0.5 truncate text-[13px]">
            <span className="font-medium text-zinc-800 group-hover:text-zinc-950">{ticket.subject}</span>
            <span className="text-zinc-400"> · </span>
            <span className="text-zinc-500">{ticket.last_message_preview}</span>
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {ticket.order_number && (
              <span className="inline-flex h-5 items-center rounded-md border border-zinc-200 px-1.5 font-mono text-[11px] text-zinc-600">
                {ticket.order_number}
              </span>
            )}
            {ticket.tags.map((tag) => (
              <Tag key={tag}>{tag}</Tag>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-end justify-between gap-2">
          <Time iso={ticket.last_message_at} format="short" className="text-xs text-zinc-400 tabular-nums" />
          {urgent ? (
            <PriorityBadge priority={ticket.priority} />
          ) : (
            <span title={`${priorityLabel(ticket.priority)} priority`}>
              <PriorityIcon priority={ticket.priority} className="size-3.5" />
              <span className="sr-only">{priorityLabel(ticket.priority)} priority</span>
            </span>
          )}
        </div>
      </Link>
    </li>
  );
}

function InboxEmpty({ status, q, onClear }: { status: TicketStatus; q: string; onClear: () => void }) {
  if (q) {
    return (
      <EmptyState
        icon={<SearchX className="size-5" />}
        title={`No ${status} tickets match “${q}”`}
        description="Search looks at subjects, customer names and emails, and order numbers. Try another tab or clear the search."
        action={
          <Button size="sm" onClick={onClear}>
            Clear search
          </Button>
        }
      />
    );
  }
  if (status === "open") {
    return (
      <EmptyState
        tone="green"
        icon={<CheckCheck className="size-5" />}
        title="Inbox zero"
        description="No open tickets right now. New customer messages will show up here."
      />
    );
  }
  if (status === "pending") {
    return (
      <EmptyState
        icon={<Clock3 className="size-5" />}
        title="Nothing waiting on customers"
        description="Tickets move here after you reply, until the customer writes back."
      />
    );
  }
  return (
    <EmptyState
      icon={<Inbox className="size-5" />}
      title="No solved tickets yet"
      description={
        <>
          Mark a ticket as solved from its status menu. <Link className="text-accent-600 hover:underline" href="/tickets">Back to open tickets</Link>
        </>
      }
    />
  );
}
