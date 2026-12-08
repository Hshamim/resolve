import { PageHeader } from "@/components/shell/page-header";
import { Card } from "@/components/ui/card";
import { LoadingLabel, Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader title="AI activity" description="Every tool call Copilot made, newest first." />
      <LoadingLabel>Loading activity…</LoadingLabel>
      <div className="mt-5 flex gap-2">
        {["w-12", "w-12", "w-16", "w-28", "w-14"].map((width, i) => (
          <Skeleton key={i} className={`h-8 rounded-full ${width}`} />
        ))}
      </div>
      <Card className="mt-4 divide-y divide-zinc-100">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-3.5">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3.5 flex-1" />
            <Skeleton className="h-5 w-16 rounded-md" />
          </div>
        ))}
      </Card>
    </div>
  );
}
