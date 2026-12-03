"use client";
import { useSyncExternalStore } from "react";

/**
 * Scroll-driven reader state. Written by the scroll handler; read by the bars
 * and panels, so scrolling never re-renders the text.
 */
export type ReaderPosition = {
  /** 0 = title page, -1 = end page, otherwise a chapter number. */
  active: number;
  /** 0–100 inside the active chapter. */
  percent: number;
  /** 0–100 of the whole book, by word count. */
  bookPercent: number;
  /** Bars shown (scroll up, tap, key, top of page...). */
  barsShown: boolean;
};

export type PositionStore = {
  get: () => ReaderPosition;
  set: (patch: Partial<ReaderPosition>) => void;
  subscribe: (l: () => void) => () => void;
};

export function createPositionStore(initial: ReaderPosition): PositionStore {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set: (patch) => {
      let changed = false;
      for (const k in patch) {
        const key = k as keyof ReaderPosition;
        if (patch[key] !== undefined && patch[key] !== state[key]) changed = true;
      }
      if (!changed) return;
      state = { ...state, ...patch };
      listeners.forEach((l) => l());
    },
    subscribe: (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

export function usePosition<T>(store: PositionStore, select: (p: ReaderPosition) => T): T {
  return useSyncExternalStore(
    store.subscribe,
    () => select(store.get()),
    () => select(store.get()),
  );
}
