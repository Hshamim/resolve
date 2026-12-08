"use client";

import { Menu, Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import { Kbd } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { User } from "@/lib/types";
import { UserMenu } from "./user-menu";

export function Topbar({ user, onOpenMenu }: { user: User | null; onOpenMenu: () => void }) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-zinc-200/80 bg-white/90 px-4 backdrop-blur sm:px-6">
      <button
        type="button"
        onClick={onOpenMenu}
        className="-ml-1.5 rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 lg:hidden"
        aria-label="Open navigation"
      >
        <Menu className="size-5" />
      </button>

      <Suspense fallback={<div className="h-9 w-full max-w-md" />}>
        <GlobalSearch />
      </Suspense>

      <div className="ml-auto flex items-center gap-2">
        {user ? <UserMenu user={user} /> : <Skeleton className="h-8 w-36 rounded-lg" />}
      </div>
    </header>
  );
}

function GlobalSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const urlQuery = pathname === "/tickets" ? (params.get("q") ?? "") : "";
  const [draft, setDraft] = useState<{ base: string; value: string }>({ base: urlQuery, value: urlQuery });
  const inputRef = useRef<HTMLInputElement>(null);

  // Follow the URL (e.g. the inbox clears the search) without an effect.
  const value = draft.base === urlQuery ? draft.value : urlQuery;
  const setValue = (next: string) => setDraft({ base: urlQuery, value: next });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
      if (event.key === "/" && !typing && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = value.trim();
    const status = pathname === "/tickets" ? params.get("status") : null;
    const search = new URLSearchParams();
    if (status) search.set("status", status);
    if (q) search.set("q", q);
    const text = search.toString();
    router.push(text ? `/tickets?${text}` : "/tickets");
  }

  return (
    <form role="search" onSubmit={onSubmit} className="w-full max-w-md">
      <label htmlFor="global-search" className="sr-only">
        Search tickets
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-400" aria-hidden />
        <input
          ref={inputRef}
          id="global-search"
          type="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Search tickets, customers, order numbers…"
          autoComplete="off"
          className="h-9 w-full rounded-lg border border-transparent bg-zinc-100/80 pr-10 pl-9 text-[13px] text-zinc-900 transition placeholder:text-zinc-500 hover:bg-zinc-100 focus:border-accent-500 focus:bg-white focus:ring-4 focus:ring-accent-500/15 focus:outline-hidden focus-visible:outline-hidden [&::-webkit-search-cancel-button]:hidden"
        />
        <Kbd className="absolute top-1/2 right-2.5 -translate-y-1/2 bg-white">/</Kbd>
      </div>
    </form>
  );
}
