"use client";
import { motion, useAnimate } from "motion/react";
import { useEffect } from "react";
import { cn } from "@/source/lib/cn";
import { copyNo, formatDate, formatDueDate, isoDate } from "@/source/lib/format";
import { usePrefersReducedMotion } from "@/source/lib/hooks/useMediaQuery";
import { dur, ease, spring } from "@/source/lib/motion";

export type LoanSlipState = "active" | "due-soon" | "overdue" | "returned";

export type LoanSlipProps = {
  copyNumber: number;
  totalCopies?: number;
  borrowedAt: string | Date;
  dueAt: string | Date;
  returnedAt?: string | Date | null;
  bookTitle?: string;
  /** Use `loanState(dueAt)` from lib/format, or "returned". */
  state: LoanSlipState;
  /** Play the stamp landing once on mount (after borrowing). */
  stampOnMount?: boolean;
  /** With `stampOnMount`: wait this many ms before the stamp lands (e.g. after a dialog opens). Default 0. */
  stampDelay?: number;
  /** md: an object on the page (rotated). sm: compact, flat, for lists. Default md. */
  size?: "sm" | "md";
  /** Override the resting tilt. Default: md tilts, sm does not. */
  tilted?: boolean;
  className?: string;
};

const REST_ROTATE = -1.2;

/**
 * A paper loan slip with a stamped due date. Paper and ink colours are the
 * same in both themes (it is a physical slip).
 *
 *   <LoanSlip copyNumber={7} totalCopies={12} borrowedAt={copy.holdStartDate}
 *     dueAt={copy.holdEndDate} state={loanState(copy.holdEndDate)} bookTitle={book.title} />
 *
 * After a borrow: `<LoanSlip … stampOnMount />` plays the stamp once.
 */
export function LoanSlip({
  copyNumber,
  totalCopies,
  borrowedAt,
  dueAt,
  returnedAt,
  bookTitle,
  state,
  stampOnMount = false,
  stampDelay = 0,
  size = "md",
  tilted,
  className,
}: LoanSlipProps) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const reduce = usePrefersReducedMotion();
  const rotate = (tilted ?? size === "md") ? REST_ROTATE : 0;
  const md = size === "md";

  useEffect(() => {
    if (!stampOnMount || !scope.current) return;
    let cancelled = false;
    const run = async () => {
      const stamp = scope.current.querySelector(".js-stamp");
      const ring = scope.current.querySelector(".js-ring");
      if (!stamp) return;
      const delay = Math.max(0, stampDelay) / 1000;
      if (reduce) {
        await animate(stamp, { opacity: [0, 1] }, { duration: 0.15, delay });
        return;
      }
      await animate(
        stamp,
        { scale: [1.9, 1], opacity: [0, 1], rotate: [-14, -5] },
        { duration: 0.18, ease: ease.in, delay },
      );
      if (cancelled) return;
      if (ring) animate(ring, { opacity: [0.35, 0], scale: [1, 1.15], rotate: -5 }, { duration: 0.4, ease: ease.out });
      await animate(scope.current, { y: 3, rotate: rotate - 0.6 }, { duration: 0.06, ease: ease.out });
      if (cancelled) return;
      await animate(scope.current, { y: 0, rotate }, spring.snappy);
    };
    run();
    return () => {
      cancelled = true;
    };
    // Play once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const due = formatDueDate(dueAt, { year: true });
  const dueShort = formatDueDate(dueAt);
  const label =
    `Loan slip${bookTitle ? ` for ${bookTitle}` : ""}: copy number ${copyNumber}` +
    `${totalCopies ? ` of ${totalCopies}` : ""}, borrowed ${formatDate(borrowedAt)}, due back ${due}` +
    (state === "overdue" ? ", overdue" : "") +
    (state === "returned" && returnedAt ? `, returned ${formatDate(returnedAt)}` : "");

  return (
    <motion.div
      ref={scope}
      role="group"
      aria-label={label}
      style={{ rotate }}
      className={cn(
        "slip relative select-none",
        md ? "w-full max-w-[340px]" : "w-full max-w-[280px]",
        className,
      )}
    >
      <div aria-hidden className={cn("relative", md ? "px-5 pb-3.5 pt-4" : "px-4 pb-3 pt-3")}>
        <p className={cn("font-display leading-tight", md ? "text-[15px]" : "text-[13px]")}>
          Teacat lending library
        </p>
        {bookTitle && (
          <p className={cn("mt-1 truncate font-reading italic opacity-80", md ? "text-sm" : "text-xs")}>
            {bookTitle}
          </p>
        )}
        <p className={cn("stamp-text mt-1.5", md ? "text-[12px]" : "text-[11px]")}>
          Copy No. {copyNo(copyNumber)}
          {totalCopies ? ` of ${copyNo(totalCopies)}` : ""}
        </p>
      </div>

      <div
        aria-hidden
        className="relative grid grid-cols-2 border-y"
        style={{ borderColor: "var(--slip-rule)" }}
      >
        <div className={cn("border-r", md ? "px-5 py-3" : "px-4 py-2.5")} style={{ borderColor: "var(--slip-rule)" }}>
          <p className="text-xs opacity-60">Borrowed</p>
          <p className={cn("stamp-text mt-1.5 opacity-60", md ? "text-[13px]" : "text-[11px]")}>
            <time dateTime={isoDate(borrowedAt)}>{formatDate(borrowedAt)}</time>
          </p>
        </div>
        <div className={cn("relative", md ? "px-5 py-3" : "px-4 py-2.5")}>
          <p className="text-xs opacity-60">Due back</p>
          <div className="relative mt-1.5 inline-block">
            {/* ink ring echo */}
            <span
              className="js-ring slip__stamp pointer-events-none absolute inset-0 opacity-0 blur-[1.5px]"
              style={{ transform: "rotate(-5deg)" }}
            />
            <span
              className={cn(
                "js-stamp slip__stamp stamp-text inline-block whitespace-nowrap",
                md ? "px-2 py-[3px] text-[18px] leading-[1.15]" : "px-1.5 py-[2px] text-[14px] leading-[1.15]",
              )}
              // transform (not the CSS rotate property): animate() writes transform, and the two would add up.
              style={{ transform: "rotate(-5deg)", opacity: stampOnMount ? 0 : 1 }}
            >
              <time dateTime={isoDate(dueAt)}>{due}</time>
            </span>
          </div>
        </div>
      </div>

      <div
        aria-hidden
        className={cn(
          "relative flex items-center justify-between gap-3",
          md ? "px-5 py-2.5" : "px-4 py-2",
          // Overdue: room for the second stamp beside the note, not on top of it.
          state === "overdue" ? (md ? "min-h-[2.75rem]" : "min-h-[2.5rem]") : "min-h-[2.25rem]",
        )}
      >
        {state === "returned" ? (
          <span
            className={cn(
              "slip__stamp slip__stamp--green stamp-text inline-block whitespace-nowrap",
              md ? "px-1.5 py-px text-[14px]" : "px-1 text-[11px]",
            )}
            style={{ rotate: "-3deg" }}
          >
            Returned {returnedAt ? formatDate(returnedAt) : ""}
          </span>
        ) : (
          <p className="min-w-0 text-xs opacity-60">Returns itself at the end of <span className="whitespace-nowrap">{dueShort} (UTC).</span></p>
        )}
        {state === "overdue" && (
          // Second stamp, in flow at the right: it can never cover the note or the date.
          <span
            className={cn(
              "slip__stamp stamp-text shrink-0 whitespace-nowrap",
              md ? "px-1.5 py-px text-[15px]" : "px-1 text-[12px]",
            )}
            style={{ rotate: "7deg" }}
          >
            Overdue
          </span>
        )}
      </div>
    </motion.div>
  );
}

/** Duration of the stamp sequence in ms (for chaining UI after it). */
export const STAMP_DURATION_MS = Math.round((0.18 + 0.06 + dur[3]) * 1000);

export default LoanSlip;
