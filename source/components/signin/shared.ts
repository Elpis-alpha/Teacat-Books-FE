"use client";
import { useCallback, useEffect, useState } from "react";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const EMAIL_ERROR = "Enter an email address like name@example.com.";
export const OTP_RESEND_SECONDS = 30;

/** Only same-origin paths; never `//host` or `/\host`, never the sign-in pages. */
export function safeNext(next: string | null | undefined) {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/my-books";
  if (next.startsWith("/signin") || next.startsWith("/forgot-password")) return "/my-books";
  return next;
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
