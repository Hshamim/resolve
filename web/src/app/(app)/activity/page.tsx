import { ChevronLeft, ChevronRight, ScrollText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ActivityTable } from "@/components/activity/activity-table";
import { OutcomeFilter } from "@/components/activity/outcome-filter";
import { PageHeader } from "@/components/shell/page-header";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { getAiActions, getMe } from "@/lib/api/server";
import { cn } from "@/lib/cn";
import { formatNumber, humanize } from "@/lib/format";
import type { ActionOutcome } from "@/lib/types";

export const metadata: Metadata = { title: "AI activity" };

const OUTCOMES: ActionOutcome[] = ["ok", "denied", "needs_approval", "error"];

function href(outcome: ActionOutcome | undefined, page: number) {
  const params = new URLSearchParams();
  if (outcome) params.set("outcome", outcome);
  if (page > 1) params.set("page", String(page));
  const text = params.toString();
  return text ? `/activity?${text}` : "/activity";
}

export default async function ActivityPage({ searchParams }: PageProps<"/activity">) {
  const params = await searchParams;
  const outcome = OUTCOMES.find((o) => o === params.outcome);
  const page = Math.max(1, Number.parseInt(typeof params.page === "string" ? params.page : "1", 10) || 1);

  const [me, { data, meta }] = await Promise.all([getMe(), getAiActions({ outcome, page })]);
  const isManager = me.role === "manager";

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader
        title="AI activity"
        description={
          isManager
            ? "Every tool call Copilot made for the team, newest first. Expand a row to see exactly what the model sent."
            : "Every tool call Copilot made for you, newest first. Expand a row to see exactly what the model sent."
        }
      />

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <OutcomeFilter active={outcome ?? null} />
        <p className="text-xs text-zinc-500">
          {formatNumber(meta.total)} {meta.total === 1 ? "action" : "actions"}
          {outcome ? ` with outcome “${humanize(outcome)}”` : ""}
        </p>
      </div>

      <Card className="mt-4 overflow-hidden">
        {data.length === 0 ? (
          <EmptyState
            icon={<ScrollText className="size-5" />}
            title={outcome ? `No “${humanize(outcome)}” actions` : "No AI activity yet"}
            description={
              outcome
                ? "Try another outcome, or show everything."
                : "When someone asks Copilot a question, every lookup and change it makes is logged here."
            }
            action={
              outcome ? (
                <Link href="/activity" className={buttonClasses({ size: "sm" })}>
                  Show all outcomes
                </Link>
              ) : undefined
            }
          />
        ) : (
          <>
            <ActivityTable actions={data} showUser={isManager} />
            <nav className="flex items-center justify-between border-t border-zinc-100 px-4 py-3" aria-label="Pagination">
              <p className="text-xs text-zinc-500">
                Page <span className="font-medium text-zinc-800">{meta.current_page}</span> of {meta.last_page}
              </p>
              <div className="flex gap-2">
                <PageLink href={href(outcome, page - 1)} disabled={meta.current_page <= 1} label="Previous page">
                  <ChevronLeft className="size-3.5" aria-hidden />
                  Previous
                </PageLink>
                <PageLink href={href(outcome, page + 1)} disabled={meta.current_page >= meta.last_page} label="Next page">
                  Next
                  <ChevronRight className="size-3.5" aria-hidden />
                </PageLink>
              </div>
            </nav>
          </>
        )}
      </Card>
    </div>
  );
}

function PageLink({ href, disabled, label, children }: { href: string; disabled: boolean; label: string; children: React.ReactNode }) {
  if (disabled) {
    return (
      <span aria-disabled className={cn(buttonClasses({ size: "sm" }), "pointer-events-none opacity-50")}>
        {children}
      </span>
    );
  }
  return (
    <Link href={href} aria-label={label} className={buttonClasses({ size: "sm" })}>
      {children}
    </Link>
  );
}
