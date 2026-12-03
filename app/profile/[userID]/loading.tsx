import { PageShell, Skeleton, TextSkeleton } from "@/source/components/ui";

export default function Loading() {
  return (
    <PageShell>
      <div aria-busy="true" className="flex flex-col gap-6 sm:flex-row sm:gap-8">
        <span className="sr-only">Loading profile</span>
        <Skeleton shape="circle" className="size-[120px] shrink-0" />
        <div className="flex flex-1 flex-col gap-4">
          <Skeleton className="h-12 w-72 max-w-full rounded-[8px]" />
          <Skeleton shape="text" className="h-4 w-48" />
          <TextSkeleton lines={3} />
        </div>
      </div>
    </PageShell>
  );
}
