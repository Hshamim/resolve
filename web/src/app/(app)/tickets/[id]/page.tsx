import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TicketWorkspace } from "@/components/ticket/ticket-workspace";
import { isApiError } from "@/lib/api/errors";
import { getTicket, getUsage } from "@/lib/api/server";
import type { CopilotBudget } from "@/lib/types";

export const metadata: Metadata = { title: "Ticket" };

export default async function TicketPage({ params }: PageProps<"/tickets/[id]">) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();

  const [detail, usage] = await Promise.all([
    getTicket(Number(id)),
    getUsage().catch((error: unknown) => {
      if (isApiError(error)) return null; // budget display is optional
      throw error;
    }),
  ]);

  // /copilot/usage gives the signed-in user's own spend today (my_spend_usd), also for managers,
  // whose cost_usd is the whole team's.
  const initialBudget: CopilotBudget | null = usage
    ? { spent_today_usd: usage.today.my_spend_usd, limit_usd: usage.today.limit_usd_per_user }
    : null;

  return <TicketWorkspace key={detail.ticket.id} detail={detail} initialBudget={initialBudget} />;
}
