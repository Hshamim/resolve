import { Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";

/** Avatar for Copilot messages. `busy` adds a slow orbiting ring. */
export function CopilotMark({ busy = false, className }: { busy?: boolean; className?: string }) {
  return (
    <span className={cn("relative inline-flex size-6 shrink-0", className)} aria-hidden>
      {busy && (
        <span className="absolute -inset-1 animate-orbit rounded-[10px] bg-[conic-gradient(from_0deg,transparent_0deg,var(--color-accent-400)_90deg,transparent_180deg)] opacity-70" />
      )}
      <span className="relative flex size-6 items-center justify-center rounded-lg bg-linear-to-br from-indigo-500 to-violet-600 text-white shadow-xs shadow-indigo-500/30">
        <Sparkles className="size-3.5" />
      </span>
    </span>
  );
}
