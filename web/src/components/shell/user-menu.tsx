"use client";

import { ChevronDown, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { RoleBadge } from "@/components/domain/badges";
import { Avatar } from "@/components/ui/avatar";
import { Spinner } from "@/components/ui/spinner";
import { useDismiss } from "@/components/ui/use-dismiss";
import { signOut } from "@/lib/api/client";
import { cn } from "@/lib/cn";
import type { User } from "@/lib/types";

export function UserMenu({ user }: { user: User }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, containerRef, triggerRef);

  async function onSignOut() {
    setSigningOut(true);
    await signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="user-menu"
        className={cn(
          "flex h-9 items-center gap-2 rounded-lg py-1 pr-2 pl-1 transition-colors hover:bg-zinc-100",
          open && "bg-zinc-100",
        )}
      >
        <Avatar name={user.name} initials={user.avatar_initials} size="sm" />
        <span className="hidden text-left sm:block">
          <span className="block text-[13px] leading-tight font-medium text-zinc-900">{user.name}</span>
        </span>
        <span className="hidden sm:inline-flex">
          <RoleBadge role={user.role} />
        </span>
        <ChevronDown className="size-3.5 text-zinc-400" aria-hidden />
      </button>

      {open && (
        <div
          id="user-menu"
          role="menu"
          aria-label="Account"
          className="absolute top-11 right-0 z-40 w-64 animate-slide-up overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl shadow-zinc-900/10"
        >
          <div className="flex items-center gap-3 border-b border-zinc-100 px-3.5 py-3">
            <Avatar name={user.name} initials={user.avatar_initials} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-zinc-900">{user.name}</p>
              <p className="truncate text-xs text-zinc-500">{user.email}</p>
              <div className="mt-1">
                <RoleBadge role={user.role} />
              </div>
            </div>
          </div>
          <div className="p-1.5">
            <p className="px-2 py-1.5 text-[11px] leading-relaxed text-zinc-500">
              {user.role === "manager"
                ? "You can approve refunds and see the whole team's AI activity."
                : "Refunds over $50.00 you request go to a manager for approval."}
            </p>
            <button
              type="button"
              role="menuitem"
              autoFocus
              onClick={onSignOut}
              disabled={signingOut}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-[13px] font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-60"
            >
              {signingOut ? <Spinner className="size-4" /> : <LogOut className="size-4 text-zinc-400" aria-hidden />}
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
