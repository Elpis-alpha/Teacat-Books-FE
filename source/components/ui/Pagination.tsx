"use client";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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
  /**
   * URL of a page (0-based), for real `<a href>` links that crawlers and
   * "open in new tab" can follow. Clicks are still handled on the client.
   * Without it, `syncParam` builds the URL from the current one; with
   * neither (state-only lists in dialogs) the controls stay buttons.
   */
  hrefFor?: (page: number) => string;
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

/** A plain left click (no modifier) that the page should handle itself. */
function isPlainClick(e: React.MouseEvent) {
  return !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}

/**
 * Prev / numbered pages with ellipsis / next. Hidden when there is one page.
 * Renders real links (with rel="prev"/"next") when it knows each page's URL.
 *
 *   <Pagination page={list.page} pageCount={list.pageCount} onPageChange={list.setPage} syncParam="page" />
 *   <Pagination page={p} pageCount={n} onPageChange={go} hrefFor={(p) => `/books?page=${p + 1}`} />
 */
export function Pagination({
  page,
  pageCount,
  onPageChange,
  syncParam,
  syncMode = "replace",
  hrefFor,
  disabled,
  siblings = 1,
  scrollTarget,
  className,
  ...aria
}: PaginationProps) {
  const router = useRouter();
  const pathname = usePathname();
  // The query string other filters wrote, read after mount and whenever the
  // list changes (no hydration mismatch, no Suspense needed for
  // useSearchParams). Clicks read the live URL in go(); this only feeds hrefs.
  const [search, setSearch] = useState("");
  useEffect(() => {
    setSearch(window.location.search);
  }, [page, pageCount, pathname]);
  if (pageCount <= 1) return null;

  const urlFor =
    hrefFor ??
    (syncParam
      ? (p: number) => {
          const sp = new URLSearchParams(search);
          if (p === 0) sp.delete(syncParam);
          else sp.set(syncParam, String(p + 1));
          const qs = sp.toString();
          return `${pathname}${qs ? `?${qs}` : ""}`;
        }
      : null);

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
    "inline-flex h-10 min-w-10 items-center justify-center rounded-control px-2 text-sm font-semibold tabular-nums transition-colors duration-(--dur-1) ease-out disabled:cursor-not-allowed disabled:opacity-45 aria-disabled:cursor-not-allowed aria-disabled:opacity-45";
  const idle = "text-ink-2 hover:not-disabled:not-aria-disabled:bg-ink/[.06] hover:not-disabled:not-aria-disabled:text-ink";

  /** A link to page `p` when its URL is known and it exists, else a button. */
  const control = (
    p: number,
    props: { className: string; rel?: "prev" | "next"; "aria-label"?: string; "aria-current"?: "page" },
    children: React.ReactNode,
  ) => {
    const exists = p >= 0 && p < pageCount;
    if (urlFor && exists) {
      return (
        <a
          {...props}
          href={urlFor(p)}
          aria-disabled={disabled || undefined}
          onClick={(e) => {
            if (!isPlainClick(e)) return;
            e.preventDefault();
            if (!disabled) go(p);
          }}
        >
          {children}
        </a>
      );
    }
    return (
      <button
        type="button"
        className={props.className}
        aria-label={props["aria-label"]}
        aria-current={props["aria-current"]}
        onClick={() => go(p)}
        disabled={disabled || !exists}
      >
        {children}
      </button>
    );
  };

  return (
    <nav aria-label={aria["aria-label"] ?? "Pagination"} className={cn("flex items-center gap-1", className)}>
      {control(
        page - 1,
        { rel: "prev", className: cn(cell, idle, "gap-1 pl-2 pr-3") },
        <>
          <CaretLeftIcon aria-hidden className="size-4" />
          <span>Previous</span>
        </>,
      )}
      <ol className="hidden items-center gap-1 sm:flex">
        {range(page, pageCount, siblings).map((p, i) =>
          p === "gap" ? (
            <li key={`g${i}`} aria-hidden className="w-6 text-center text-ink-3">
              …
            </li>
          ) : (
            <li key={p}>
              {control(
                p,
                {
                  "aria-current": p === page ? "page" : undefined,
                  "aria-label": `Page ${p + 1}`,
                  className: cn(cell, p === page ? "bg-leaf-soft text-leaf" : idle),
                },
                p + 1,
              )}
            </li>
          ),
        )}
      </ol>
      <span className="px-2 text-sm tabular-nums text-ink-2 sm:hidden" aria-live="polite">
        Page {page + 1} of {pageCount}
      </span>
      {control(
        page + 1,
        { rel: "next", className: cn(cell, idle, "gap-1 pl-3 pr-2") },
        <>
          <span>Next</span>
          <CaretRightIcon aria-hidden className="size-4" />
        </>,
      )}
    </nav>
  );
}

export default Pagination;
