import Link from "next/link";
import { Skeleton } from "@/source/components/ui";
import { cn } from "@/source/lib/cn";

export type StatItem = {
  label: string;
  value: React.ReactNode;
  /** Small line under the label. */
  note?: React.ReactNode;
  href?: string;
  /** Draws a tea dot beside the label (something is waiting). */
  attention?: boolean;
  /** Hide the tile when the value is missing. */
  hidden?: boolean;
};

function Tile({ item }: { item: StatItem }) {
  const body = (
    <>
      {/* Instrument Sans, not Young Serif: its "1" reads as "I" at this size. */}
      <span className="font-sans text-h2 font-semibold tabular-nums tracking-tight text-ink">{item.value}</span>
      <span className="flex items-center gap-2 text-sm text-ink-2">
        {item.attention && <span aria-hidden className="size-2 rounded-full bg-tea" />}
        {item.label}
        {item.attention && <span className="sr-only">(needs attention)</span>}
      </span>
      {item.note && <span className="text-xs text-ink-3">{item.note}</span>}
    </>
  );
  const cls = "flex min-w-0 flex-col gap-1 py-4";
  return item.href ? (
    <Link
      href={item.href}
      className={cn(
        cls,
        "rounded-control transition-colors duration-(--dur-1) ease-out hover:bg-ink/[.03] focus-visible:-outline-offset-2",
      )}
    >
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** Plain figures separated by hairlines. Not coloured cards. */
export function Stats({ items, label }: { items: StatItem[]; label: string }) {
  const shown = items.filter((i) => !i.hidden);
  if (shown.length === 0) return null;
  // Three figures stay on one row of three narrow columns, also on phones (no orphan).
  if (shown.length === 3)
    return (
      <ul
        aria-label={label}
        className={cn(
          "m-0 grid list-none grid-cols-3 border-y border-line p-0",
          "[&>li]:border-line [&>li]:px-3 md:[&>li]:px-5 [&>li:first-child]:pl-0 [&>li:not(:first-child)]:border-l",
        )}
      >
        {shown.map((item) => (
          <li key={item.label} className="min-w-0">
            <Tile item={item} />
          </li>
        ))}
      </ul>
    );
  return (
    <ul
      aria-label={label}
      className={cn(
        "m-0 grid list-none grid-cols-2 border-y border-line p-0",
        shown.length === 3 ? "md:grid-cols-3" : "md:grid-cols-4",
        "[&>li]:border-line [&>li]:px-5 max-md:[&>li:nth-child(odd)]:border-r max-md:[&>li:nth-child(n+3)]:border-t",
        "max-md:[&>li:nth-child(odd)]:pl-0 md:[&>li:not(:first-child)]:border-l md:[&>li:first-child]:pl-0",
        // an odd last tile spans the row on mobile instead of leaving a hole
        "max-md:[&>li:last-child:nth-child(odd)]:col-span-2 max-md:[&>li:last-child:nth-child(odd)]:border-r-0",
      )}
    >
      {shown.map((item) => (
        <li key={item.label} className="min-w-0">
          <Tile item={item} />
        </li>
      ))}
    </ul>
  );
}

export function StatsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div aria-busy="true" className={cn("grid border-y border-line", count === 3 ? "grid-cols-3" : "grid-cols-2 md:grid-cols-4")}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={cn("flex flex-col gap-2 py-4 first:pl-0", count === 3 ? "px-3 md:px-5" : "px-5", count % 2 === 1 && count !== 3 && i === count - 1 && "max-md:col-span-2")}>
          <Skeleton className="h-9 w-14" />
          <Skeleton className="h-4 w-24" />
        </div>
      ))}
    </div>
  );
}
