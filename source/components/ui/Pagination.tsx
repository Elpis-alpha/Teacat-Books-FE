"use client";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/source/lib/cn";

export type PaginationProps = {
  /** 0-based current page. */
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  /**
   * Mirror the page in the URL as `?<param>=<n>` (1-based), by default with
   * `router.replace`. Read it back with `pageFromSearch()`.
   */
  syncParam?: string;
  /**
   * How `syncParam` writes the URL: "replace" (default) or "push", which adds a
   * history entry per page so Back steps through pages.
   */
  syncMode?: "replace" | "push";
  /** Disable while loading. */
  disabled?: boolean;
  /** Pages shown on each side of the current one. Default 1. */
  siblings?: number;
  /** Scroll this element into view after changing page. */
  scrollTarget?: React.RefObject<HTMLElement | null>;
  className?: string;
  "aria-label"?: string;
};

/** 1-based page from a query param → 0-based index. */
export function pageFromSearch(search: URLSearchParams | null | undefined, param = "page"): number {
  const n = Number(search?.get(param));
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) - 1 : 0;
}

function range(page: number, count: number, siblings: number): (number | "gap")[] {
  const out: (number | "gap")[] = [];
  const first = 0;
  const last = count - 1;
  const start = Math.max(first + 1, page - siblings);
  const end = Math.min(last - 1, page + siblings);
  out.push(first);
  if (start > first + 1) out.push("gap");
  for (let i = start; i <= end; i++) out.push(i);
  if (end < last - 1) out.push("gap");
  if (last > first) out.push(last);
  return out;
}

/**
 * Prev / numbered pages with ellipsis / next. Hidden when there is one page.
 *
 *   <Pagination page={list.page} pageCount={list.pageCount} onPageChange={list.setPage} syncParam="page" />
 */
export function Pagination({
  page,
  pageCount,
  onPageChange,
  syncParam,
  syncMode = "replace",
  disabled,
  siblings = 1,
  scrollTarget,
  className,
  ...aria
}: PaginationProps) {
  const router = useRouter();
  const pathname = usePathname();
  if (pageCount <= 1) return null;

  const go = (p: number) => {
    if (p < 0 || p >= pageCount || p === page) return;
    onPageChange(p);
    if (syncParam) {
      const sp = new URLSearchParams(window.location.search);
      if (p === 0) sp.delete(syncParam);
      else sp.set(syncParam, String(p + 1));
      const qs = sp.toString();
      const url = `${pathname}${qs ? `?${qs}` : ""}`;
      if (syncMode === "push") router.push(url, { scroll: false });
      else router.replace(url, { scroll: false });
    }
    const el = scrollTarget?.current;
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 96;
      if (top < window.scrollY) window.scrollTo({ top, behavior: "smooth" });
    }
  };

  const cell =
    "inline-flex h-10 min-w-10 items-center justify-center rounded-control px-2 text-sm font-semibold tabular-nums transition-colors duration-(--dur-1) ease-out disabled:cursor-not-allowed disabled:opacity-45";

  return (
    <nav aria-label={aria["aria-label"] ?? "Pagination"} className={cn("flex items-center gap-1", className)}>
      <button
        type="button"
        onClick={() => go(page - 1)}
        disabled={disabled || page === 0}
        className={cn(cell, "gap-1 pl-2 pr-3 text-ink-2 hover:not-disabled:bg-ink/[.06] hover:not-disabled:text-ink")}
      >
        <CaretLeftIcon aria-hidden className="size-4" />
        <span>Previous</span>
      </button>
      <ol className="hidden items-center gap-1 sm:flex">
        {range(page, pageCount, siblings).map((p, i) =>
          p === "gap" ? (
            <li key={`g${i}`} aria-hidden className="w-6 text-center text-ink-3">
              …
            </li>
          ) : (
            <li key={p}>
              <button
                type="button"
                onClick={() => go(p)}
                disabled={disabled}
                aria-current={p === page ? "page" : undefined}
                aria-label={`Page ${p + 1}`}
                className={cn(
                  cell,
                  p === page
                    ? "bg-leaf-soft text-leaf"
                    : "text-ink-2 hover:not-disabled:bg-ink/[.06] hover:not-disabled:text-ink",
                )}
              >
                {p + 1}
              </button>
            </li>
          ),
        )}
      </ol>
      <span className="px-2 text-sm tabular-nums text-ink-2 sm:hidden" aria-live="polite">
        Page {page + 1} of {pageCount}
      </span>
      <button
        type="button"
        onClick={() => go(page + 1)}
        disabled={disabled || page >= pageCount - 1}
        className={cn(cell, "gap-1 pl-3 pr-2 text-ink-2 hover:not-disabled:bg-ink/[.06] hover:not-disabled:text-ink")}
      >
        <span>Next</span>
        <CaretRightIcon aria-hidden className="size-4" />
      </button>
    </nav>
  );
}

export default Pagination;
