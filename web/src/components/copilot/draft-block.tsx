"use client";

import { Check, Copy, CornerDownLeft, PenLine } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

export function DraftBlock({ body, onInsert }: { body: string; onInsert: (body: string) => void }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(id);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(body);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-accent-200/80 bg-white shadow-xs">
      <div className="flex items-center justify-between gap-2 border-b border-accent-100 bg-accent-50/60 px-3 py-2">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-accent-800">
          <PenLine className="size-3.5" aria-hidden />
          Draft reply
        </p>
        <span className="text-[11px] text-accent-700/70">Not sent. You review it first.</span>
      </div>
      <div className="scroll-thin max-h-64 overflow-y-auto px-3.5 py-3 text-[13px] leading-relaxed whitespace-pre-wrap text-zinc-700">
        {body}
      </div>
      <div className="flex items-center gap-2 border-t border-zinc-100 bg-zinc-50/50 px-3 py-2">
        <Button size="sm" variant="primary" onClick={() => onInsert(body)} icon={<CornerDownLeft className="size-3.5" />}>
          Insert into reply
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={copy}
          icon={copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
        >
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
    </div>
  );
}
