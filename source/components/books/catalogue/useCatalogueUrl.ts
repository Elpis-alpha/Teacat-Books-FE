"use client";
import { useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { defaultSortFor, parseFilters, serializeFilters, VIEW_COOKIE, type Filters, type View } from "./params";

/**
 * Filters read from the URL, and a writer for them.
 *
 * Filter changes `replace` the history entry (Back leaves the catalogue, not
 * the previous filter); page changes `push` (Back goes to the previous page).
 * Writes go through the native History API, which Next 15 mirrors into
 * `useSearchParams`: the UI updates in the same frame, with no server round
 * trip for a state that the client already knows how to fetch.
 */
export function useCatalogueUrl(defaultView: View) {
  const search = useSearchParams();
  const filters = useMemo(() => parseFilters(search), [search]);
  const [savedView, setSavedView] = useState<View>(defaultView);
  const view: View = filters.view ?? savedView;

  const update = useCallback((patch: Partial<Filters>, mode: "replace" | "push" = "replace") => {
    const current = parseFilters(new URLSearchParams(window.location.search));
    const next: Filters = { ...current, ...patch };
    // Anything that changes the result set goes back to the first page.
    if (patch.page === undefined) next.page = 0;
    // Starting or ending a text search swaps the default sort (best match / most reviewed).
    if (patch.q !== undefined && patch.sort === undefined && current.sort === defaultSortFor(current.q)) {
      next.sort = defaultSortFor(next.q);
    }
    const url = `${window.location.pathname}${serializeFilters(next)}`;
    if (url === `${window.location.pathname}${window.location.search}`) return;
    if (mode === "push") window.history.pushState(null, "", url);
    else window.history.replaceState(null, "", url);
  }, []);

  const setView = useCallback(
    (next: View) => {
      document.cookie = `${VIEW_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
      setSavedView(next);
      update({ view: next });
    },
    [update],
  );

  return { filters, view, update, setView };
}
