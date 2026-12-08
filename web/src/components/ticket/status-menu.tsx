"use client";

import { Check, ChevronDown } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { ticketStatusDot } from "@/components/domain/badges";
import { Spinner } from "@/components/ui/spinner";
import { useDismiss } from "@/components/ui/use-dismiss";
import { cn } from "@/lib/cn";
import type { TicketStatus } from "@/lib/types";

const OPTIONS: { value: TicketStatus; label: string; hint: string }[] = [
  { value: "open", label: "Open", hint: "Needs a reply from the team" },
  { value: "pending", label: "Pending", hint: "Waiting on the customer" },
  { value: "solved", label: "Solved", hint: "Nothing left to do" },
];

export function StatusMenu({
  status,
  saving,
  onChange,
}: {
  status: TicketStatus;
  saving: boolean;
  onChange: (status: TicketStatus) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, containerRef, triggerRef);
  const current = OPTIONS.find((o) => o.value === status)!;

  function onMenuKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("[role=menuitemradio]"));
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    const next = items[(index + (event.key === "ArrowDown" ? 1 : items.length - 1)) % items.length];
    next?.focus();
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Status: ${current.label}. Change status`}
        disabled={saving}
        className="inline-flex h-8 items-center gap-2 rounded-lg border border-zinc-200 bg-white pr-2 pl-2.5 text-[13px] font-medium text-zinc-800 shadow-xs transition hover:border-zinc-300 hover:bg-zinc-50 disabled:opacity-70"
      >
        {saving ? <Spinner className="size-3" /> : <span className={cn("size-2 rounded-full", ticketStatusDot[status])} aria-hidden />}
        {current.label}
        <ChevronDown className="size-3.5 text-zinc-400" aria-hidden />
      </button>
      {open && (
        <div
          role="menu"
          aria-label="Ticket status"
          onKeyDown={onMenuKeyDown}
          className="absolute top-10 right-0 z-30 w-60 animate-slide-up rounded-xl border border-zinc-200 bg-white p-1.5 shadow-xl shadow-zinc-900/10"
        >
          {OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              role="menuitemradio"
              aria-checked={option.value === status}
              autoFocus={option.value === status}
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
                if (option.value !== status) onChange(option.value);
              }}
              className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-zinc-100 focus-visible:bg-zinc-100"
            >
              <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", ticketStatusDot[option.value])} aria-hidden />
              <span className="flex-1">
                <span className="block text-[13px] font-medium text-zinc-900">{option.label}</span>
                <span className="block text-xs text-zinc-500">{option.hint}</span>
              </span>
              {option.value === status && <Check className="mt-0.5 size-4 text-accent-600" aria-hidden />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
