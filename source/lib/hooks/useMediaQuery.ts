"use client";
import { useSyncExternalStore } from "react";

/**
 * `const isDesktop = useMediaQuery("(min-width: 48rem)")`.
 * Returns `serverValue` (default false) during SSR and hydration.
 */
export function useMediaQuery(query: string, serverValue = false): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", cb);
      return () => mql.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}

/** Below Tailwind `md` (768 px): the mobile layout with the tab bar. */
export function useIsMobile() {
  return useMediaQuery("(max-width: 47.99rem)");
}

export function usePrefersReducedMotion() {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}

export default useMediaQuery;
