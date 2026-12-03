import { Skeleton } from "@/source/components/ui";
import type { View } from "./params";

export const GRID_CLASSES = "grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4 xl:grid-cols-5";

/** Shaped exactly like `CatalogueCard`: cover, 16 + 2 lines + 20 + 20 + marks + price slots. */
export function CardSkeleton() {
  return (
    <div aria-hidden className="flex h-full flex-col">
      <Skeleton className="aspect-[2/3] w-full rounded-cover" />
      <div className="flex flex-1 flex-col pt-4">
        <div className="h-4" />
        <div className="mt-1 flex min-h-[2.7em] flex-col justify-start gap-1.5 pt-1">
          <Skeleton shape="text" className="h-4 w-11/12" />
          <Skeleton shape="text" className="h-4 w-2/3" />
        </div>
        <div className="mt-0.5 flex h-5 items-center">
          <Skeleton shape="text" className="h-3.5 w-1/2" />
        </div>
        <div className="mt-2 flex h-5 items-center">
          <Skeleton shape="text" className="h-3 w-2/3" />
        </div>
        <div className="mt-auto flex flex-col gap-2 pt-3">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton shape="text" className="h-3.5 w-1/4" />
        </div>
      </div>
    </div>
  );
}

export function RowSkeleton() {
  return (
    <div aria-hidden className="grid grid-cols-[auto_1fr] gap-x-5 rounded-card border border-line bg-card p-4 sm:p-5">
      <Skeleton className="aspect-[2/3] w-24 rounded-cover" />
      <div className="flex flex-col gap-3 pt-1">
        <Skeleton shape="text" className="h-5 w-3/4" />
        <Skeleton shape="text" className="h-3.5 w-1/3" />
        <Skeleton shape="text" className="h-3.5 w-1/4" />
        <div className="hidden flex-col gap-2 sm:flex">
          <Skeleton shape="text" className="h-3.5 w-full" />
          <Skeleton shape="text" className="h-3.5 w-4/5" />
        </div>
        <Skeleton className="mt-auto h-5 w-1/2" />
      </div>
    </div>
  );
}

export function ResultsSkeleton({ view, count }: { view: View; count?: number }) {
  const n = count ?? (view === "list" ? 4 : 10);
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Loading books</span>
      {view === "list" ? (
        <div className="flex flex-col gap-4">
          {Array.from({ length: n }, (_, i) => (
            <RowSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className={GRID_CLASSES}>
          {Array.from({ length: n }, (_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      )}
    </div>
  );
}
