"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Cookies from "universal-cookie";
import { Button } from "@/source/components/ui/Button";
import { cookieConsentCookieName } from "@/source/config";
import { fadeRise } from "@/source/lib/motion";

/** Small card bottom-left (above the tab bar on mobile). Same cookie and lifetime as before. */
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

  return (
    <AnimatePresence>
      {visible && !hidden && (
        <motion.div
          key="cookie"
          role="region"
          aria-label="Cookies"
          {...fadeRise}
          className="surface-lift fixed inset-x-3 bottom-[calc(var(--tabbar-h)+env(safe-area-inset-bottom)+12px)] z-40 flex flex-col gap-3 rounded-card p-4 sm:inset-x-auto sm:left-4 sm:max-w-sm md:bottom-6 md:left-6"
        >
          <p className="text-sm text-ink-2">
            We use cookies to keep you signed in and remember your reading preferences.{" "}
            <Link href="/privacy" className="font-semibold text-leaf underline decoration-leaf/35 underline-offset-4 hover:decoration-leaf">
              Privacy
            </Link>
          </p>
          <div>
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
