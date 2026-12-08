// Formatting helpers. Locale is fixed to en-US (the demo store sells in USD).
const LOCALE = "en-US";

const moneyFormatters = new Map<string, Intl.NumberFormat>();

/** Integer cents + ISO currency -> "$84.00". */
export function formatMoney(cents: number, currency = "USD"): string {
  let formatter = moneyFormatters.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat(LOCALE, { style: "currency", currency });
    moneyFormatters.set(currency, formatter);
  }
  return formatter.format(cents / 100);
}

const usd2 = new Intl.NumberFormat(LOCALE, { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const usd3 = new Intl.NumberFormat(LOCALE, { style: "currency", currency: "USD", minimumFractionDigits: 3, maximumFractionDigits: 3 });

/** AI cost in dollars (a float from the API). Small amounts keep a third decimal. */
export function formatUsd(amount: number, { precise = false } = {}): string {
  if (precise && amount > 0 && amount < 1) return usd3.format(amount);
  return usd2.format(amount);
}

const integer = new Intl.NumberFormat(LOCALE);
export const formatNumber = (value: number) => integer.format(value);

const percent = new Intl.NumberFormat(LOCALE, { style: "percent", maximumFractionDigits: 0 });
export const formatPercent = (ratio: number) => percent.format(ratio);

/** "needs_approval" -> "Needs approval", "out_for_delivery" -> "Out for delivery". */
export function humanize(value: string): string {
  const text = value.replaceAll("_", " ").replaceAll("-", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function firstName(name: string): string {
  return name.split(" ")[0] ?? name;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export function pluralize(count: number, one: string, many = `${one}s`): string {
  return `${formatNumber(count)} ${count === 1 ? one : many}`;
}

// ---------------------------------------------------------------- dates

const relative = new Intl.RelativeTimeFormat(LOCALE, { numeric: "auto", style: "short" });

/** "just now", "4 min. ago", "3 hr. ago", "yesterday", "5 days ago", then a date. */
export function formatRelative(iso: string, now: number): string {
  const then = new Date(iso).getTime();
  const seconds = Math.round((then - now) / 1000);
  // "now" is floored to a 30 s tick and clocks drift a little, so a timestamp that is
  // slightly in the future is something that just happened.
  if (seconds > -45 && seconds < 120) return "just now";
  const abs = Math.abs(seconds);
  if (abs < 3600) return relative.format(Math.round(seconds / 60), "minute");
  if (abs < 86_400) return relative.format(Math.round(seconds / 3600), "hour");
  if (abs < 86_400 * 7) return relative.format(Math.round(seconds / 86_400), "day");
  return formatDate(iso, { timeZone: undefined, withYear: new Date(iso).getFullYear() !== new Date(now).getFullYear() });
}

/** Compact relative label for dense lists: "now", "4m", "3h", "2d", "Nov 3". */
export function formatRelativeShort(iso: string, now: number): string {
  const diff = Math.max(0, now - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86_400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 86_400 * 7) return `${Math.floor(diff / 86_400)}d`;
  return formatDate(iso, { timeZone: undefined });
}

type DateOptions = { timeZone?: string; withYear?: boolean };

export function formatDate(iso: string, { timeZone, withYear = false }: DateOptions = {}): string {
  return new Intl.DateTimeFormat(LOCALE, {
    month: "short",
    day: "numeric",
    ...(withYear ? { year: "numeric" } : {}),
    timeZone,
  }).format(new Date(iso));
}

export function formatDateTime(iso: string, { timeZone }: DateOptions = {}): string {
  return new Intl.DateTimeFormat(LOCALE, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(new Date(iso));
}

export function formatTime(iso: string, { timeZone }: DateOptions = {}): string {
  return new Intl.DateTimeFormat(LOCALE, { hour: "numeric", minute: "2-digit", timeZone }).format(new Date(iso));
}

export function formatMonthYear(iso: string): string {
  return new Intl.DateTimeFormat(LOCALE, { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(iso));
}

/** "2026-12-08" (a UTC calendar day from the API) -> "Tue", "Dec 8". */
export function formatDayLabel(day: string): { weekday: string; date: string } {
  const value = new Date(`${day}T12:00:00Z`);
  return {
    weekday: new Intl.DateTimeFormat(LOCALE, { weekday: "short", timeZone: "UTC" }).format(value),
    date: new Intl.DateTimeFormat(LOCALE, { month: "short", day: "numeric", timeZone: "UTC" }).format(value),
  };
}
