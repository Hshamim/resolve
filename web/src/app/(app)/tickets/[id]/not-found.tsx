import { FileQuestion } from "lucide-react";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function TicketNotFound() {
  return (
    <div className="mx-auto max-w-xl px-6 py-16">
      <EmptyState
        icon={<FileQuestion className="size-5" />}
        title="Ticket not found"
        description="It may have been merged or deleted, or the link is wrong."
        action={
          <Link href="/tickets" className={buttonClasses({ size: "sm" })}>
            Back to the inbox
          </Link>
        }
      />
    </div>
  );
}
