"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * `hold` is true for `ms` after `trigger()`: keeps a list on screen while its
 * last row plays its exit animation, instead of cutting to the empty state.
 */
export function useHold(ms = 360) {
  const [hold, setHold] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const trigger = useCallback(() => {
    setHold(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setHold(false), ms);
  }, [ms]);
  useEffect(() => () => clearTimeout(timer.current), []);
  return [hold, trigger] as const;
}

/** True once a list has left its first loading state. */
export function useEverLoaded(status: string) {
  const ever = useRef(false);
  if (status !== "loading") ever.current = true;
  return ever.current;
}
