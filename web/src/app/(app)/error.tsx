"use client";

import { CloudOff, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { Button, buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = typeof error === "object" && error && "digest" in error ? String((error as { digest?: string }).digest ?? "") : "";

  return (
    <div className="mx-auto max-w-xl px-6 py-16">
      <EmptyState
        tone="red"
        icon={<CloudOff className="size-5" />}
        title="This page couldn't load"
        description={
          <>
            The Resolve API didn&apos;t answer as expected. It may be restarting; try again in a moment.
            {digest && <span className="mt-2 block font-mono text-[11px] text-zinc-400">Reference: {digest}</span>}
          </>
        }
        action={
          <div className="flex gap-2">
            <Button size="sm" variant="primary" onClick={() => retry()} icon={<RotateCcw className="size-3.5" />}>
              Try again
            </Button>
            <Link href="/tickets" className={buttonClasses({ size: "sm" })}>
              Go to the inbox
            </Link>
          </div>
        }
      />
    </div>
  );
}
