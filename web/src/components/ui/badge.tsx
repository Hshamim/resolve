import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type BadgeTone = "neutral" | "accent" | "green" | "amber" | "red" | "orange" | "blue" | "violet" | "sky" | "outline";

const tones: Record<BadgeTone, { badge: string; dot: string }> = {
  neutral: { badge: "bg-zinc-100 text-zinc-700 ring-zinc-200/80", dot: "bg-zinc-400" },
  accent: { badge: "bg-accent-50 text-accent-700 ring-accent-200/70", dot: "bg-accent-500" },
  green: { badge: "bg-emerald-50 text-emerald-700 ring-emerald-200/80", dot: "bg-emerald-500" },
  amber: { badge: "bg-amber-50 text-amber-800 ring-amber-200/90", dot: "bg-amber-500" },
  red: { badge: "bg-rose-50 text-rose-700 ring-rose-200/80", dot: "bg-rose-500" },
  orange: { badge: "bg-orange-50 text-orange-700 ring-orange-200/80", dot: "bg-orange-500" },
  blue: { badge: "bg-blue-50 text-blue-700 ring-blue-200/80", dot: "bg-blue-500" },
  violet: { badge: "bg-violet-50 text-violet-700 ring-violet-200/80", dot: "bg-violet-500" },
  sky: { badge: "bg-sky-50 text-sky-700 ring-sky-200/80", dot: "bg-sky-500" },
  outline: { badge: "bg-white text-zinc-600 ring-zinc-200", dot: "bg-zinc-400" },
};

type BadgeProps = {
  tone?: BadgeTone;
  dot?: boolean;
  icon?: ReactNode;
  size?: "sm" | "md";
  className?: string;
  title?: string;
  children: ReactNode;
};

export function Badge({ tone = "neutral", dot = false, icon, size = "sm", className, title, children }: BadgeProps) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md font-medium ring-1 ring-inset",
        size === "sm" ? "h-5 px-1.5 text-[11px]" : "h-6 px-2 text-xs",
        tones[tone].badge,
        className,
      )}
    >
      {dot && <span className={cn("size-1.5 rounded-full", tones[tone].dot)} aria-hidden />}
      {icon}
      {children}
    </span>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex h-5 items-center rounded-md bg-zinc-100 px-1.5 text-[11px] font-medium text-zinc-600">
      {children}
    </span>
  );
}
