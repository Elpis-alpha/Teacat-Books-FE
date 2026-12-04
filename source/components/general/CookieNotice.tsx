"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Cookies from "universal-cookie";
import { Button } from "@/source/components/ui/Button";
import { cookieConsentCookieName } from "@/source/config";
import { cn } from "@/source/lib/cn";
import { fadeRise } from "@/source/lib/motion";

/**
 * Small card bottom-left (above the tab bar on mobile). Same cookie and lifetime as before.
 *
 * On the footer-less sign-in pages the card is compact and sits at the top, over
 * the photograph (the strip above the form on small screens, the right half on
 * large ones), so it never covers the form or the sign-in buttons.
 */
export function CookieNotice() {
  const path = usePathname() || "/";
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let accepted: unknown;
    try {
      accepted = new Cookies().get(cookieConsentCookieName);
    } catch {
      accepted = null;
    }
    if (accepted) return;
    const t = setTimeout(() => setVisible(true), 800);
    return () => clearTimeout(t);
  }, []);

  const accept = () => {
    try {
      new Cookies().set(cookieConsentCookieName, "accepted", { path: "/", maxAge: 60 * 60 * 24 * 365 });
    } catch {
      /* ignore */
    }
    setVisible(false);
  };

  const hidden = path.startsWith("/read");
  const compact = path.startsWith("/signin") || path.startsWith("/forgot-password");

  return (
    <AnimatePresence>
      {visible && !hidden && (
        <motion.div
          key="cookie"
          id="cookie-notice"
          role="region"
          aria-label="Cookies"
          {...fadeRise}
          className={cn(
            "surface-lift fixed inset-x-3 bottom-[calc(var(--tabbar-h)+var(--loanbar-h,0px)+env(safe-area-inset-bottom)+12px)] z-40 flex rounded-card",
            compact
              ? "items-center gap-4 px-4 py-3 sm:inset-x-auto sm:left-4 sm:max-w-md md:left-6 bottom-auto top-[calc(var(--topbar-h)+12px)] lg:left-auto lg:right-6 lg:top-[calc(var(--topbar-h)+16px)]"
              : "flex-col gap-3 p-4 sm:inset-x-auto sm:left-4 sm:max-w-sm md:bottom-[calc(var(--loanbar-h,0px)+24px)] md:left-6",
          )}
        >
          <p className="text-sm text-ink-2">
            We use cookies to keep you signed in and remember your reading preferences.{" "}
            <Link href="/privacy" className="font-semibold text-leaf underline decoration-leaf/35 underline-offset-4 hover:decoration-leaf">
              Privacy
            </Link>
          </p>
          <div className="shrink-0">
            <Button size="sm" onClick={accept}>
              Got it
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default CookieNotice;
