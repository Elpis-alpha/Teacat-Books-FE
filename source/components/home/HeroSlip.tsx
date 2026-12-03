"use client";
import { useEffect, useState } from "react";
import { LoanSlip } from "@/source/components/ui";
import { cn } from "@/source/lib/cn";

/**
 * A preview loan slip whose stamp lands `delay` ms after it mounts. Until then
 * the stamp is hidden; then the slip remounts with `stampOnMount`, so the
 * stamp animation plays from the library component itself.
 */
export function HeroSlip({
  delay,
  copyNumber,
  totalCopies,
  bookTitle,
  borrowedAt,
  dueAt,
}: {
  delay: number;
  copyNumber: number;
  totalCopies: number;
  bookTitle: string;
  borrowedAt: string;
  dueAt: string;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setArmed(true), delay);
    return () => window.clearTimeout(t);
  }, [delay]);

  return (
    <div className={cn(!armed && "[&_.js-stamp]:opacity-0!")}>
      <LoanSlip
        key={armed ? "stamped" : "blank"}
        size="sm"
        tilted={false}
        stampOnMount={armed}
        copyNumber={copyNumber}
        totalCopies={totalCopies}
        bookTitle={bookTitle}
        borrowedAt={borrowedAt}
        dueAt={dueAt}
        state="active"
      />
    </div>
  );
}

export default HeroSlip;
