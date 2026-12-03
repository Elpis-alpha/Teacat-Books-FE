"use client";
import {
  BookmarkSimpleIcon,
  CaretLeftIcon,
  CaretRightIcon,
  CornersInIcon,
  CornersOutIcon,
  ListIcon,
  TextAaIcon,
  XIcon,
} from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, IconButton } from "@/source/components/ui";
import { cn } from "@/source/lib/cn";
import { dur, ease } from "@/source/lib/motion";
import type { ChapterHeading } from "./chapterHtml";
import { usePosition, type PositionStore } from "./positionStore";

type Props = {
  title: string;
  headings: Map<number, ChapterHeading>;
  position: PositionStore;
  /** Panels open: the bars stay. */
  pinned: boolean;
  bookmarks: number[];
  onToggleBookmark: () => void;
  onOpenContents: () => void;
  onToggleSettings: () => void;
  settingsOpen: boolean;
  onPrev: () => void;
  onNext: () => void;
  minutesLeft: (n: number, percent: number) => number;
};

export function useFullscreen() {
  const [supported, setSupported] = useState(false);
  const [on, setOn] = useState(false);
  useEffect(() => {
    setSupported(!!document.fullscreenEnabled && typeof document.documentElement.requestFullscreen === "function");
    const sync = () => setOn(!!document.fullscreenElement);
    sync();
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const toggle = () => {
    if (!supported) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen().catch(() => {});
  };
  return { supported, on, toggle };
}

/** Leave the reader: back to where you came from on this site, else My books. */
function useClose() {
  const router = useRouter();
  return (e: React.MouseEvent) => {
    try {
      const ref = document.referrer ? new URL(document.referrer) : null;
      if (ref && ref.origin === window.location.origin && !ref.pathname.startsWith("/read") && window.history.length > 1) {
        e.preventDefault();
        router.back();
      }
    } catch {
      /* follow the link */
    }
  };
}

export function ReaderChrome({
  title,
  headings,
  position,
  pinned,
  bookmarks,
  onToggleBookmark,
  onOpenContents,
  onToggleSettings,
  settingsOpen,
  onPrev,
  onNext,
  minutesLeft,
}: Props) {
  const active = usePosition(position, (p) => p.active);
  const percent = usePosition(position, (p) => Math.round(p.percent));
  const bookPercent = usePosition(position, (p) => p.bookPercent);
  const barsShown = usePosition(position, (p) => p.barsShown);
  const shown = pinned || barsShown;
  const reduce = useReducedMotion();
  const fullscreen = useFullscreen();
  const onClose = useClose();

  const inChapter = active > 0;
  const bookmarked = inChapter && bookmarks.includes(active);
  const heading = inChapter ? headings.get(active) : undefined;
  const chapterLine =
    active === 0 ? "Title page" : active === -1 ? "The end" : heading ? (heading.label ? `${heading.label}: ${heading.title}` : heading.title) : "";

  const hide = (dir: 1 | -1) =>
    reduce ? { opacity: shown ? 1 : 0 } : { y: shown ? "0%" : `${dir * 100}%`, opacity: 1 };
  const transition = { duration: dur[2], ease: shown ? ease.out : ease.in };

  const pct = Math.round(bookPercent);
  const left = inChapter ? minutesLeft(active, percent) : 0;

  return (
    <>
      <motion.header
        data-reader-chrome
        initial={false}
        animate={hide(-1)}
        transition={transition}
        aria-label="Reader"
        inert={!shown || undefined}
        className="r-bar fixed inset-x-0 top-0 z-50 border-b border-[var(--r-hairline)] font-sans pt-[env(safe-area-inset-top)]"
      >
        <div className="mx-auto flex h-(--r-bar-h) max-w-[90rem] items-center gap-1 px-2 md:gap-2 md:px-4">
          <IconButton label="Contents" icon={<ListIcon />} onClick={onOpenContents} tooltipSide="bottom" />
          <button
            type="button"
            onClick={onOpenContents}
            className="flex min-w-0 flex-1 flex-col rounded-control px-2 py-1 text-left transition-colors duration-(--dur-1) ease-out hover:bg-ink/[.05]"
          >
            <span className="truncate text-xs text-ink-3">{title}</span>
            <span className="truncate text-sm font-semibold text-ink">{chapterLine}</span>
          </button>
          <IconButton
            label={bookmarked ? "Remove bookmark" : "Bookmark this chapter"}
            icon={<BookmarkSimpleIcon weight={bookmarked ? "fill" : "regular"} className={cn(bookmarked && "text-tea")} />}
            onClick={onToggleBookmark}
            disabled={!inChapter}
            aria-pressed={bookmarked}
            tooltipSide="bottom"
          />
          <IconButton
            label="Reading settings"
            icon={<TextAaIcon weight={settingsOpen ? "fill" : "regular"} />}
            onClick={onToggleSettings}
            aria-expanded={settingsOpen}
            tooltipSide="bottom"
          />
          {fullscreen.supported && (
            <IconButton
              label={fullscreen.on ? "Exit full screen" : "Full screen"}
              icon={fullscreen.on ? <CornersInIcon /> : <CornersOutIcon />}
              onClick={fullscreen.toggle}
              tooltipSide="bottom"
              className="max-md:hidden"
            />
          )}
          <IconButton asChild label="Close the book" icon={<XIcon />} tooltipSide="bottom">
            <Link href="/my-books" onClick={onClose}>
              <XIcon />
            </Link>
          </IconButton>
        </div>
      </motion.header>

      {/* Whole-book progress: under the top bar, a hairline at the top when the bars hide. */}
      <div
        aria-hidden
        style={{ transform: shown ? "translateY(var(--r-bar-h))" : "translateY(0)" }}
        className={cn(
          "pointer-events-none fixed inset-x-0 top-[env(safe-area-inset-top)] z-50 h-0.5 bg-[var(--r-hairline)]",
          !reduce && "transition-transform duration-(--dur-2) ease-out",
        )}
      >
        <div
          className="h-full origin-left bg-leaf transition-transform duration-(--dur-2) ease-out"
          style={{ transform: `scaleX(${Math.min(1, Math.max(0, bookPercent / 100))})` }}
        />
      </div>

      <motion.nav
        data-reader-chrome
        aria-label="Chapters"
        initial={false}
        animate={hide(1)}
        transition={transition}
        inert={!shown || undefined}
        className="r-bar fixed inset-x-0 bottom-0 z-50 border-t border-[var(--r-hairline)] font-sans pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto flex h-12 max-w-[90rem] items-center gap-2 px-2 md:h-(--r-bar-h) md:px-4">
          <Button variant="ghost" size="sm" leftIcon={<CaretLeftIcon />} onClick={onPrev} disabled={active === 0} className="shrink-0">
            <span className="max-sm:sr-only">
              Previous<span className="max-md:sr-only"> chapter</span>
            </span>
          </Button>
          <p className="min-w-0 flex-1 truncate text-center text-xs text-ink-2 tabular-nums" aria-live="off">
            <span className="font-semibold text-ink">{pct}%</span>
            {inChapter && left > 0 && (
              <span className="ml-3">
                {left <= 1 ? "less than a minute" : `about ${left} min`} left in chapter
              </span>
            )}
            {active === 0 && <span className="ml-3">Title page</span>}
            {active === -1 && <span className="ml-3">Finished</span>}
          </p>
          <Button
            variant="ghost"
            size="sm"
            rightIcon={<CaretRightIcon />}
            onClick={onNext}
            disabled={active === -1}
            className="shrink-0"
          >
            <span className="max-sm:sr-only">
              Next<span className="max-md:sr-only"> chapter</span>
            </span>
          </Button>
        </div>
      </motion.nav>
    </>
  );
}

export default ReaderChrome;
