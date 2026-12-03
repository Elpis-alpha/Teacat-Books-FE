"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { getApiJson } from "@/source/api";
import { bookListUrl, resultKey, type CatalogueResult, type Filters, type InitialCatalogue, type View } from "./params";

type Entry = { result: CatalogueResult; at: number };
/** Back and forward show the earlier result set at once; it is revalidated when older than this. */
const FRESH_MS = 20_000;
const cache = new Map<string, Entry>();

function remember(key: string, result: CatalogueResult) {
  cache.set(key, { result, at: Date.now() });
  if (cache.size > 40) cache.delete(cache.keys().next().value as string);
}

export type CatalogueData = {
  /** The result set on screen. While a new one loads this is still the previous one. */
  result: CatalogueResult | null;
  /** True when `result` belongs to an earlier request. */
  isRefreshing: boolean;
  /** Nothing to show yet and a request is running. */
  isLoading: boolean;
  error: string | null;
  retry: () => void;
};

/**
 * Fetches the catalogue for a filter set. Previous results stay on screen
 * while the next ones load; stale responses are dropped.
 */
export function useCatalogueData(filters: Filters, view: View, initial?: InitialCatalogue): CatalogueData {
  const key = resultKey(filters, view);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  const seeded = initial && initial.key === key ? initial : undefined;
  if (seeded?.result && !cache.has(key)) remember(key, seeded.result);

  const [shown, setShown] = useState<{ key: string; result: CatalogueResult } | null>(
    seeded?.result ? { key, result: seeded.result } : null,
  );
  const [failed, setFailed] = useState<{ key: string; message: string } | null>(
    seeded?.error ? { key, message: seeded.error } : null,
  );
  const [version, setVersion] = useState(0);
  const requestId = useRef(0);
  const firstRun = useRef(true);

  useEffect(() => {
    const first = firstRun.current;
    firstRun.current = false;

    const cached = cache.get(key);
    const fresh = cached && Date.now() - cached.at < FRESH_MS;
    if (cached) setShown({ key, result: cached.result });
    if (fresh && version === 0) {
      setFailed((f) => (f && f.key === key ? null : f));
      return;
    }
    // The server already answered this key: nothing to do on first mount.
    if (first && seeded?.result && version === 0) return;

    const id = ++requestId.current;
    const controller = new AbortController();
    setFailed((f) => (f && f.key === key ? null : f));

    (async () => {
      const res = await getApiJson<CatalogueResult>(bookListUrl(filtersRef.current, view));
      if (id !== requestId.current || controller.signal.aborted) return;
      if (res.error || !Array.isArray(res.books)) {
        setFailed({ key, message: res.errorMessage || "We could not load the catalogue." });
        return;
      }
      const result: CatalogueResult = {
        books: res.books,
        count: typeof res.count === "number" ? res.count : res.books.length,
        borrowedBook: res.borrowedBook && !Array.isArray(res.borrowedBook) ? res.borrowedBook : null,
        boughtBooks: res.boughtBooks ?? [],
      };
      remember(key, result);
      setShown({ key, result });
    })();

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);

  const retry = useCallback(() => {
    cache.delete(key);
    setFailed(null);
    setVersion((v) => v + 1);
  }, [key]);

  const error = failed && failed.key === key ? failed.message : null;
  const current = shown && shown.key === key;
  return {
    result: shown?.result ?? null,
    isRefreshing: !current && !error && shown !== null,
    isLoading: shown === null && !error,
    error,
    retry,
  };
}
