"use client";

import {
  ArrowUp,
  BookOpen,
  CloudOff,
  MapPin,
  Package,
  PenLine,
  PlugZap,
  ReceiptText,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  TimerOff,
  Truck,
  Wallet,
  WifiOff,
} from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { Time } from "@/components/ui/time";
import { ApiError, isApiError } from "@/lib/api/errors";
import { askCopilot, resetCopilot } from "@/lib/api/client";
import { cn } from "@/lib/cn";
import { formatUsd } from "@/lib/format";
import type { CopilotBudget, CopilotMessage } from "@/lib/types";
import { ActionList } from "./action-card";
import { CopilotMark } from "./copilot-mark";
import { DraftBlock } from "./draft-block";
import { MarkdownLite } from "./markdown-lite";
import { CopilotThinking } from "./thinking";

const QUICK_PROMPTS = ["Summarize this ticket", "Where is the order?", "Draft a reply", "What does our return policy say?"];
const MAX_LENGTH = 2000;

type Props = {
  ticketId: number;
  customerFirstName: string;
  initialMessages: CopilotMessage[];
  initialBudget: CopilotBudget | null;
  onInsertDraft: (body: string) => void;
  /** Called after each answer, e.g. to refresh data an action may have changed. */
  onAnswer?: (reply: CopilotMessage) => void;
};

type Pending = { prompt: string; startedAt: number };
type Failure = { prompt: string; error: ApiError };

export function CopilotPanel({ ticketId, customerFirstName, initialMessages, initialBudget, onInsertDraft, onAnswer }: Props) {
  const toast = useToast();
  const [messages, setMessages] = useState(initialMessages);
  const [budget, setBudget] = useState(initialBudget);
  const [pending, setPending] = useState<Pending | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [input, setInput] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const firstScroll = useRef(true);

  const budgetKnown = budget !== null && Number.isFinite(budget.spent_today_usd);
  const budgetUsedUp = budgetKnown && budget.spent_today_usd >= budget.limit_usd;

  // Keep the newest message in view.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: firstScroll.current ? "instant" : "smooth" });
    firstScroll.current = false;
  }, [messages.length, pending, failure]);

  useEffect(() => {
    if (!confirmReset) return;
    const id = window.setTimeout(() => setConfirmReset(false), 4000);
    return () => window.clearTimeout(id);
  }, [confirmReset]);

  async function send(raw: string) {
    const prompt = raw.trim();
    if (!prompt || pending) return;
    setFailure(null);
    setInput("");
    setPending({ prompt, startedAt: Date.now() });
    try {
      const turn = await askCopilot(ticketId, prompt.slice(0, MAX_LENGTH));
      setMessages((list) => [...list, turn.user_message, turn.reply]);
      setBudget(turn.budget);
      onAnswer?.(turn.reply);
    } catch (error) {
      const apiError = isApiError(error) ? error : new ApiError(0, "Something went wrong.");
      setFailure({ prompt, error: apiError });
      if (apiError.code === "copilot_budget_exceeded" && budget) {
        setBudget({ ...budget, spent_today_usd: Math.max(budget.spent_today_usd || 0, budget.limit_usd) });
      }
    } finally {
      setPending(null);
    }
  }

  async function reset() {
    if (!confirmReset && messages.length > 0) {
      setConfirmReset(true);
      return;
    }
    setConfirmReset(false);
    setResetting(true);
    try {
      await resetCopilot(ticketId);
      setMessages([]);
      setFailure(null);
      toast({ title: "Started a new Copilot chat", tone: "info" });
      inputRef.current?.focus();
    } catch (error) {
      toast({ title: "Couldn't start a new chat", description: isApiError(error) ? error.message : undefined, tone: "error" });
    } finally {
      setResetting(false);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send(input);
    }
  }

  const empty = messages.length === 0 && !pending && !failure;

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* toolbar */}
      <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-4 py-2">
        <BudgetMeter budget={budget} />
        <Button
          size="xs"
          variant={confirmReset ? "danger" : "ghost"}
          onClick={reset}
          loading={resetting}
          disabled={!!pending || (messages.length === 0 && !failure)}
          icon={<RotateCcw className="size-3.5" />}
          title="Clear this chat and start over"
        >
          {confirmReset ? "Clear chat?" : "New chat"}
        </Button>
      </div>

      {/* conversation */}
      <div ref={scrollRef} className="scroll-thin min-h-0 flex-1 overflow-y-auto px-4 py-4" aria-live="off">
        {empty ? (
          <CopilotIntro customerFirstName={customerFirstName} />
        ) : (
          <ol className="space-y-5" aria-label="Copilot conversation">
            {messages.map((message) => (
              <li key={message.id}>
                {message.role === "user" ? (
                  <UserBubble text={message.text} />
                ) : (
                  <AssistantMessage message={message} onInsertDraft={onInsertDraft} />
                )}
              </li>
            ))}
            {pending && (
              <li className="space-y-4">
                <UserBubble text={pending.prompt} />
                <CopilotThinking prompt={pending.prompt} startedAt={pending.startedAt} />
              </li>
            )}
            {failure && (
              <li className="space-y-3">
                <UserBubble text={failure.prompt} muted />
                <CopilotError failure={failure} budget={budget} onRetry={() => send(failure.prompt)} />
              </li>
            )}
          </ol>
        )}
      </div>

      {/* composer */}
      <div className="shrink-0 border-t border-zinc-200/80 bg-white px-4 pt-3 pb-3">
        <div className="mb-2.5 flex flex-wrap gap-1.5" aria-label="Suggested questions">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => send(prompt)}
              disabled={!!pending || budgetUsedUp}
              className="inline-flex h-7 items-center rounded-full border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-600 transition hover:border-accent-300 hover:bg-accent-50 hover:text-accent-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void send(input);
          }}
          className="relative rounded-xl border border-zinc-200 bg-white shadow-xs transition focus-within:border-accent-400 focus-within:ring-4 focus-within:ring-accent-500/10"
        >
          <label htmlFor="copilot-input" className="sr-only">
            Ask Copilot
          </label>
          <textarea
            ref={inputRef}
            id="copilot-input"
            value={input}
            onChange={(e) => setInput(e.target.value.slice(0, MAX_LENGTH))}
            onKeyDown={onKeyDown}
            maxLength={MAX_LENGTH}
            rows={1}
            disabled={budgetUsedUp}
            placeholder={budgetUsedUp ? "Today's AI budget is used up" : `Ask about ${customerFirstName}'s orders, policies, a refund…`}
            className="field-sizing-content block max-h-36 min-h-11 w-full resize-none bg-transparent py-3 pr-12 pl-3.5 text-[13px] leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:outline-hidden focus-visible:outline-hidden disabled:cursor-not-allowed"
          />
          <button
            type="submit"
            disabled={!input.trim() || !!pending || budgetUsedUp}
            aria-label="Send to Copilot"
            className="absolute right-2 bottom-2 flex size-7 items-center justify-center rounded-lg bg-accent-600 text-white shadow-xs transition hover:bg-accent-700 disabled:bg-zinc-200 disabled:text-zinc-400"
          >
            <ArrowUp className="size-4" />
          </button>
        </form>
        <div className="mt-2 flex items-center justify-between gap-3 text-[11px] text-zinc-400">
          <p className="flex items-center gap-1">
            <ShieldAlert className="size-3" aria-hidden />
            AI can make mistakes. Refunds over $50 need a manager.
          </p>
          {input.length > MAX_LENGTH - 400 && (
            <span className={cn("tabular-nums", input.length >= MAX_LENGTH && "text-rose-600")}>
              {input.length}/{MAX_LENGTH}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function BudgetMeter({ budget }: { budget: CopilotBudget | null }) {
  if (!budget) return <span className="text-[11px] text-zinc-400">Claude · tools logged</span>;
  if (!Number.isFinite(budget.spent_today_usd)) {
    return (
      <span className="text-[11px] text-zinc-500">
        Daily AI budget <span className="font-medium text-zinc-700">{formatUsd(budget.limit_usd)}</span> per person
      </span>
    );
  }
  const ratio = budget.limit_usd > 0 ? Math.min(1, budget.spent_today_usd / budget.limit_usd) : 1;
  const tone = ratio >= 1 ? "bg-rose-500" : ratio >= 0.8 ? "bg-amber-500" : "bg-accent-500";
  return (
    <div className="flex items-center gap-2" title="Your Copilot spend today (resets at midnight UTC)">
      <span className="text-[11px] text-zinc-500">
        Today <span className="font-medium text-zinc-800 tabular-nums">{formatUsd(budget.spent_today_usd)}</span>
        <span className="text-zinc-400"> / {formatUsd(budget.limit_usd)}</span>
      </span>
      <span
        className="h-1.5 w-16 overflow-hidden rounded-full bg-accent-100"
        role="meter"
        aria-label="Daily AI budget used"
        aria-valuemin={0}
        aria-valuemax={budget.limit_usd}
        aria-valuenow={Math.min(budget.spent_today_usd, budget.limit_usd)}
      >
        <span className={cn("block h-full rounded-full transition-[width] duration-500", tone)} style={{ width: `${Math.max(4, ratio * 100)}%` }} />
      </span>
    </div>
  );
}

function UserBubble({ text, muted = false }: { text: string; muted?: boolean }) {
  return (
    <div className="flex justify-end">
      <p
        className={cn(
          "max-w-[85%] rounded-2xl rounded-br-md bg-zinc-100 px-3.5 py-2 text-[13px] leading-relaxed whitespace-pre-wrap text-zinc-800",
          muted && "opacity-60",
        )}
      >
        {text}
      </p>
    </div>
  );
}

function AssistantMessage({ message, onInsertDraft }: { message: CopilotMessage; onInsertDraft: (body: string) => void }) {
  return (
    <article className="flex animate-fade-in gap-2.5" aria-label="Copilot answer">
      <CopilotMark className="mt-0.5" />
      <div className="min-w-0 flex-1 space-y-3">
        <p className="flex items-center gap-1.5 text-xs">
          <span className="font-semibold text-zinc-900">Copilot</span>
          <Time iso={message.created_at} className="text-zinc-400" />
        </p>
        <ActionList actions={message.actions} />
        {message.text && <MarkdownLite text={message.text} />}
        {message.draft && <DraftBlock body={message.draft.body} onInsert={onInsertDraft} />}
      </div>
    </article>
  );
}

function CopilotIntro({ customerFirstName }: { customerFirstName: string }) {
  const abilities: { icon: ReactNode; label: string }[] = [
    { icon: <Package className="size-3.5" />, label: "Look up orders" },
    { icon: <Truck className="size-3.5" />, label: "Track shipments" },
    { icon: <BookOpen className="size-3.5" />, label: "Read store policies" },
    { icon: <PenLine className="size-3.5" />, label: "Draft replies" },
    { icon: <MapPin className="size-3.5" />, label: "Fix an address before it ships" },
    { icon: <ReceiptText className="size-3.5" />, label: "Request refunds" },
  ];
  return (
    <div className="flex flex-col items-center px-2 pt-6 pb-2 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/25">
        <Sparkles className="size-5.5" aria-hidden />
      </span>
      <h3 className="mt-4 text-sm font-semibold text-zinc-900">Ask Copilot about this ticket</h3>
      <p className="mt-1.5 max-w-xs text-[13px] leading-relaxed text-zinc-500">
        It sees {customerFirstName}&apos;s orders and your store policies. Drafts go into your reply box, never straight to the
        customer.
      </p>
      <ul className="mt-5 grid w-full grid-cols-2 gap-2 text-left">
        {abilities.map((ability) => (
          <li key={ability.label} className="flex items-center gap-2 rounded-lg border border-zinc-200/80 bg-zinc-50/60 px-2.5 py-2 text-xs text-zinc-600">
            <span className="text-accent-600">{ability.icon}</span>
            {ability.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

function CopilotError({ failure, budget, onRetry }: { failure: Failure; budget: CopilotBudget | null; onRetry: () => void }) {
  const { error } = failure;
  let icon = <CloudOff className="size-4" />;
  let title = "Copilot couldn't answer";
  let text = error.message;
  let retry = true;
  let tone: "red" | "amber" | "zinc" = "red";

  switch (error.code) {
    case "copilot_not_configured":
      icon = <PlugZap className="size-4" />;
      title = "Copilot isn't set up on this server";
      text = "The API has no Anthropic credentials yet. Everything else in Resolve still works: reply to the customer yourself for now.";
      retry = false;
      tone = "zinc";
      break;
    case "copilot_budget_exceeded":
      icon = <Wallet className="size-4" />;
      title = "You've used today's AI budget";
      text = `${budget ? `${formatUsd(budget.limit_usd)} a day per person. ` : ""}Copilot is paused for you until the budget resets at midnight UTC. You can still reply to the customer yourself.`;
      retry = false;
      tone = "amber";
      break;
    case "copilot_upstream_error":
      icon = <CloudOff className="size-4" />;
      title = "The AI provider didn't answer";
      text = "Nothing was changed. It's safe to try again.";
      break;
    case "upstream_timeout":
      icon = <TimerOff className="size-4" />;
      title = "Copilot took too long";
      text = "No answer after 60 seconds. Check AI activity before retrying anything that changes an order.";
      break;
    case "upstream_unreachable":
    case "network_error":
      icon = <WifiOff className="size-4" />;
      title = "Couldn't reach Resolve";
      text = "Check your connection and try again.";
      break;
    default:
      if (error.status === 422) retry = false;
  }

  const styles = {
    red: "border-rose-200 bg-rose-50/70 text-rose-900 [&_.icon]:bg-rose-100 [&_.icon]:text-rose-600",
    amber: "border-amber-200 bg-amber-50/70 text-amber-900 [&_.icon]:bg-amber-100 [&_.icon]:text-amber-700",
    zinc: "border-zinc-200 bg-zinc-50 text-zinc-900 [&_.icon]:bg-zinc-200/70 [&_.icon]:text-zinc-600",
  }[tone];

  return (
    <div role="alert" className={cn("flex animate-fade-in gap-3 rounded-xl border px-3.5 py-3", styles)}>
      <span className="icon flex size-8 shrink-0 items-center justify-center rounded-lg">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed opacity-80">{text}</p>
        {retry && (
          <Button size="xs" className="mt-2.5" onClick={onRetry} icon={<RotateCcw className="size-3" />}>
            Try again
          </Button>
        )}
      </div>
    </div>
  );
}
