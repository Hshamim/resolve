import { LoadingLabel, Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      <LoadingLabel>Loading ticket…</LoadingLabel>
      <section className="flex min-h-0 flex-1 flex-col">
        <div className="border-b border-zinc-200/80 bg-white px-5 py-4">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-3 h-6 w-[55%]" />
          <div className="mt-3 flex gap-2">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-5 w-24" />
          </div>
        </div>
        <div className="flex-1 space-y-6 px-5 py-6">
          {[0, 1, 2].map((i) => (
            <div key={i} className={i === 1 ? "ml-auto w-[60%]" : "w-[65%]"}>
              <Skeleton className="h-3 w-32" />
              <Skeleton className="mt-2 h-20 w-full rounded-xl" />
            </div>
          ))}
        </div>
        <div className="border-t border-zinc-200/80 bg-white p-4">
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      </section>
      <aside className="w-full border-l border-zinc-200/80 bg-white lg:w-[420px] xl:w-[460px]">
        <div className="border-b border-zinc-200/80 px-4 py-3">
          <Skeleton className="h-6 w-40" />
        </div>
        <div className="space-y-3 p-4">
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-28 w-full rounded-lg" />
        </div>
      </aside>
    </div>
  );
}
