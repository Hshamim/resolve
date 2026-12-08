import type { Metadata } from "next";
import { TicketInbox } from "@/components/tickets/ticket-inbox";
import { getTickets } from "@/lib/api/server";
import type { TicketStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Inbox" };

const STATUSES: TicketStatus[] = ["open", "pending", "solved"];

export default async function TicketsPage({ searchParams }: PageProps<"/tickets">) {
  const params = await searchParams;
  const status = STATUSES.find((s) => s === params.status) ?? "open";
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";

  const { data, meta } = await getTickets(status, q || undefined);
  return <TicketInbox status={status} q={q} tickets={data} counts={meta.counts} />;
}
