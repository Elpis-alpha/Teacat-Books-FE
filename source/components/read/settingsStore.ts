"use client";
/**
 * Live reading settings, shared by the reader (page), its themed root
 * (layout) and the settings panel (mounted by ModalsContainer, outside the
 * reader tree). Changes apply at once and are written to the cookie 300 ms
 * after the last change.
 *
 * Changes that reflow the text keep the reader's place: `update()` asks the
 * reader to remember the line under the reading line before React renders,
 * and the themed root asks it to restore that line after layout.
 */
import { useSyncExternalStore } from "react";
import { DEFAULT_SETTINGS, saveReaderSettings, type ReaderSettings } from "@/source/helpers/read";

type Listener = () => void;

let current: ReaderSettings | null = null;
const listeners = new Set<Listener>();
let saveTimer: ReturnType<typeof setTimeout> | undefined;

type PlaceKeeper = { capture: () => void; restore: () => void };
let placeKeeper: PlaceKeeper | null = null;
let pendingRestore = false;
let themeSwitchTimer: ReturnType<typeof setTimeout> | undefined;

/** Called by the reader page while it is mounted. */
export function registerPlaceKeeper(k: PlaceKeeper | null) {
  placeKeeper = k;
}

/** Seed from the server-parsed cookie (first render only). */
export function seedReaderSettings(s: ReaderSettings) {
  if (!current) current = s;
}

export function getReaderSettings(): ReaderSettings {
  return current ?? DEFAULT_SETTINGS;
}

const LAYOUT_KEYS: (keyof ReaderSettings)[] = [
  "fontFamily",
  "fontPercentage",
  "lineHeight",
  "paddingPercentage",
  "textAlignment",
];

export function updateReaderSettings(patch: Partial<ReaderSettings> | ((s: ReaderSettings) => ReaderSettings)) {
  const prev = getReaderSettings();
  const next = typeof patch === "function" ? patch(prev) : { ...prev, ...patch };
  if (LAYOUT_KEYS.some((k) => next[k] !== prev[k]) && placeKeeper) {
    placeKeeper.capture();
    pendingRestore = true;
  }
  if (
    next.preset !== prev.preset ||
    next.backgroundColor !== prev.backgroundColor ||
    next.textColor !== prev.textColor
  ) {
    markThemeSwitch();
  }
  current = next;
  listeners.forEach((l) => l());
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => saveReaderSettings(next), 300);
}

/** Cross-fade colours for 300 ms (see the reader section of globals.css). */
function markThemeSwitch() {
  if (typeof document === "undefined") return;
  const root = document.getElementById("reader-root");
  if (!root) return;
  root.classList.add("reader-theme-switching");
  clearTimeout(themeSwitchTimer);
  themeSwitchTimer = setTimeout(() => root.classList.remove("reader-theme-switching"), 320);
}

/** Run by the themed root after a settings change has been laid out. */
export function restorePlaceAfterLayout() {
  if (!pendingRestore) return;
  pendingRestore = false;
  placeKeeper?.restore();
}

function subscribe(l: Listener) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useReaderSettings(serverValue: ReaderSettings): ReaderSettings {
  return useSyncExternalStore(
    subscribe,
    () => current ?? serverValue,
    () => serverValue,
  );
}
