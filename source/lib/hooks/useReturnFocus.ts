"use client";
import { useCallback, useLayoutEffect, useRef } from "react";

/**
 * Focus return for dialogs opened without a Radix `Trigger` (controlled
 * `open`). Radix's Dialog restores focus to its trigger only, so these would
 * drop focus on <body> when they close. Remember what was focused when `open`
 * turned true, and pass the returned handler as `onCloseAutoFocus`.
 *
 *   const returnFocus = useReturnFocus(open);
 *   <RD.Content onCloseAutoFocus={trigger ? undefined : returnFocus} />
 */
export function useReturnFocus(open: boolean) {
  const opener = useRef<HTMLElement | null>(null);

  // Layout effect: runs before the dialog's focus scope moves focus inside.
  useLayoutEffect(() => {
    if (!open) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body) opener.current = active;
  }, [open]);

  return useCallback((e: Event) => {
    const el = opener.current;
    opener.current = null;
    if (el?.isConnected) {
      e.preventDefault();
      el.focus({ preventScroll: true });
    }
  }, []);
}
