"use client";
import { useEffect, useState } from "react";
import { cn } from "@/source/lib/cn";
import { daysLeft, dueDay, pluralize, toDate, utcDay } from "@/source/lib/format";
import { useMounted } from "@/source/lib/hooks/useMounted";

export type LoanMeterProps = {
  borrowedAt: string | Date;
  dueAt: string | Date;
  /** Show the sentence. Default true. */
  showLabel?: boolean;
  /** Label beside (default) or above the bar. */
  labelPosition?: "side" | "top";
  /** Override "now" (tests, styleguide). */
  now?: Date;
  className?: string;
};

const DAY = 86_400_000;

/**
 * Fourteen segments, one per day of the loan, plus "9 days left" /
 * "Due tomorrow" / "Due today" / "Overdue by 2 days". Renders after mount
 * (time-dependent).
 *
 *   <LoanMeter borrowedAt={copy.holdStartDate} dueAt={copy.holdEndDate} />
 */
export function LoanMeter({
  borrowedAt,
  dueAt,
  showLabel = true,
  labelPosition = "side",
  now: nowProp,
  className,
}: LoanMeterProps) {
  const mounted = useMounted();
  const [tick, setTick] = useState(() => Date.now());
  useEffect(() => {
    if (nowProp) return;
    const id = setInterval(() => setTick(Date.now()), 60_000);
    return () => clearInterval(id);
  }, [nowProp]);

  const start = toDate(borrowedAt);
  const end = toDate(dueAt);
  const now = nowProp ?? new Date(tick);
  // UTC calendar days, like formatDueDate/daysLeft: borrowed 3 Dec, last day
  // 17 Dec = 14 segments, 14 days left on the first day.
  const last = dueDay(end);
  const total = start && last !== null ? Math.max(1, Math.round((last - utcDay(start)) / DAY)) : 14;
  const left = end ? daysLeft(end, now) : 0;
  const overdue = !!end && end.getTime() <= now.getTime();
  const elapsed = start ? Math.max(0, Math.min(total, Math.round((utcDay(now) - utcDay(start)) / DAY))) : 0;
  const soon = !overdue && left <= 3;
  const remainingColor = overdue ? "bg-stamp" : soon ? "bg-tea" : "bg-leaf";

  let strong = "";
  let rest = "";
  if (overdue) strong = `Overdue by ${pluralize(Math.abs(left), "day")}`;
  else if (left === 0) strong = "Due today";
  else if (left === 1) strong = "Due tomorrow";
  else {
    strong = pluralize(left, "day");
    rest = " left";
  }

  const label = showLabel && (
    <p
      className={cn(
        "shrink-0 text-sm tabular-nums",
        overdue ? "text-stamp" : soon ? "text-tea-ink" : "text-ink-2",
      )}
      aria-live="polite"
    >
      {mounted ? (
        <>
          <strong className={cn("font-semibold", !overdue && !soon && "text-ink")}>{strong}</strong>
          {rest}
        </>
      ) : (
        <span className="invisible">00 days left</span>
      )}
    </p>
  );

  return (
    <div
      className={cn(
        "flex min-w-0",
        labelPosition === "top" ? "flex-col gap-2" : "items-center gap-4",
        className,
      )}
    >
      {labelPosition === "top" && label}
      <div
        aria-hidden
        // flex-1 only in a row: in the column layout it would set flex-basis 0
        // on the main (vertical) axis and collapse the bar to zero height.
        className={cn(
          "flex h-1.5 min-w-0 shrink-0 gap-[2px] overflow-hidden rounded-full",
          labelPosition === "top" ? "w-full" : "flex-1",
        )}
      >
        {Array.from({ length: total }, (_, i) => {
          const isElapsed = i < elapsed;
          const isToday = i === elapsed && !overdue;
          return (
            <span
              key={i}
              className={cn(
                "h-full flex-1",
                !mounted && "bg-line",
                mounted && overdue && "bg-stamp",
                mounted && !overdue && isElapsed && "bg-ink-3/55",
                mounted && !overdue && !isElapsed && remainingColor,
                mounted && isToday && "animate-[pulse-once_1.2s_var(--ease-in-out)_1]",
              )}
            />
          );
        })}
      </div>
      {labelPosition === "side" && label}
    </div>
  );
}

export default LoanMeter;
