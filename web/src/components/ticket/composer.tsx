"use client";

import { Lock, Reply, Send, Sparkles, StickyNote, X } from "lucide-react";
import { useState, type KeyboardEvent, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { isApiError } from "@/lib/api/errors";
import { addNote, sendReply } from "@/lib/api/client";
import { cn } from "@/lib/cn";
import type { TicketMessage } from "@/lib/types";

export type ComposerMode = "reply" | "note";
export type ComposerState = { mode: ComposerMode; body: string; fromCopilot: boolean };

type Props = {
  ticketId: number;
  customerName: string;
  customerEmail: string;
  state: ComposerState;
  onChange: (state: ComposerState) => void;
  onSent: (message: TicketMessage) => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
};

export function Composer({ ticketId, customerName, customerEmail, state, onChange, onSent, textareaRef }: Props) {
  const toast = useToast();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isNote = state.mode === "note";
  const canSend = state.body.trim().length > 0 && !sending;

  async function submit() {
    if (!canSend) return;
    setSending(true);
    setError(null);
    try {
      const message = isNote
        ? await addNote(ticketId, state.body.trim())
        : await sendReply(ticketId, state.body.trim(), state.fromCopilot);
      onSent(message);
      onChange({ mode: state.mode, body: "", fromCopilot: false });
      toast(
        isNote
          ? { title: "Internal note added", description: "Only your team can see it." }
          : { title: `Reply sent to ${customerName}`, description: "The ticket is now pending until they answer." },
      );
    } catch (err) {
      if (isApiError(err) && err.status === 422) setError(err.fieldError("body") ?? err.message);
      else toast({ title: isNote ? "Couldn't add the note" : "Couldn't send the reply", description: isApiError(err) ? err.message : undefined, tone: "error" });
    } finally {
      setSending(false);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void submit();
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      className={cn(
        "rounded-xl border bg-white shadow-sm transition",
        isNote
          ? "border-amber-300 focus-within:ring-4 focus-within:ring-amber-500/15"
          : "border-zinc-200 focus-within:border-accent-400 focus-within:ring-4 focus-within:ring-accent-500/10",
      )}
    >
      <div className={cn("flex flex-wrap items-center gap-2 rounded-t-xl border-b px-2 py-1.5", isNote ? "border-amber-200 bg-amber-50" : "border-zinc-100")}>
        <div role="radiogroup" aria-label="Message type" className="flex rounded-lg bg-zinc-100/80 p-0.5">
          <ModeButton active={!isNote} onClick={() => onChange({ ...state, mode: "reply" })} icon={<Reply className="size-3.5" />}>
            Reply
          </ModeButton>
          <ModeButton active={isNote} onClick={() => onChange({ ...state, mode: "note" })} icon={<StickyNote className="size-3.5" />} note>
            Internal note
          </ModeButton>
        </div>
        <p className="min-w-0 truncate text-xs text-zinc-500">
          {isNote ? (
            <span className="inline-flex items-center gap-1 text-amber-800">
              <Lock className="size-3" aria-hidden />
              Only your team sees notes
            </span>
          ) : (
            <>
              To <span className="font-medium text-zinc-700">{customerName}</span>{" "}
              <span className="text-zinc-400">&lt;{customerEmail}&gt;</span>
            </>
          )}
        </p>
      </div>

      {state.fromCopilot && !isNote && (
        <div className="flex items-center gap-2 border-b border-accent-100 bg-accent-50/60 px-3 py-1.5 text-xs text-accent-800">
          <Sparkles className="size-3.5" aria-hidden />
          Drafted by Copilot. Read it and edit before sending.
          <button
            type="button"
            onClick={() => onChange({ ...state, fromCopilot: false })}
            className="ml-auto rounded p-0.5 text-accent-600 hover:bg-accent-100"
            aria-label="Remove the Copilot label"
          >
            <X className="size-3" />
          </button>
        </div>
      )}

      <label htmlFor="composer-body" className="sr-only">
        {isNote ? "Internal note" : `Reply to ${customerName}`}
      </label>
      <textarea
        ref={textareaRef}
        id="composer-body"
        value={state.body}
        onChange={(e) => onChange({ ...state, body: e.target.value, fromCopilot: e.target.value ? state.fromCopilot : false })}
        onKeyDown={onKeyDown}
        rows={4}
        placeholder={isNote ? "Add a note for your team…" : `Write a reply to ${customerName.split(" ")[0]}…`}
        aria-invalid={!!error || undefined}
        aria-describedby={error ? "composer-error" : undefined}
        className={cn(
          "field-sizing-content block max-h-72 min-h-24 w-full resize-none px-3.5 py-3 text-[13.5px] leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:outline-hidden focus-visible:outline-hidden",
          isNote ? "bg-amber-50/40" : "bg-transparent",
        )}
      />
      {error && (
        <p id="composer-error" className="px-3.5 pb-1 text-xs text-rose-600">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between gap-3 px-3 pt-1 pb-2.5">
        <p className="hidden items-center gap-1 text-[11px] text-zinc-400 sm:flex">
          <Kbd>Ctrl</Kbd>
          <Kbd>Enter</Kbd>
          <span className="ml-0.5">to {isNote ? "add" : "send"}</span>
        </p>
        <Button
          type="submit"
          size="sm"
          variant={isNote ? "note" : "primary"}
          disabled={!canSend}
          loading={sending}
          icon={isNote ? <StickyNote className="size-3.5" /> : <Send className="size-3.5" />}
          className="ml-auto"
        >
          {isNote ? "Add note" : "Send reply"}
        </Button>
      </div>
    </form>
  );
}

function ModeButton({
  active,
  onClick,
  icon,
  note = false,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  note?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition",
        active ? (note ? "bg-white text-amber-800 shadow-xs" : "bg-white text-zinc-900 shadow-xs") : "text-zinc-500 hover:text-zinc-800",
      )}
    >
      {icon}
      {children}
    </button>
  );
}
