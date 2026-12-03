"use client";
import { useEffect } from "react";

let locks = 0;
let previous = "";

/**
 * Ref-counted body scroll lock: two overlays can lock and unlock in any order.
 * `scrollbar-gutter: stable` on <html> prevents layout shift.
 * Radix Dialog/Sheet already lock scroll; use this for custom overlays only.
 */
export function useLockBodyScroll(active = true) {
  useEffect(() => {
    if (!active) return;
    if (locks === 0) {
      previous = document.documentElement.style.overflow;
      document.documentElement.style.overflow = "hidden";
    }
    locks++;
    return () => {
      locks--;
      if (locks === 0) document.documentElement.style.overflow = previous;
    };
  }, [active]);
}

export default useLockBodyScroll;
