import { Skeleton, TextSkeleton } from "@/source/components/ui";

/**
 * Light skeleton in the book page's exact layout (banner, cover, title lines,
 * loan desk). Kept small so the cover morph lands on real content quickly.
 */
export default function Loading() {
  return (
    <main id="main" aria-busy="true" className="flex w-full flex-1 flex-col">
      <span className="sr-only">Loading the book</span>
      <div className="h-[28vh] min-h-[180px] w-full bg-paper-sunk [mask-image:linear-gradient(to_bottom,black_45%,transparent)] md:h-[38vh] md:max-h-[420px] md:min-h-[240px]" />
      <div className="container-page">
        <div className="grid grid-cols-[9.25rem_minmax(0,1fr)] gap-x-5 md:grid-cols-[13.75rem_minmax(0,1fr)] md:gap-x-10 lg:grid-cols-12">
          <div className="relative z-10 -mt-24 xs:-mt-28 md:row-span-2 md:-mt-36 lg:col-span-3 lg:-mt-52">
            <Skeleton className="aspect-[2/3] w-full rounded-cover" />
          </div>
          <div className="col-span-2 flex flex-col gap-3 pt-5 xs:col-span-1 xs:pt-0 md:pt-2 lg:col-span-6 lg:pt-4">
            <Skeleton shape="text" className="h-3.5 w-28" />
            <Skeleton className="h-9 w-11/12 rounded-[8px] md:h-12" />
            <Skeleton className="h-9 w-2/3 rounded-[8px] md:h-12" />
            <div className="mt-1 flex items-center gap-2">
              <Skeleton shape="circle" className="size-6" />
              <Skeleton shape="text" className="h-4 w-36" />
            </div>
            <Skeleton shape="text" className="h-4 w-44" />
          </div>
          <div className="col-span-2 mt-6 md:col-span-1 md:col-start-2 lg:col-span-6 lg:col-start-4 lg:row-start-2">
            <TextSkeleton lines={6} className="max-w-[72ch]" />
          </div>
          <div className="hidden md:col-span-2 md:mt-10 md:block lg:col-span-3 lg:col-start-10 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:pt-4">
            <div className="flex flex-col gap-4 rounded-card border border-line bg-card p-6">
              <Skeleton shape="text" className="h-6 w-28" />
              <Skeleton shape="text" className="h-5 w-40" />
              <Skeleton shape="control" className="h-12 w-full" />
              <Skeleton shape="text" className="h-3.5 w-32" />
              <div className="my-1 h-px bg-line" />
              <Skeleton shape="control" className="w-full" />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
