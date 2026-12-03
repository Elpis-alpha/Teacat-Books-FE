"use client";
import { formatDistanceStrict } from "date-fns";
import { useEffect, useState } from "react";
import { cn } from "@/source/lib/cn";
import { formatDateTime, isoDate, toDate } from "@/source/lib/format";
import { useMounted } from "@/source/lib/hooks/useMounted";

export type CountdownProps = {
  /** The moment to count to (or from). */
  to: string | number | Date;
  /** Text builder; default "in 3 days" / "3 days ago". */
  format?: (parts: { distance: string; past: boolean; date: Date }) => React.ReactNode;
  /** What to show before mount (SSR). Default: the absolute date. */
  fallback?: React.ReactNode;
  className?: string;
};

/**
 * Live relative time in a `<time>` element (absolute date in `title`),
 * updated every minute, rendered after mount to avoid hydration mismatch.
 *
 *   <Countdown to={lockdownEndsAt} format={({ distance }) => `You can borrow again in ${distance}`} />
 */
export function Countdown({ to, format, fallback, className }: CountdownProps) {
  const mounted = useMounted();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  const date = toDate(to);
  if (!date) return null;
  const past = date.getTime() < now;
  const distance = formatDistanceStrict(date, now);
  return (
    <time dateTime={isoDate(date)} title={formatDateTime(date)} className={cn("tabular-nums", className)}>
      {!mounted
        ? (fallback ?? formatDateTime(date))
        : format
          ? format({ distance, past, date })
          : past
            ? `${distance} ago`
            : `in ${distance}`}
    </time>
  );
}

export default Countdown;
