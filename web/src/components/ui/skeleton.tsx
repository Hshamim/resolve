import { cn } from "@/lib/cn";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-md bg-zinc-200/70", className)} />;
}

/** Screen-reader text for loading regions that only show skeletons. */
export function LoadingLabel({ children = "Loading…" }: { children?: string }) {
  return (
    <span className="sr-only" role="status">
      {children}
    </span>
  );
}
