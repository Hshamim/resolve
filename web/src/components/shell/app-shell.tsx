"use client";

import { X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { LoadingLabel, Skeleton } from "@/components/ui/skeleton";
import type { TicketCounts, User } from "@/lib/types";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { UserProvider } from "./user-context";

type Props = {
  user: User;
  counts: TicketCounts | null;
  approvals: number | null;
  children: ReactNode;
};

function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:shadow-lg"
    >
      Skip to content
    </a>
  );
}

export function AppShell({ user, counts, approvals, children }: Props) {
  const pathname = usePathname();
  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  // The mobile drawer belongs to the page it was opened on: navigating closes it.
  const drawerOpen = drawerPath === pathname;
  const closeDrawer = () => setDrawerPath(null);

  return (
    <UserProvider user={user}>
      <SkipLink />
      <div className="flex h-full">
        <Sidebar
          counts={counts}
          approvals={approvals}
          role={user.role}
          pathname={pathname}
          className="hidden w-60 shrink-0 lg:flex"
        />

        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
            <button
              type="button"
              aria-label="Close navigation"
              className="absolute inset-0 animate-fade-in bg-zinc-950/30 backdrop-blur-[1px]"
              onClick={closeDrawer}
            />
            <div className="relative flex h-full w-72 max-w-[85vw] animate-slide-up shadow-2xl">
              <Sidebar counts={counts} approvals={approvals} role={user.role} pathname={pathname} className="flex w-full" />
              <button
                type="button"
                onClick={closeDrawer}
                className="absolute top-4 right-3 rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100"
                aria-label="Close navigation"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar user={user} onOpenMenu={() => setDrawerPath(pathname)} />
          <main id="main" tabIndex={-1} className="scroll-thin min-h-0 flex-1 overflow-y-auto focus:outline-hidden">
            {children}
          </main>
        </div>
      </div>
    </UserProvider>
  );
}

/** Static shell shown while the session and counts load (no URL or user data). */
export function AppShellFallback() {
  return (
    <div className="flex h-full">
      <Sidebar counts={null} approvals={null} role={null} pathname={null} className="hidden w-60 shrink-0 lg:flex" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar user={null} onOpenMenu={() => undefined} />
        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-6xl px-6 py-8" aria-busy>
            <LoadingLabel />
            <Skeleton className="h-7 w-48" />
            <Skeleton className="mt-2 h-4 w-80" />
            <div className="mt-8 space-y-3">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-xl" />
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
