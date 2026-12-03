"use client";
import { useEffect, useRef } from "react";

export type HotkeyOptions = {
  /** Require Cmd (mac) or Ctrl (others). */
  mod?: boolean;
  shift?: boolean;
  /** Fire even while typing in an input. Default: only when `mod` is set. */
  allowInInputs?: boolean;
  enabled?: boolean;
};

function isTypingTarget(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    el.isContentEditable === true
  );
}

/**
 * `useHotkey("k", open, { mod: true })` for ⌘K / Ctrl+K.
 * `useHotkey("/", open)` ignores keystrokes typed into fields.
 */
export function useHotkey(
  key: string,
  handler: (e: KeyboardEvent) => void,
  { mod = false, shift = false, allowInInputs, enabled = true }: HotkeyOptions = {},
) {
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });

  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== key.toLowerCase()) return;
      const hasMod = e.metaKey || e.ctrlKey;
      if (mod !== hasMod) return;
      if (shift !== e.shiftKey && key.length > 1) return;
      if (!(allowInInputs ?? mod) && isTypingTarget(e.target)) return;
      e.preventDefault();
      ref.current(e);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [key, mod, shift, allowInInputs, enabled]);
}

export default useHotkey;
