"use client";
import { motion } from "motion/react";
import { chapterProgress } from "@/source/lib/chapterTitle";
import { cn } from "@/source/lib/cn";
import { dur, ease } from "@/source/lib/motion";
import type { ReadingProgress } from "./types";

/** "The Bandits’ Boss, 42% read" (the chapter's own title, never the spine index), or "Not started". */
export function progressSentence(progress: ReadingProgress) {
  if (!progress || (progress.percentComplete <= 0 && progress.currentChapter <= 1 && !progress.lastReadAt)) {
    return "Not started";
  }
  const pct = Math.round(progress.percentComplete);
  if (progress.percentComplete <= 0) return "Not started";
  if (pct >= 100) return "Finished";
  return chapterProgress(progress.chapterTitle, progress.percentComplete);
}

export function hasStarted(progress: ReadingProgress) {
  return !!progress && progress.percentComplete > 0;
}

/**
 * A thin reading bar and the sentence under it. The bar fills with a
 * transform so nothing reflows.
 */
export function ReadProgress({
  progress,
  short = false,
  className,
}: {
  progress: ReadingProgress;
  /** Only "42% read" / "Not started" (shelf captions). */
  short?: boolean;
  className?: string;
}) {
  const pct = Math.min(100, Math.max(0, progress?.percentComplete ?? 0));
  const text = short
    ? hasStarted(progress)
      ? pct >= 100
        ? "Finished"
        : `${Math.max(1, Math.round(pct))}% read`
      : "Not started"
    : progressSentence(progress);
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div
        role="progressbar"
        aria-label="Reading progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        className="h-1.5 w-full overflow-hidden rounded-full bg-paper-sunk"
      >
        <motion.span
          className="block h-full origin-left rounded-full bg-leaf"
          style={{ width: "100%" }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: pct / 100 }}
          transition={{ duration: dur[4], ease: ease.out }}
        />
      </div>
      <p className="text-sm text-ink-2 tabular-nums">{text}</p>
    </div>
  );
}
