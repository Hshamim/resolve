"use client";

import { Activity, Gauge, Inbox, ShieldCheck, Store, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/cn";
import type { Role, TicketCounts } from "@/lib/types";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: { value: number; tone: "neutral" | "amber" } | null;
};

export function Sidebar({
  counts,
  approvals,
  role,
  pathname,
  className,
}: {
  counts: TicketCounts | null;
  approvals: number | null;
  role: Role | null;
  /** Current path for the active item; null in the static loading shell. */
  pathname: string | null;
  className?: string;
}) {
  const isManager = role === "manager";

  const sections: { title: string; items: NavItem[] }[] = [
    {
      title: "Support",
      items: [
        {
          href: "/tickets",
          label: "Inbox",
          icon: Inbox,
          badge: counts ? { value: counts.open, tone: "neutral" } : null,
        },
        {
          href: "/approvals",
          label: "Approvals",
          icon: ShieldCheck,
          badge: approvals ? { value: approvals, tone: isManager ? "amber" : "neutral" } : null,
        },
      ],
    },
    {
      title: "Copilot",
      items: [
        { href: "/activity", label: "AI activity", icon: Activity },
        { href: "/usage", label: "Usage", icon: Gauge },
      ],
    },
  ];

  return (
    <aside className={cn("h-full flex-col border-r border-zinc-200/80 bg-white", className)} aria-label="Sidebar">
      <div className="flex h-14 items-center px-4">
        <Link href="/tickets" className="rounded-md" aria-label="Resolve home">
          <Logo />
        </Link>
      </div>

      <div className="px-3">
        <div className="flex items-center gap-2.5 rounded-lg border border-zinc-200/80 bg-zinc-50/80 px-2.5 py-2">
          <span className="flex size-7 items-center justify-center rounded-md bg-emerald-600 text-white shadow-xs">
            <Store className="size-3.5" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-semibold text-zinc-900">Kestrel Outdoor Co.</span>
            <span className="block text-[11px] text-zinc-500">Support workspace</span>
          </span>
        </div>
      </div>

      <nav className="mt-4 flex-1 space-y-5 overflow-y-auto px-3" aria-label="Main">
        {sections.map((section) => (
          <div key={section.title}>
            <p className="px-2.5 pb-1.5 text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">{section.title}</p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = pathname !== null && (pathname === item.href || pathname.startsWith(`${item.href}/`));
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium transition-colors",
                        active ? "bg-accent-50 text-accent-700" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900",
                      )}
                    >
                      <item.icon
                        className={cn("size-4", active ? "text-accent-600" : "text-zinc-400 group-hover:text-zinc-600")}
                        aria-hidden
                      />
                      <span className="flex-1">{item.label}</span>
                      {item.badge && (
                        <span
                          className={cn(
                            "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums",
                            item.badge.tone === "amber"
                              ? "bg-amber-100 text-amber-800"
                              : active
                                ? "bg-accent-100 text-accent-700"
                                : "bg-zinc-100 text-zinc-600",
                          )}
                          aria-label={`${item.badge.value} ${item.href === "/approvals" ? "waiting" : "open"}`}
                        >
                          {item.badge.value}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="p-3">
        <div className="rounded-xl border border-zinc-200/80 bg-linear-to-b from-zinc-50 to-white p-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800">
            <ShieldCheck className="size-3.5 text-emerald-600" aria-hidden />
            Refund guardrails
          </p>
          <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-zinc-500">
            <li>Agents: up to $50.00 at once</li>
            <li>Managers: up to $500.00 at once</li>
            <li>Anything larger waits for approval</li>
          </ul>
        </div>
      </div>
    </aside>
  );
}
