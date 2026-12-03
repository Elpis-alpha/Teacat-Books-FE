"use client";
import { useCallback, useEffect, useState } from "react";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const EMAIL_ERROR = "Enter an email address like name@example.com.";
export const OTP_RESEND_SECONDS = 30;

/**
 * A safe same-origin redirect target. Rejects control characters and
 * backslashes (browsers read "/\t/evil.com" and "/\\evil.com" as other hosts),
 * then resolves the value with URL parsing and requires the same origin.
 * Falls back to /my-books, also for the sign-in pages themselves.
 */
export function safeNext(next: string | null | undefined) {
  const fallback = "/my-books";
  if (!next || /[\x00-\x1f\\]/.test(next)) return fallback;
  try {
    const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost";
    const u = new URL(next, origin);
    if (u.origin !== origin) return fallback;
    const path = u.pathname + u.search + u.hash;
    if (!path.startsWith("/") || path.startsWith("//")) return fallback;
    if (u.pathname.startsWith("/signin") || u.pathname.startsWith("/forgot-password")) return fallback;
    return path;
  } catch {
    return fallback;
  }
}

/** Seconds counting down to 0. `restart()` sets it back. */
export function useCountdown(initial = 0) {
  const [left, setLeft] = useState(initial);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  const restart = useCallback((s = OTP_RESEND_SECONDS) => setLeft(s), []);
  return { left, restart };
}

export const slideVariants = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 24 }),
  center: { opacity: 1, x: 0 },
  exit: (dir: number) => ({ opacity: 0, x: dir * -24 }),
};
