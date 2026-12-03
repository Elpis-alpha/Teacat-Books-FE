import { PageShell, Skeleton } from "@/source/components/ui";
import { ResultsSkeleton } from "@/source/components/books/catalogue/CatalogueSkeleton";

/** The page frame with the first shelf of skeleton covers; the same geometry as the real page. */
export default function Loading() {
  return (
    <PageShell>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-12 w-3/5 max-w-sm rounded-[8px]" />
        <Skeleton shape="text" className="h-5 w-44" />
      </div>
      <Skeleton shape="control" className="mt-8 w-full" />
      <div className="mt-8 grid gap-x-12 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="hidden flex-col gap-4 lg:flex">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} shape="text" className="h-4 w-3/4" />
          ))}
        </div>
        <div className="flex flex-col gap-6">
          <Skeleton shape="control" className="h-10 w-full" />
          <ResultsSkeleton view="grid" />
        </div>
      </div>
    </PageShell>
  );
}
