"use client";

import { useEffect, useState } from "react";
import { CopilotMark } from "./copilot-mark";

// The API answers in one response after 5–40 s (no streaming), so the steps below are an
// honest "what it is probably doing" hint, ordered by what the question asks for.
const STEPS = {
  orders: "Copilot is checking orders…",
  shipping: "Copilot is tracking the shipment…",
  policies: "Copilot is reading store policies…",
  customer: "Copilot is reading the conversation…",
  refund: "Copilot is checking refund limits…",
  address: "Copilot is checking the shipping address…",
  drafting: "Copilot is drafting a reply…",
  wrapping: "Copilot is writing the answer…",
} as const;

function planFor(prompt: string): string[] {
  const text = prompt.toLowerCase();
  if (/polic|return|exchange|warrant/.test(text)) return [STEPS.policies, STEPS.orders, STEPS.wrapping];
  if (/refund/.test(text)) return [STEPS.orders, STEPS.refund, STEPS.wrapping];
  if (/address/.test(text)) return [STEPS.orders, STEPS.address, STEPS.wrapping];
  if (/draft|reply|respond|write/.test(text)) return [STEPS.customer, STEPS.orders, STEPS.policies, STEPS.drafting];
  if (/where|track|ship|deliver|arriv/.test(text)) return [STEPS.orders, STEPS.shipping, STEPS.wrapping];
  return [STEPS.customer, STEPS.orders, STEPS.wrapping];
}

export function CopilotThinking({ prompt, startedAt }: { prompt: string; startedAt: number }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 500);
    return () => window.clearInterval(id);
  }, [startedAt]);

  const plan = planFor(prompt);
  const step = plan[Math.min(plan.length - 1, Math.floor(elapsed / 6))];

  return (
    <div className="flex animate-fade-in gap-2.5" role="status" aria-live="polite">
      <CopilotMark busy />
      <div className="min-w-0 flex-1 rounded-xl border border-accent-100 bg-linear-to-br from-accent-50/70 to-white px-3 py-2.5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-shimmer text-[13px] font-medium">{step}</p>
          <span className="text-[11px] text-zinc-400 tabular-nums">{elapsed}s</span>
        </div>
        <div className="mt-2 flex items-center gap-1" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="size-1.5 animate-pulse-dot rounded-full bg-accent-400"
              style={{ animationDelay: `${i * 160}ms` }}
            />
          ))}
          <span className="ml-2 text-[11px] text-zinc-400">
            {elapsed < 20 ? "Usually 5–40 seconds" : "Still working, longer questions take more lookups"}
          </span>
        </div>
      </div>
    </div>
  );
}
