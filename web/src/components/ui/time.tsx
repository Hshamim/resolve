"use client";

import { useSyncExternalStore } from "react";
import { formatDate, formatDateTime, formatRelative, formatRelativeShort, formatTime } from "@/lib/format";

// "now" ticks every 30 s for every <Time> on the page through one shared store.
const TICK_MS = 30_000;
const listeners = new Set<() => void>();
let timer: number | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (timer === undefined) {
    timer = window.setInterval(() => listeners.forEach((l) => l()), TICK_MS);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer !== undefined) {
      window.clearInterval(timer);
      timer = undefined;
    }
  };
}
const nowSnapshot = () => Math.floor(Date.now() / TICK_MS) * TICK_MS;

const noopSubscribe = () => () => {};
/** false during SSR and hydration, true afterwards: lets us switch to the viewer's time zone safely. */
export function useHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

export function useNow() {
  return useSyncExternalStore(subscribe, nowSnapshot, nowSnapshot);
}

type TimeFormat = "relative" | "short" | "datetime" | "date" | "time";

/**
 * Renders a timestamp. Server and hydration render in UTC (deterministic); after hydration
 * it switches to the viewer's time zone. The full date-time is always in the tooltip.
 */
export function Time({ iso, format = "relative", className }: { iso: string; format?: TimeFormat; className?: string }) {
  const hydrated = useHydrated();
  const now = useNow();
  const timeZone = hydrated ? undefined : "UTC";

  let text: string;
  switch (format) {
    case "short":
      text = formatRelativeShort(iso, now);
      break;
    case "datetime":
      text = formatDateTime(iso, { timeZone });
      break;
    case "date":
      text = formatDate(iso, { timeZone, withYear: true });
      break;
    case "time":
      text = formatTime(iso, { timeZone });
      break;
    default:
      text = formatRelative(iso, now);
  }

  return (
    <time dateTime={iso} title={formatDateTime(iso, { timeZone })} className={className} suppressHydrationWarning>
      {text}
    </time>
  );
}
