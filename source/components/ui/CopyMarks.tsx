"use client";
import { motion } from "motion/react";
import { cn } from "@/source/lib/cn";
import { formatDueDate } from "@/source/lib/format";
import { spring } from "@/source/lib/motion";

export type CopyMarksProps = {
  total: number;
  available: number;
  /** sm: 4×14 px marks, md: 6×20 px. Default sm. */
  size?: "sm" | "md";
  /** Show the sentence beside the marks. Default true. */
  showLabel?: boolean;
  /** When all copies are out and you know it: "next due back 17 Dec". */
  nextDueBack?: string | Date | null;
  /** Put the label under the marks instead of beside them. */
  stacked?: boolean;
  /** Short sentence for tight bars: "All out, back 17 Dec". */
  short?: boolean;
  className?: string;
};

const MAX_MARKS = 20;

/** The availability sentence, also used for aria-label. */
export function copySentence(total: number, available: number, nextDueBack?: string | Date | null, short = false) {
  if (total <= 0) return { strong: "No copies", rest: " to borrow", tone: "muted" as const };
  if (available <= 0 && short)
    return {
      strong: "All out",
      // Non-breaking: "back 17 Dec" never splits in a tight bar.
      rest: nextDueBack ? `, back\u00a0${formatDueDate(nextDueBack).replace(" ", "\u00a0")}` : "",
      tone: "stamp" as const,
    };
  if (available <= 0)
    return {
      strong: total === 1 ? "The only copy is out" : `All ${total} out`,
      rest: nextDueBack ? `, next due back ${formatDueDate(nextDueBack)}` : "",
      tone: "stamp" as const,
    };
  if (available === 1) return { strong: "Last copy", rest: " on the shelf", tone: "tea" as const };
  return { strong: `${available} of ${total}`, rest: " on the shelf", tone: "ink" as const };
}

/**
 * Availability as a row of copy marks (spines seen from above) plus a sentence:
 * "4 of 12 on the shelf", "Last copy on the shelf", "All 12 out".
 *
 *   <CopyMarks total={book.totalCopies} available={book.availableCopies} />
 */
export function CopyMarks({
  total,
  available,
  size = "sm",
  showLabel = true,
  nextDueBack,
  stacked = false,
  short = false,
  className,
}: CopyMarksProps) {
  const t = Math.max(0, Math.floor(total || 0));
  const a = Math.max(0, Math.min(t, Math.floor(available || 0)));
  const drawn = Math.min(t, MAX_MARKS);
  let filled = a;
  if (t > MAX_MARKS) {
    filled = Math.round((a / t) * MAX_MARKS);
    if (a > 0) filled = Math.max(1, filled);
    if (a < t) filled = Math.min(MAX_MARKS - 1, filled);
  }
  const extra = t - drawn;
  const s = copySentence(t, a, nextDueBack, short);
  const sentence = `${s.strong}${s.rest}`;

  return (
    <div
      className={cn(
        "flex min-w-0",
        stacked ? "flex-col items-start gap-1.5" : "items-start gap-x-3",
        className,
      )}
      role={showLabel ? undefined : "img"}
      aria-label={showLabel ? undefined : sentence}
    >
      {drawn > 0 && (
        <span aria-hidden className={cn("flex shrink-0 items-end gap-[3px]", !stacked && showLabel && (size === "md" ? "mt-0" : "mt-[3px]"))}>
          {Array.from({ length: drawn }, (_, i) => {
            const on = i < filled;
            return (
              <span
                key={i}
                className={cn(
                  "relative block overflow-hidden rounded-[1px] border-[1.5px]",
                  "transition-[border-color] duration-(--dur-2) ease-out",
                  size === "md" ? "h-5 w-1.5" : "h-3.5 w-1",
                  on ? "border-leaf" : "border-line-strong",
                  size === "sm" && "border-[1.25px]",
                )}
              >
                <motion.span
                  className="absolute inset-0 origin-bottom bg-leaf"
                  initial={false}
                  animate={{ scaleY: on ? 1 : 0 }}
                  transition={spring.snappy}
                />
              </span>
            );
          })}
          {extra > 0 && <span className="ml-1 text-xs tabular-nums text-ink-3">+{extra}</span>}
        </span>
      )}
      {showLabel && (
        <span className="min-w-0 text-sm tabular-nums text-ink-2">
          <strong
            className={cn(
              "font-semibold",
              s.tone === "tea" && "text-tea-ink",
              s.tone === "stamp" && "text-stamp",
              s.tone === "ink" && "text-ink",
              s.tone === "muted" && "text-ink-3",
            )}
          >
            {s.strong}
          </strong>
          <span className={cn(s.tone === "stamp" && "text-stamp")}>{s.rest}</span>
        </span>
      )}
    </div>
  );
}

export default CopyMarks;
