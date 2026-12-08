import { PageHeader } from "@/components/shell/page-header";
import { Card } from "@/components/ui/card";
import { LoadingLabel, Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader title="Inbox" description="Customer conversations for Kestrel Outdoor Co." />
      <div className="mt-5 flex gap-5 border-b border-zinc-200 pb-3">
        <Skeleton className="h-5 w-20" />
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-5 w-20" />
      </div>
      <Card className="mt-5 divide-y divide-zinc-100">
        <LoadingLabel>Loading tickets…</LoadingLabel>
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="flex gap-3.5 px-4 py-4">
            <Skeleton className="size-9 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-48" />
              <Skeleton className="h-3.5 w-[70%]" />
              <Skeleton className="h-3 w-28" />
            </div>
            <Skeleton className="h-3.5 w-10" />
          </div>
        ))}
      </Card>
    </div>
  );
}
