import { cn } from "@/source/lib/cn";
import { Skeleton, TextSkeleton } from "./Skeleton";

export type PageShellProps = {
  children: React.ReactNode;
  /** "page" 1320 px (default), "read" 46 rem column, "full" no container. */
  width?: "page" | "read" | "full";
  /** Standard vertical padding (default true). */
  padded?: boolean;
  className?: string;
};

/**
 * `<main id="main">` + container + standard vertical padding. Use once per page
 * (not inside the desk layout, which renders its own main).
 *
 *   <PageShell><PageHeader title="My books" />…</PageShell>
 */
export function PageShell({ children, width = "page", padded = true, className }: PageShellProps) {
  return (
    <main
      id="main"
      tabIndex={-1}
      className={cn(
        "flex w-full flex-1 flex-col focus:outline-none",
        width === "page" && "container-page",
        width === "read" && "container-read",
        padded && "pb-16 pt-8 md:pb-24 md:pt-12",
        className,
      )}
    >
      {children}
    </main>
  );
}

/** Generic page-shaped skeleton: a title, a lead line and a block grid. */
export function PageSkeleton({ width = "page", variant = "grid" }: { width?: "page" | "read"; variant?: "grid" | "list" | "form" }) {
  return (
    <PageShell width={width}>
      <div aria-busy="true" aria-live="polite" className="flex flex-col gap-10">
        <span className="sr-only">Loading</span>
        <div className="flex flex-col gap-3">
          <Skeleton className="h-11 w-2/3 max-w-md rounded-[8px]" />
          <Skeleton shape="text" className="h-4 w-full max-w-lg" />
        </div>
        {variant === "grid" && (
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="flex flex-col gap-3">
                <Skeleton className="aspect-[2/3] w-full rounded-cover" />
                <TextSkeleton lines={2} />
              </div>
            ))}
          </div>
        )}
        {variant === "list" && (
          <div className="flex flex-col gap-4">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} shape="card" className="h-36 w-full" />
            ))}
          </div>
        )}
        {variant === "form" && (
          <div className="flex max-w-xl flex-col gap-6">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex flex-col gap-2">
                <Skeleton shape="text" className="h-3.5 w-28" />
                <Skeleton shape="control" className="w-full" />
              </div>
            ))}
          </div>
        )}
      </div>
    </PageShell>
  );
}

export default PageShell;
