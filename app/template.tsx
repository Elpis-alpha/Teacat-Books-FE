"use client";
import { motion } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ease } from "@/source/lib/motion";
import { isViewTransitionActive } from "@/source/lib/viewTransition";

/** Becomes true after the first client render; the first paint never fades. */
let hydrated = false;

/**
 * True while a Back/Forward navigation is being rendered. The browser (and
 * Next) restore the scroll position for those, so the template must not reset it.
 */
let traversing = false;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    traversing = true;
    // Cleared after the new route has had time to mount.
    window.setTimeout(() => {
      traversing = false;
    }, 1000);
  });
}

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Page enter transition (design system 6.6): opacity and 6 px, 280 ms, on
 * client-side navigations only. Skipped on the first load (so server HTML is
 * visible at once) and while a cover-morph view transition is running.
 *
 * It is also where a pushed navigation to a new path starts at the top of the
 * page (not a query-string change, a hash link, or Back/Forward). Next only
 * resets the scroll when the new page's top is out of view, so a page opened
 * from a slightly scrolled one kept that offset.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const [skip] = useState(() => typeof window === "undefined" || !hydrated || isViewTransitionActive());
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);
  useIsoLayoutEffect(() => {
    const firstLoad = !hydrated;
    hydrated = true;
    const seen = lastPath.current;
    lastPath.current = pathname;
    // First load: the browser owns the scroll. Same path: a re-render, not a navigation.
    if (firstLoad || seen === pathname || traversing || window.location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);
  return (
    <motion.div
      initial={skip ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: ease.out }}
      className="flex w-full flex-1 flex-col"
    >
      {children}
    </motion.div>
  );
}
