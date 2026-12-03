"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export type PaginatedStatus = "loading" | "ready" | "empty" | "error";

export type PageRequest = {
  /** 0-based page index. */
  page: number;
  /** Page size. */
  limit: number;
  /** `page * limit` (the API contract). */
  skip: number;
};

export type PageResult<T, M = unknown> = {
  items: T[];
  total: number;
  /** Anything else from the response you want to keep (e.g. `mine` data). */
  meta?: M;
};

export type UsePaginatedOptions<T, M = unknown> = {
  /**
   * Loads one page. Throw (or use `unwrap()` from `@/source/api`) on failure;
   * the error message becomes `error`.
   */
  fetcher: (req: PageRequest) => Promise<PageResult<T, M>>;
  pageSize: number;
  /** When any of these change, the list resets to page 0 and refetches. */
  deps?: unknown[];
  /** Start page (e.g. from the URL). Default 0. */
  initialPage?: number;
  /** Set false to wait (e.g. until the user is known). Default true. */
  enabled?: boolean;
};

export type UsePaginatedResult<T, M = unknown> = {
  items: T[];
  total: number;
  page: number;
  pageCount: number;
  setPage: (page: number) => void;
  status: PaginatedStatus;
  /** True while a new page loads with the previous items still shown. */
  isRefreshing: boolean;
  error: string | null;
  meta: M | undefined;
  /** Refetch the current page. */
  refetch: () => void;
  /** Replace items locally (optimistic updates). */
  setItems: (updater: (items: T[]) => T[]) => void;
};

/**
 * Paginated fetching with stale-response protection.
 *
 *   const list = usePaginated({
 *     pageSize: 12,
 *     deps: [sort, query],
 *     fetcher: async ({ limit, skip }) => {
 *       const res = unwrap(await getApiJson<BooksRes>(routes.book.all(limit, skip, sort, null, null, query, null)));
 *       return { items: res.books, total: res.count, meta: res };
 *     },
 *   });
 */
export function usePaginated<T, M = unknown>({
  fetcher,
  pageSize,
  deps = [],
  initialPage = 0,
  enabled = true,
}: UsePaginatedOptions<T, M>): UsePaginatedResult<T, M> {
  const [page, setPageState] = useState(initialPage);
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<{
    items: T[];
    total: number;
    status: PaginatedStatus;
    error: string | null;
    meta: M | undefined;
    isRefreshing: boolean;
  }>({
    items: [],
    total: 0,
    status: "loading",
    error: null,
    meta: undefined,
    isRefreshing: false,
  });

  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const requestId = useRef(0);
  const depsKey = JSON.stringify(deps);
  const lastDepsKey = useRef(depsKey);

  useEffect(() => {
    if (!enabled) return;
    if (lastDepsKey.current !== depsKey) {
      lastDepsKey.current = depsKey;
      if (page !== 0) {
        setPageState(0);
        return;
      }
    }

    const id = ++requestId.current;
    setState((s) => ({
      ...s,
      status: s.items.length > 0 ? s.status : "loading",
      isRefreshing: s.items.length > 0,
      error: null,
    }));

    fetcherRef
      .current({ page, limit: pageSize, skip: page * pageSize })
      .then((res) => {
        if (id !== requestId.current) return;
        const items = Array.isArray(res.items) ? res.items : [];
        setState({
          items,
          total: Number(res.total) || 0,
          status: items.length === 0 ? "empty" : "ready",
          error: null,
          meta: res.meta,
          isRefreshing: false,
        });
      })
      .catch((err: unknown) => {
        if (id !== requestId.current) return;
        setState((s) => ({
          ...s,
          status: "error",
          isRefreshing: false,
          error:
            err instanceof Error
              ? err.message
              : typeof err === "string"
                ? err
                : "Something went wrong.",
        }));
      });
  }, [page, pageSize, depsKey, version, enabled]);

  const setPage = useCallback((p: number) => {
    setPageState(Math.max(0, p));
  }, []);

  const refetch = useCallback(() => setVersion((v) => v + 1), []);

  const setItems = useCallback(
    (updater: (items: T[]) => T[]) =>
      setState((s) => {
        const items = updater(s.items);
        return { ...s, items, status: items.length ? "ready" : "empty" };
      }),
    [],
  );

  return {
    ...state,
    page,
    pageCount: Math.max(1, Math.ceil(state.total / pageSize)),
    setPage,
    refetch,
    setItems,
  };
}

export default usePaginated;
