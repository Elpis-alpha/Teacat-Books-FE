import { cn } from "@/source/lib/cn";

export type DataItem = {
  label: React.ReactNode;
  value: React.ReactNode;
  /** Hide the row when true (e.g. missing optional data). */
  hidden?: boolean;
};

export type DataListProps = {
  items: DataItem[];
  /** "rows": label left, value right with hairlines; "grid": label over value in columns. */
  layout?: "rows" | "grid";
  /** Columns for the grid layout at md+. Default 3. */
  columns?: 2 | 3 | 4;
  className?: string;
};

/**
 * Label/value pairs as a `<dl>` (book details, ticket fields).
 *
 *   <DataList items={[{ label: "Copies", value: "12" }, { label: "Words", value: formatNumber(wc) }]} />
 */
export function DataList({ items, layout = "rows", columns = 3, className }: DataListProps) {
  const shown = items.filter((i) => !i.hidden);
  if (layout === "grid") {
    return (
      <dl
        className={cn(
          "grid grid-cols-2 gap-x-6 gap-y-5",
          columns === 2 && "md:grid-cols-2",
          columns === 3 && "md:grid-cols-3",
          columns === 4 && "md:grid-cols-4",
          className,
        )}
      >
        {shown.map((it, i) => (
          <div key={i} className="flex min-w-0 flex-col gap-1">
            <dt className="text-xs text-ink-3">{it.label}</dt>
            <dd className="text-body tabular-nums text-ink">{it.value}</dd>
          </div>
        ))}
      </dl>
    );
  }
  return (
    <dl className={cn("divide-y divide-line border-y border-line", className)}>
      {shown.map((it, i) => (
        <div key={i} className="flex items-baseline justify-between gap-6 py-3">
          <dt className="shrink-0 text-sm text-ink-3">{it.label}</dt>
          <dd className="min-w-0 text-right text-sm tabular-nums text-ink">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default DataList;
