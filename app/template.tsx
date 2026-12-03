"use client";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { ease } from "@/source/lib/motion";
import { isViewTransitionActive } from "@/source/lib/viewTransition";

/** Becomes true after the first client render; the first paint never fades. */
let hydrated = false;

/**
 * Page enter transition (design system 6.6): opacity and 6 px, 280 ms, on
 * client-side navigations only. Skipped on the first load (so server HTML is
 * visible at once) and while a cover-morph view transition is running.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const [skip] = useState(() => typeof window === "undefined" || !hydrated || isViewTransitionActive());
  useEffect(() => {
    hydrated = true;
  }, []);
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
