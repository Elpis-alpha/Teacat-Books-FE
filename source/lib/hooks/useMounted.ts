"use client";
import { useSyncExternalStore } from "react";

const noop = () => () => {};

/**
 * False during SSR and hydration, true afterwards. Use it to render
 * time-dependent text ("3 days left") only on the client, without a
 * hydration mismatch.
 */
export function useMounted(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

export default useMounted;
