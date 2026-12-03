"use client";
import { WarningCircleIcon, XIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Button,
  EmptyState,
  ErrorState,
  Pagination,
  SearchInput,
  Sheet,
  Skeleton,
  SegmentedControl,
  StatusBadge,
  Ticket,
  pageFromSearch,
} from "@/source/components/ui";
import { cn } from "@/source/lib/cn";
import { notify } from "@/source/lib/notify";
import { dur, ease } from "@/source/lib/motion";
import { useMediaQuery, usePaginated } from "@/source/lib/hooks";
import { EMPTY_DRAFT, type BusyAction, type BusyOp, type DecisionDraft } from "./DecisionPanel";
import { Age } from "./helpers";
import { useEverLoaded, useHold } from "./useHold";

export type QueueTab = "open" | "reviewed";
export type QueueTicket = { _id: string; ticketNumber: number; status: string; createdAt: string; dateReviewed?: string };

export type QueueLoad<T> = (a: { tab: QueueTab; limit: number; skip: number; ticketNumber?: number }) => Promise<{ items: T[]; total: number }>;

export type RowInfo = { type: string; subject: string; who?: string };
export type DetailParts = { title: string; header: React.ReactNode; body: React.ReactNode; footer?: React.ReactNode };

export type DetailContext<T> = {
  layout: "pane" | "sheet";
  draft: DecisionDraft;
  setDraft: (patch: Partial<DecisionDraft>) => void;
  /** The operation running on this ticket, if any. */
  busy: BusyOp | null;
  /**
   * Run a mutation on a ticket. While it runs the row shows "processing" (when
   * `showProcessing`), other tickets stay usable. On success the ticket is
   * settled with `patch`; the returned string is the error message, or null.
   */
  run: (
    ticket: T,
    action: BusyAction,
    call: () => Promise<{ error?: string; errorMessage?: string }>,
    opts: { success: string; patch: Partial<T>; showProcessing?: boolean; failure: string },
  ) => Promise<string | null>;
  /** Remove the selection (closes the sheet on small screens). */
  clearSelection: () => void;
};

type Props<T extends QueueTicket> = {
  /** Plain name used in aria labels and the empty copy, e.g. "book tickets". */
  noun: string;
  load: QueueLoad<T>;
  row: (t: T) => RowInfo;
  detail: (t: T, ctx: DetailContext<T>) => DetailParts;
  searchLabel?: string;
  emptyOpen: { title: string; description: string };
};

const PAGE = 20;

/** Segment label with its count; the open and reviewed views are filters, not tab panels. */
function QueueLabel({ label, count, active }: { label: string; count?: number; active: boolean }) {
  return (
    <>
      {label}
      {typeof count === "number" && (
        <span className={cn("rounded-full px-1.5 py-px text-xs tabular-nums", active ? "bg-leaf-soft text-leaf" : "bg-card text-ink-2")}>
          {count}
        </span>
      )}
    </>
  );
}
const LEAVE_MS = 700;

function useUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const set = useCallback(
    (patch: Record<string, string | null>) => {
      const sp = new URLSearchParams(window.location.search);
      for (const [k, v] of Object.entries(patch)) {
        if (v === null || v === "") sp.delete(k);
        else sp.set(k, v);
      }
      const qs = sp.toString();
      router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
    },
    [router, pathname],
  );
  return { search, set };
}

export function TicketQueue<T extends QueueTicket>({ noun, load, row, detail, searchLabel = "Search by ticket number", emptyOpen }: Props<T>) {
  const { search, set } = useUrlState();
  const tab: QueueTab = search.get("tab") === "reviewed" ? "reviewed" : "open";
  const q = (search.get("q") ?? "").trim();
  const ticketNumber = /^\d+$/.test(q) ? Number(q) : undefined;
  const urlTicket = search.get("ticket");
  // Local selection is the source of truth, so moving it never races the URL update.
  const [selectedParam, setSelectedParam] = useState<string | null>(urlTicket);
  useEffect(() => setSelectedParam(urlTicket), [urlTicket]);
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  // search box (committed on submit)
  const [term, setTerm] = useState(q);
  const [termError, setTermError] = useState<string | null>(null);
  useEffect(() => setTerm(q), [q]);

  const list = usePaginated<T>({
    pageSize: PAGE,
    initialPage: pageFromSearch(search),
    deps: [tab, q],
    fetcher: async ({ limit, skip }) => load({ tab, limit, skip, ticketNumber }),
  });

  // tab counts
  const [counts, setCounts] = useState<{ open?: number; reviewed?: number }>({});
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });
  const refreshCounts = useCallback(() => {
    (["open", "reviewed"] as const).forEach((t) =>
      loadRef
        .current({ tab: t, limit: 1, skip: 0 })
        .then((r) => setCounts((c) => ({ ...c, [t]: r.total })))
        .catch(() => {}),
    );
  }, []);
  useEffect(refreshCounts, [refreshCounts]);

  // rows that were decided and are about to leave the open queue
  const [leaving, setLeaving] = useState<Set<string>>(new Set());
  const [busyMap, setBusyMap] = useState<Record<string, BusyOp>>({});
  const [drafts, setDrafts] = useState<Record<string, DecisionDraft>>({});
  const rowRefs = useRef(new Map<string, HTMLButtonElement>());
  const wantFocus = useRef(false);

  const [hold, holdExit] = useHold();
  const everLoaded = useEverLoaded(list.status);
  const items = list.items;
  const live = useMemo(() => items.filter((t) => !leaving.has(t._id)), [items, leaving]);

  // selection: URL first, else the first open row on large screens
  const selected = items.find((t) => t._id === selectedParam) ?? (isDesktop ? live[0] : undefined);
  const selectedId = selected?._id ?? null;
  useEffect(() => {
    if (isDesktop && live.length && selectedParam !== selectedId && selectedId) set({ ticket: selectedId });
  }, [isDesktop, live.length, selectedParam, selectedId, set]);
  // a URL that points outside this page on a small screen is dropped
  useEffect(() => {
    if (!isDesktop && selectedParam && list.status === "ready" && !items.some((t) => t._id === selectedParam)) set({ ticket: null });
  }, [isDesktop, selectedParam, list.status, items, set]);

  // keep the last ticket so the sheet can finish its exit animation
  const lastSelected = useRef<T | undefined>(undefined);
  if (selected) lastSelected.current = selected;

  useEffect(() => {
    if (wantFocus.current && selectedId) {
      wantFocus.current = false;
      rowRefs.current.get(selectedId)?.focus({ preventScroll: false });
    }
  });

  const select = (id: string | null, focus = false) => {
    wantFocus.current = focus;
    setSelectedParam(id);
    set({ ticket: id });
  };

  const onListKey = (e: React.KeyboardEvent) => {
    if (!isDesktop) return;
    const keys = ["ArrowDown", "ArrowUp", "Home", "End"];
    if (!keys.includes(e.key) || live.length === 0) return;
    e.preventDefault();
    const i = live.findIndex((t) => t._id === selectedId);
    const next = e.key === "Home" ? 0 : e.key === "End" ? live.length - 1 : Math.min(live.length - 1, Math.max(0, i + (e.key === "ArrowDown" ? 1 : -1)));
    const id = live[next]._id;
    select(id, true);
    rowRefs.current.get(id)?.scrollIntoView({ block: "nearest" });
  };

  const patchItem = useCallback(
    (id: string, patch: Partial<T>) => list.setItems((its) => its.map((t) => (t._id === id ? { ...t, ...patch } : t))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [list.setItems],
  );

  const settle = (id: string, patch: Partial<T>) => {
    patchItem(id, patch);
    if (tab !== "open" || ticketNumber !== undefined) {
      refreshCounts();
      return;
    }
    setCounts((c) => ({ open: Math.max(0, (c.open ?? 1) - 1), reviewed: (c.reviewed ?? 0) + 1 }));
    setLeaving((s) => new Set(s).add(id));
    setTimeout(() => {
      // pick the next open ticket before the row goes
      const idx = items.findIndex((t) => t._id === id);
      const remaining = items.filter((t) => t._id !== id && !leavingRef.current.has(t._id));
      const next = remaining[Math.min(idx, remaining.length - 1)];
      const wasSelected = selectedRef.current === id;
      holdExit();
      list.setItems((its) => its.filter((t) => t._id !== id));
      setLeaving((s) => {
        const n = new Set(s);
        n.delete(id);
        return n;
      });
      if (wasSelected) {
        if (isDesktopRef.current && next) select(next._id, true);
        else select(null);
      }
      refreshCounts();
    }, LEAVE_MS);
  };
  const leavingRef = useRef(leaving);
  const selectedRef = useRef(selectedId);
  const isDesktopRef = useRef(isDesktop);
  useEffect(() => {
    leavingRef.current = leaving;
    selectedRef.current = selectedId;
    isDesktopRef.current = isDesktop;
  });

  // when a page empties out, step back or refetch
  useEffect(() => {
    if (list.status === "empty" && list.total > 0 && !list.isRefreshing) {
      if (list.page > 0) {
        list.setPage(list.page - 1);
        set({ page: list.page === 1 ? null : String(list.page) });
      } else list.refetch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list.status, list.total]);

  // tickets being processed elsewhere: check back until they settle
  const anyServerProcessing = items.some((t) => t.status === "processing" && !busyMap[t._id]);
  useEffect(() => {
    if (!anyServerProcessing) return;
    const id = setInterval(list.refetch, 6000);
    return () => clearInterval(id);
  }, [anyServerProcessing, list.refetch]);

  const run: DetailContext<T>["run"] = async (ticket, action, call, opts) => {
    const id = ticket._id;
    const original = ticket.status;
    setBusyMap((m) => ({ ...m, [id]: { action, since: Date.now() } }));
    if (opts.showProcessing) patchItem(id, { status: "processing" } as Partial<T>);
    let res: { error?: string; errorMessage?: string };
    try {
      res = await call();
    } catch {
      res = { error: "failed", errorMessage: opts.failure };
    }
    setBusyMap((m) => {
      const n = { ...m };
      delete n[id];
      return n;
    });
    if (res.error) {
      patchItem(id, { status: original } as Partial<T>);
      const msg = res.errorMessage || opts.failure;
      notify.error(msg);
      if (/already|processed|no longer/i.test(msg)) list.refetch();
      return msg;
    }
    notify.success(opts.success);
    settle(id, opts.patch);
    // lets the desk sidebar refresh its pending counts
    window.dispatchEvent(new Event("teacat:desk-changed"));
    return null;
  };

  const emptyDraft = EMPTY_DRAFT;
  const ctxFor = (t: T, layout: "pane" | "sheet"): DetailContext<T> => ({
    layout,
    draft: drafts[t._id] ?? emptyDraft,
    setDraft: (patch) => setDrafts((d) => ({ ...d, [t._id]: { ...(d[t._id] ?? emptyDraft), ...patch } })),
    busy: busyMap[t._id] ?? null,
    run,
    clearSelection: () => select(null),
  });

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const v = term.trim();
    if (!v) {
      setTermError(null);
      set({ q: null, page: null, ticket: null });
      return;
    }
    if (!/^\d+$/.test(v) || Number(v) < 1) {
      setTermError("Enter a ticket number, like 1043.");
      return;
    }
    setTermError(null);
    set({ q: String(Number(v)), page: null, ticket: null });
  };
  const clearSearch = () => {
    setTerm("");
    setTermError(null);
    set({ q: null, page: null, ticket: null });
  };

  const header = (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      {q ? (
        <div className="flex h-11 items-center gap-3 text-sm">
          <span className="text-ink-2">
            Showing ticket <span className="font-semibold tabular-nums text-ink">#{q}</span>, in any state
          </span>
          <Button variant="ghost" size="sm" leftIcon={<XIcon />} onClick={clearSearch}>
            Clear search
          </Button>
        </div>
      ) : (
        <SegmentedControl<QueueTab>
          aria-label={`Show ${noun}`}
          value={tab}
          onValueChange={(v) => set({ tab: v === "open" ? null : v, page: null, ticket: null })}
          options={[
            { value: "open", label: <QueueLabel label="Open" count={counts.open} active={tab === "open"} /> },
            { value: "reviewed", label: <QueueLabel label="Reviewed" count={counts.reviewed} active={tab === "reviewed"} /> },
          ]}
        />
      )}
      <form onSubmit={submitSearch} noValidate className="relative w-full lg:w-72" role="search">
        <label htmlFor="ticket-search" className="sr-only">
          {searchLabel}
        </label>
        <SearchInput
          id="ticket-search"
          inputSize="sm"
          inputMode="numeric"
          placeholder="Ticket number"
          value={term}
          invalid={!!termError}
          aria-describedby={termError ? "ticket-search-error" : undefined}
          onChange={(e) => {
            setTerm(e.target.value);
            if (termError) setTermError(null);
          }}
          onClear={clearSearch}
        />
        {termError && (
          <p id="ticket-search-error" role="alert" className="absolute left-0 top-full z-10 mt-1.5 flex items-center gap-1.5 text-sm text-stamp">
            <WarningCircleIcon aria-hidden weight="fill" className="size-4 shrink-0" />
            {termError}
          </p>
        )}
      </form>
    </div>
  );

  const showSkeleton = list.status === "loading" && !everLoaded;
  const showEmpty = list.status === "empty" && !hold;

  const listCard = (
    <section
      aria-label={`${noun}, ${q ? "search result" : tab}`}
      className={cn("flex min-h-0 flex-col overflow-hidden rounded-card border border-line bg-card lg:max-h-[36rem] [@media(min-height:56rem)]:lg:max-h-none [@media(min-height:56rem)]:lg:h-full", list.isRefreshing && "[&_ul]:opacity-70")}
    >
      {showSkeleton ? (
        <div aria-busy="true" className="flex flex-col">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex flex-col gap-2 border-b border-line px-4 py-3.5 last:border-b-0">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-4 w-8" />
              </div>
              <Skeleton className="h-3.5 w-56" />
            </div>
          ))}
        </div>
      ) : list.status === "error" ? (
        <ErrorState compact title={`We could not load the ${noun}.`} description={list.error ?? undefined} onRetry={list.refetch} retrying={list.isRefreshing} />
      ) : showEmpty ? (
        <div className="p-4">
          {q ? (
            <EmptyState illustration={<Ticket />} title={`No ticket #${q}.`} description="Check the number, or clear the search to see the queue." action={<Button variant="secondary" onClick={clearSearch}>Clear search</Button>} />
          ) : tab === "open" ? (
            <EmptyState illustration={<Ticket />} title={emptyOpen.title} description={emptyOpen.description} />
          ) : (
            <EmptyState illustration={<Ticket />} title="Nothing reviewed yet." description="Decided tickets are kept here." />
          )}
        </div>
      ) : (
        <>
          <ul onKeyDown={onListKey} className="min-h-0 flex-1 overflow-y-auto overscroll-contain transition-opacity duration-(--dur-2)">
            <AnimatePresence initial={false}>
              {items.map((t, idx) => {
                const info = row(t);
                const isSel = t._id === selectedId;
                const isLeaving = leaving.has(t._id);
                const focusable = isSel || (!selectedId && idx === 0);
                return (
                  <motion.li
                    key={t._id}
                    layout="position"
                    initial={false}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: dur[3], ease: ease.out }}
                    className="overflow-hidden border-b border-line last:border-b-0"
                  >
                    <button
                      ref={(el) => {
                        if (el) rowRefs.current.set(t._id, el);
                        else rowRefs.current.delete(t._id);
                      }}
                      type="button"
                      aria-current={isSel ? "true" : undefined}
                      tabIndex={focusable ? 0 : -1}
                      onClick={() => select(t._id)}
                      className={cn(
                        "relative flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors duration-(--dur-2) ease-out focus-visible:-outline-offset-2",
                        isSel ? "bg-leaf-soft" : isLeaving ? "bg-leaf-soft/60" : "hover:bg-ink/[.035]",
                      )}
                    >
                      {isSel && <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-leaf" />}
                      <span className="flex items-center gap-2">
                        <span className="text-sm tabular-nums text-ink-3">#{t.ticketNumber}</span>
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{info.type}</span>
                        {(t.status !== "pending" || tab === "reviewed" || q) && <StatusBadge status={t.status} size="sm" />}
                        <Age to={tab === "reviewed" && t.dateReviewed ? t.dateReviewed : t.createdAt} className="min-w-8 shrink-0 text-right text-xs text-ink-3" />
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="min-w-0 flex-1 truncate font-reading text-xs text-ink-2">{info.subject}</span>
                        {info.who && <span className="max-w-[45%] shrink-0 truncate text-xs text-ink-3">{info.who}</span>}
                      </span>
                    </button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line px-3 py-2">
            {list.pageCount <= 1 && (
              <p className="hidden text-xs text-ink-3 lg:block" aria-hidden>
                Up and down arrows move between tickets
              </p>
            )}
            <Pagination
              className="ml-auto"
              page={list.page}
              pageCount={list.pageCount}
              onPageChange={(p) => {
                list.setPage(p);
                set({ page: p === 0 ? null : String(p + 1), ticket: null });
              }}
              disabled={list.isRefreshing}
              siblings={0}
              aria-label={`${noun} pages`}
            />
          </div>
        </>
      )}
    </section>
  );

  const showing = selected ?? lastSelected.current;
  const parts = showing ? detail(showing, ctxFor(showing, isDesktop ? "pane" : "sheet")) : null;

  const detailPane = (
    <section aria-label="Selected ticket" className="hidden min-h-0 overflow-hidden rounded-card border border-line bg-card lg:flex lg:flex-col [@media(min-height:56rem)]:lg:h-full">
      {isDesktop && selected && parts ? (
        <motion.div
          key={selected._id}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: dur[2], ease: ease.out }}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="shrink-0 border-b border-line px-6 pb-4 pt-5">{parts.header}</div>
          <div
            role="region"
            aria-label="Ticket details"
            tabIndex={0}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5 focus-visible:-outline-offset-2"
          >
            {parts.body}
          </div>
          {parts.footer && <div className="sticky bottom-0 z-10 shrink-0 border-t border-line bg-raised px-6 py-4">{parts.footer}</div>}
        </motion.div>
      ) : (
        <div className="flex flex-1 items-center justify-center p-8">
          {list.status === "loading" ? (
            <div aria-busy="true" className="flex w-full max-w-md flex-col gap-4">
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-4 w-full" />
            </div>
          ) : (
            <p className="max-w-xs text-center text-sm text-ink-3">
              {list.status === "empty" ? "There is no ticket to show here." : "Pick a ticket on the left to read it."}
            </p>
          )}
        </div>
      )}
    </section>
  );

  return (
    <div className="flex flex-col gap-4">
      {header}
      <div className="grid gap-6 lg:grid-cols-[minmax(340px,420px)_minmax(0,1fr)] lg:items-start [@media(min-height:56rem)]:lg:h-[calc(100dvh-var(--topbar-h)-17rem)] [@media(min-height:56rem)]:lg:min-h-[26rem] [@media(min-height:56rem)]:lg:items-stretch">
        {listCard}
        {detailPane}
      </div>
      {!isDesktop && parts && (
        <Sheet
          open={!!selected}
          onOpenChange={(o) => {
            if (!o) select(null);
          }}
          side="right"
          width="100vw"
          title={parts.title}
          bodyClassName="py-4"
          footer={parts.footer ? <div className="w-full">{parts.footer}</div> : undefined}
          className="!rounded-none"
        >
          <div className="flex flex-col gap-5">
            {parts.header}
            {parts.body}
          </div>
        </Sheet>
      )}
    </div>
  );
}
