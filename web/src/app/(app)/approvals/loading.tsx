import { PageHeader } from "@/components/shell/page-header";
import { LoadingLabel, Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader title="Approvals" description="Refunds that wait for a manager's decision." />
      <LoadingLabel>Loading refunds…</LoadingLabel>
      <div className="mt-5 flex gap-5 border-b border-zinc-200 pb-3">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-5 w-20" />
      </div>
      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        {[0, 1].map((i) => (
          <Skeleton key={i} className="h-72 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}
