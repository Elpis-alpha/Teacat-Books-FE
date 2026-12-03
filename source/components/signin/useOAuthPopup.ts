"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export type OAuthProvider = "google" | "twitter" | "discord";

const POPUP_TIMEOUT_MS = 5 * 60 * 1000;
const POLL_MS = 500;

/** Nonce for the sign-in flow: random bytes plus an expiry (3 minutes). */
export function makeOAuthToken() {
  const bytes = new Uint8Array(82);
  crypto.getRandomValues(bytes);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return `${btoa(bin)}:${Date.now() + 3 * 60 * 1000}`;
}

function openPost(url: string, fields: Record<string, string>): Window | null {
  const width = 800;
  const height = 600;
  const top = Math.max(0, (window.screen.height - height) / 2);
  const left = Math.max(0, (window.screen.width - width) / 2);
  const popup = window.open("", "_blank", `width=${width},height=${height},top=${top},left=${left},resizable=yes,scrollbars=yes`);
  if (!popup) return null;
  const form = document.createElement("form");
  form.method = "POST";
  form.action = url;
  form.target = "_parent";
  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }
  popup.document.body.appendChild(form);
  form.submit();
  return popup;
}

/**
 * One sign-in or link popup at a time. Polls for the popup closing, gives up
 * after five minutes, and cleans up on unmount.
 *
 *   const popup = useOAuthPopup();
 *   const result = popup.start(url, { token }, async () => { ...finish }); // "blocked" | "started" | "busy"
 */
export function useOAuthPopup() {
  const [active, setActive] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeRef = useRef(false);
  const popupRef = useRef<Window | null>(null);

  const stop = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    activeRef.current = false;
    setActive(false);
  }, []);

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
      timer.current = null;
      activeRef.current = false;
    },
    [],
  );

  const start = useCallback(
    (url: string, fields: Record<string, string>, onClosed: (reason: "closed" | "timeout") => void | Promise<void>) => {
      if (activeRef.current) return "busy" as const;
      const handle = openPost(url, fields);
      if (!handle) return "blocked" as const;
      popupRef.current = handle;
      activeRef.current = true;
      setActive(true);
      const startedAt = Date.now();
      timer.current = setInterval(() => {
        const timedOut = Date.now() - startedAt > POPUP_TIMEOUT_MS;
        if (handle.closed || timedOut) {
          if (timedOut && !handle.closed) handle.close();
          if (timer.current) clearInterval(timer.current);
          timer.current = null;
          Promise.resolve(onClosed(timedOut ? "timeout" : "closed")).finally(stop);
        }
      }, POLL_MS);
      return "started" as const;
    },
    [stop],
  );

  return { active, start };
}

export const POPUP_BLOCKED_MESSAGE =
  "Your browser blocked the sign-in window. Allow pop-ups for this site and try again.";
