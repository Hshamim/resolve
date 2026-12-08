import { cn } from "@/lib/cn";

/**
 * Resolve mark: a speech bubble with a check, on an indigo tile. Solid fill on purpose: an SVG
 * gradient id is shared by every copy on the page, and a copy inside a hidden container
 * (the desktop sidebar on mobile) stops the others from painting it.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={cn("size-7", className)} aria-hidden>
      <rect width="32" height="32" rx="8" fill="#4f46e5" />
      <path
        d="M9 10.5A2.5 2.5 0 0 1 11.5 8h9A2.5 2.5 0 0 1 23 10.5v7a2.5 2.5 0 0 1-2.5 2.5H15l-4.2 3.4c-.5.4-1.3 0-1.3-.6V20A2.5 2.5 0 0 1 9 17.5v-7Z"
        fill="#fff"
        fillOpacity=".95"
      />
      <path d="m12.6 14.2 2.3 2.3 4.5-4.6" stroke="#4f46e5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className={cn("text-[15px] font-semibold tracking-tight", tone === "dark" ? "text-zinc-900" : "text-white")}>
        Resolve
      </span>
    </span>
  );
}
