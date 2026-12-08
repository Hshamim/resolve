import { Gauge } from "lucide-react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { OutcomeBreakdown } from "@/components/usage/outcome-breakdown";
import { SpendChart } from "@/components/usage/spend-chart";
import { StatTiles } from "@/components/usage/stat-tiles";
import { TopTools } from "@/components/usage/top-tools";
import { UserTable } from "@/components/usage/user-table";
import { getMe, getUsage } from "@/lib/api/server";

export const metadata: Metadata = { title: "Usage" };

export default async function UsagePage() {
  const [me, usage] = await Promise.all([getMe(), getUsage()]);
  const isManager = me.role === "manager";
  const totalActions = Object.values(usage.outcomes).reduce((a, b) => a + b, 0);
  const weekTurns = usage.last_7_days.reduce((sum, d) => sum + d.turns, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader
        title="Usage"
        description={
          isManager
            ? "What Copilot costs the whole team, and what it does. Amounts in USD; days are UTC."
            : "What your Copilot use costs, and what it does. Amounts in USD; days are UTC."
        }
      />

      {weekTurns === 0 && usage.today.turns === 0 ? (
        <Card className="mt-6">
          <EmptyState
            icon={<Gauge className="size-5" />}
            title="No Copilot usage yet"
            description="Open a ticket and ask Copilot a question. Spend, turns and outcomes show up here."
          />
        </Card>
      ) : (
        <>
          <StatTiles usage={usage} isManager={isManager} totalActions={totalActions} />

          <div className="mt-4 grid gap-4 lg:grid-cols-5">
            <Card className="lg:col-span-3">
              <CardHeader
                title="Spend, last 7 days"
                description="Copilot cost per day. Today is highlighted; hover or focus a bar for turns."
              />
              <SpendChart days={usage.last_7_days} />
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader title="Outcomes" description="What happened to each tool call Copilot made." />
              <OutcomeBreakdown outcomes={usage.outcomes} total={totalActions} />
            </Card>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-5">
            <Card className="lg:col-span-2">
              <CardHeader title="Top tools" description="The lookups and changes Copilot uses most." />
              <TopTools tools={usage.top_tools} />
            </Card>
            <Card className="lg:col-span-3">
              <CardHeader
                title={isManager ? "By person" : "Your usage"}
                description={`Spend and Copilot turns per person. Daily limit ${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(usage.today.limit_usd_per_user)} each.`}
              />
              <UserTable rows={usage.by_user} />
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
