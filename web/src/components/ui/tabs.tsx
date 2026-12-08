"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type TabItem = { value: string; label: string; count?: number; icon?: ReactNode };

function Count({ value, active }: { value: number; active: boolean }) {
  return (
    <span
      className={cn(
        "ml-1.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums",
        active ? "bg-accent-100 text-accent-700" : "bg-zinc-100 text-zinc-500",
      )}
    >
      {value}
    </span>
  );
}

const tabClass = (active: boolean) =>
  cn(
    "relative inline-flex h-10 items-center gap-1.5 px-1 text-[13px] font-medium transition-colors",
    "after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-full",
    active ? "text-zinc-900 after:bg-accent-600" : "text-zinc-500 hover:text-zinc-800 after:bg-transparent",
  );

/** URL-driven tabs (each tab is a link). */
export function LinkTabs({
  items,
  active,
  hrefFor,
  label,
  onNavigate,
  className,
}: {
  items: TabItem[];
  active: string;
  hrefFor: (value: string) => string;
  label: string;
  onNavigate?: (value: string, event: React.MouseEvent<HTMLAnchorElement>) => void;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={cn("flex items-center gap-5 border-b border-zinc-200", className)}>
      {items.map((item) => {
        const isActive = item.value === active;
        return (
          <Link
            key={item.value}
            href={hrefFor(item.value)}
            aria-current={isActive ? "page" : undefined}
            className={tabClass(isActive)}
            onClick={onNavigate ? (event) => onNavigate(item.value, event) : undefined}
          >
            {item.icon && <span className="max-sm:hidden">{item.icon}</span>}
            {item.label}
            {item.count !== undefined && <Count value={item.count} active={isActive} />}
          </Link>
        );
      })}
    </nav>
  );
}

/** In-page tabs (ARIA tablist). Pair each tab with a panel id `${idBase}-panel-${value}`. */
export function ButtonTabs({
  items,
  active,
  onChange,
  idBase,
  label,
  className,
}: {
  items: TabItem[];
  active: string;
  onChange: (value: string) => void;
  idBase: string;
  label: string;
  className?: string;
}) {
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const index = items.findIndex((i) => i.value === active);
    const next = items[(index + (event.key === "ArrowRight" ? 1 : items.length - 1)) % items.length];
    onChange(next.value);
    document.getElementById(`${idBase}-tab-${next.value}`)?.focus();
  };

  return (
    <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className={cn("flex items-center gap-5", className)}>
      {items.map((item) => {
        const isActive = item.value === active;
        return (
          <button
            key={item.value}
            id={`${idBase}-tab-${item.value}`}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls={`${idBase}-panel-${item.value}`}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(item.value)}
            className={tabClass(isActive)}
          >
            {item.icon && <span className="max-sm:hidden">{item.icon}</span>}
            {item.label}
            {item.count !== undefined && <Count value={item.count} active={isActive} />}
          </button>
        );
      })}
    </div>
  );
}
