"use client";

import { ChevronLeft, Hourglass, Sparkles, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CopilotPanel } from "@/components/copilot/copilot-panel";
import { CustomerPanel } from "@/components/customer/customer-panel";
import { ChannelIcon, PriorityBadge } from "@/components/domain/badges";
import { Badge, Tag } from "@/components/ui/badge";
import { ButtonTabs } from "@/components/ui/tabs";
import { Time } from "@/components/ui/time";
import { useToast } from "@/components/ui/toast";
import { isApiError } from "@/lib/api/errors";
import { updateTicketStatus } from "@/lib/api/client";
import { cn } from "@/lib/cn";
import { firstName, humanize } from "@/lib/format";
import type { CopilotBudget, CopilotMessage, TicketDetailResponse, TicketMessage, TicketStatus } from "@/lib/types";
import { Composer, type ComposerState } from "./composer";
import { StatusMenu } from "./status-menu";
import { Thread } from "./thread";

type Props = { detail: TicketDetailResponse; initialBudget: CopilotBudget | null };
type SideTab = "copilot" | "customer";

// Copilot actions that change data shown elsewhere (orders, refunds, approval counts).
const CHANGES_DATA = /refund|address/;

export function TicketWorkspace({ detail, initialBudget }: Props) {
  const router = useRouter();
  const toast = useToast();
  const { ticket, customer, orders, refunds, copilot } = detail;

  const [sent, setSent] = useState<TicketMessage[]>([]);
  const [statusOverride, setStatusOverride] = useState<TicketStatus | null>(null);
  const [savingStatus, setSavingStatus] = useState(false);
  const [composer, setComposer] = useState<ComposerState>({ mode: "reply", body: "", fromCopilot: false });
  const [tab, setTab] = useState<SideTab>("copilot");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);

  // Messages we sent stay visible until a refresh brings them back from the server.
  const known = new Set(detail.messages.map((m) => m.id));
  const messages = [...detail.messages, ...sent.filter((m) => !known.has(m.id))];
  const status = statusOverride ?? ticket.status;

  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages.length]);

  function onSent(message: TicketMessage) {
    setSent((list) => [...list, message]);
    if (message.author_type === "agent") setStatusOverride("pending");
    router.refresh();
  }

  async function changeStatus(next: TicketStatus) {
    setSavingStatus(true);
    try {
      await updateTicketStatus(ticket.id, next);
      setStatusOverride(next);
      toast({ title: `Marked as ${humanize(next).toLowerCase()}` });
      router.refresh();
    } catch (error) {
      toast({ title: "Couldn't change the status", description: isApiError(error) ? error.message : undefined, tone: "error" });
    } finally {
      setSavingStatus(false);
    }
  }

  function insertDraft(body: string) {
    const replacing = composer.body.trim().length > 0 && composer.body !== body;
    setComposer({ mode: "reply", body, fromCopilot: true });
    toast({
      title: "Draft inserted into your reply",
      description: replacing ? "It replaced the text you hadn't sent. Review it before sending." : "Review and edit it, then send.",
      tone: "info",
    });
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(0, 0);
      el.scrollTop = 0;
      el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }

  function onAnswer(reply: CopilotMessage) {
    const changed = reply.actions.some(
      (a) => CHANGES_DATA.test(a.tool) && (a.outcome === "ok" || a.outcome === "needs_approval"),
    );
    if (reply.actions.some((a) => /refund/.test(a.tool) && a.outcome === "needs_approval")) {
      toast({ title: "Refund sent for approval", description: "A manager will see it in Approvals. Nothing is paid until then.", tone: "info" });
    }
    if (changed) router.refresh();
  }

  return (
    <div className="flex flex-col lg:h-full lg:flex-row">
      {/* conversation */}
      <section className="flex min-h-0 min-w-0 flex-col lg:flex-1" aria-label="Ticket conversation">
        <header className="shrink-0 border-b border-zinc-200/80 bg-white px-4 py-3.5 sm:px-6">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-zinc-500">
            <Link href="/tickets" className="inline-flex items-center gap-0.5 rounded hover:text-zinc-900">
              <ChevronLeft className="size-3.5" aria-hidden />
              Inbox
            </Link>
            <span className="text-zinc-300">/</span>
            <span className="tabular-nums">#{ticket.id}</span>
          </nav>
          <div className="mt-1.5 flex items-start justify-between gap-3">
            <h1 className="min-w-0 text-lg leading-snug font-semibold tracking-tight text-zinc-900">{ticket.subject}</h1>
            <StatusMenu status={status} saving={savingStatus} onChange={changeStatus} />
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-zinc-500">
            <PriorityBadge priority={ticket.priority} />
            <span className="inline-flex items-center gap-1.5">
              <ChannelIcon channel={ticket.channel} className="text-zinc-400" />
              {ticket.channel === "email" ? "Email" : "Chat"}
            </span>
            {ticket.order_number && <span className="font-mono text-[11px] text-zinc-600">{ticket.order_number}</span>}
            <span className="inline-flex items-center gap-1.5">
              <UserRound className="size-3.5 text-zinc-400" aria-hidden />
              {ticket.assigned_to ? ticket.assigned_to.name : "Unassigned"}
            </span>
            <span>
              Opened <Time iso={ticket.created_at} />
            </span>
            {ticket.has_pending_refund && (
              <Badge tone="amber" icon={<Hourglass className="size-3" aria-hidden />}>
                Refund waiting for approval
              </Badge>
            )}
            <span className="flex flex-wrap gap-1">
              {ticket.tags.map((tag) => (
                <Tag key={tag}>{tag}</Tag>
              ))}
            </span>
          </div>
        </header>

        <div ref={threadRef} className="scroll-thin bg-zinc-50/70 px-4 py-6 sm:px-6 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
          <Thread messages={messages} channel={ticket.channel} createdAt={ticket.created_at} customerName={customer.name} />
        </div>

        <div className="shrink-0 border-t border-zinc-200/80 bg-white px-4 py-3 sm:px-6">
          <div className="mx-auto max-w-3xl">
            <Composer
              ticketId={ticket.id}
              customerName={customer.name}
              customerEmail={customer.email}
              state={composer}
              onChange={setComposer}
              onSent={onSent}
              textareaRef={textareaRef}
            />
          </div>
        </div>
      </section>

      {/* Copilot / Customer */}
      <aside
        className="flex h-[88vh] min-h-0 w-full shrink-0 flex-col border-t border-zinc-200/80 bg-white lg:h-full lg:w-[420px] lg:border-t-0 lg:border-l xl:w-[460px]"
        aria-label="Copilot and customer details"
      >
        <div className="flex h-12 shrink-0 items-center border-b border-zinc-200/80 px-4">
          <ButtonTabs
            idBase="side"
            label="Side panel"
            active={tab}
            onChange={(value) => setTab(value as SideTab)}
            className="h-12"
            items={[
              { value: "copilot", label: "Copilot", icon: <Sparkles className="size-3.5 text-accent-500" aria-hidden /> },
              { value: "customer", label: "Customer", icon: <UserRound className="size-3.5" aria-hidden /> },
            ]}
          />
        </div>
        {/* Both panels stay mounted so the Copilot chat survives tab switches. */}
        <div
          id="side-panel-copilot"
          role="tabpanel"
          aria-labelledby="side-tab-copilot"
          className={cn("min-h-0 flex-1", tab !== "copilot" && "hidden")}
        >
          <CopilotPanel
            ticketId={ticket.id}
            customerFirstName={firstName(customer.name)}
            initialMessages={copilot.messages}
            initialBudget={initialBudget}
            onInsertDraft={insertDraft}
            onAnswer={onAnswer}
          />
        </div>
        <div
          id="side-panel-customer"
          role="tabpanel"
          aria-labelledby="side-tab-customer"
          className={cn("min-h-0 flex-1", tab !== "customer" && "hidden")}
        >
          <CustomerPanel customer={customer} orders={orders} refunds={refunds} ticketOrderNumber={ticket.order_number} />
        </div>
      </aside>
    </div>
  );
}
