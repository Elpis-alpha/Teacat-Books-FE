"use client";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { cn } from "@/source/lib/cn";
import { IconButton } from "./IconButton";

const GAP_VAR = "--shelf-gap";

const ShelfCtx = createContext<{ mode: "scroll" | "wrap" } | null>(null);

export type ShelfController = {
  ref: React.RefObject<HTMLDivElement | null>;
  canPrev: boolean;
  canNext: boolean;
  prev: () => void;
  next: () => void;
  update: () => void;
};

/**
 * State for a scrolling shelf, so its prev/next buttons can live elsewhere
 * (e.g. in a `Section`'s `actions`).
 *
 *   const shelf = useShelf();
 *   <Section title="New on the shelf" actions={<ShelfControls controller={shelf} />}>
 *     <Shelf controller={shelf} label="New on the shelf">…</Shelf>
 *   </Section>
 */
export function useShelf(): ShelfController {
  const ref = useRef<HTMLDivElement>(null);
  const [canPrev, setPrev] = useState(false);
  const [canNext, setNext] = useState(false);

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setPrev(el.scrollLeft > 4);
    setNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  const page = useCallback((dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const first = el.querySelector<HTMLElement>("[data-shelf-item]");
    const gap = parseFloat(getComputedStyle(el).columnGap) || 24;
    const step = first ? first.offsetWidth + gap : 200;
    const perPage = Math.max(1, Math.floor((el.clientWidth + gap) / step));
    el.scrollBy({ left: dir * perPage * step, behavior: "smooth" });
  }, []);

  return { ref, canPrev, canNext, prev: () => page(-1), next: () => page(1), update };
}

/** Prev/next round buttons for a scrolling shelf. */
export function ShelfControls({ controller, className }: { controller: ShelfController; className?: string }) {
  if (!controller.canPrev && !controller.canNext) return null;
  return (
    <div className={cn("hidden items-center gap-2 md:flex", className)}>
      <IconButton
        variant="secondary"
        round
        size="sm"
        label="Previous books"
        icon={<CaretLeftIcon />}
        onClick={controller.prev}
        disabled={!controller.canPrev}
      />
      <IconButton
        variant="secondary"
        round
        size="sm"
        label="Next books"
        icon={<CaretRightIcon />}
        onClick={controller.next}
        disabled={!controller.canNext}
      />
    </div>
  );
}

export type ShelfProps = {
  children: React.ReactNode;
  /** "scroll": one row, horizontal scroll-snap carousel. "wrap": wrapping rows, each on its own shelf edge. */
  mode?: "scroll" | "wrap";
  /** Accessible name of the region (scroll mode). */
  label?: string;
  /** External controller from `useShelf()`; without one the controls render above the shelf, right-aligned. */
  controller?: ShelfController;
  /** Hide the built-in controls (scroll mode, no controller). */
  hideControls?: boolean;
  /** Horizontal gap between items in px. Default 28 (20 on mobile). */
  gap?: number;
  /** Vertical gap between wrapped rows in px. Default 40. */
  rowGap?: number;
  className?: string;
};

/**
 * Books standing on a shelf edge. Children are `ShelfItem`s or
 * `BookCard variant="cover" onShelf` (they draw their own ledge segment, so
 * wrapped rows each get one).
 *
 *   <Shelf label="Featured">
 *     {books.map((b) => <BookCard key={b._id} book={b} variant="cover" onShelf />)}
 *   </Shelf>
 */
export function Shelf({
  children,
  mode = "scroll",
  label,
  controller,
  hideControls = false,
  gap,
  rowGap = 40,
  className,
}: ShelfProps) {
  const own = useShelf();
  const ctl = controller ?? own;
  const { update } = ctl;

  // Where the books' ledge sits, so the shelf edge can run on past the last book
  // when the row does not fill the width.
  const [ledgeTop, setLedgeTop] = useState<number | null>(null);
  useEffect(() => {
    if (mode !== "scroll") return;
    const el = ctl.ref.current;
    if (!el) return;
    const measure = () => {
      update();
      const ledge = el.querySelector<HTMLElement>("[data-shelf-item] [data-shelf-ledge]");
      const item = ledge?.closest<HTMLElement>("[data-shelf-item]");
      setLedgeTop(ledge && item ? ledge.getBoundingClientRect().top - item.getBoundingClientRect().top : null);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.addEventListener("scroll", update, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, [mode, ctl.ref, update]);

  const style = {
    [GAP_VAR as string]: gap ? `${gap}px` : undefined,
    rowGap: mode === "wrap" ? rowGap : undefined,
  } as React.CSSProperties;

  if (mode === "wrap") {
    return (
      <ShelfCtx.Provider value={{ mode }}>
        <div
          className={cn(
            "shelf flex flex-wrap items-start [--shelf-gap:20px] md:[--shelf-gap:28px] gap-x-(--shelf-gap) px-(--shelf-half)",
            "[--shelf-half:calc(var(--shelf-gap)/2)]",
            className,
          )}
          style={style}
        >
          {children}
        </div>
      </ShelfCtx.Provider>
    );
  }

  return (
    <ShelfCtx.Provider value={{ mode }}>
      <div className={cn("shelf flex flex-col gap-4", className)}>
        {!controller && !hideControls && (ctl.canPrev || ctl.canNext) && (
          <div className="-mt-2 flex justify-end">
            <ShelfControls controller={ctl} />
          </div>
        )}
        <div
          ref={ctl.ref}
          role="region"
          aria-label={label}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.target !== e.currentTarget) return;
            if (e.key === "ArrowRight") {
              e.preventDefault();
              ctl.next();
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              ctl.prev();
            }
          }}
          className={cn(
            "no-scrollbar flex snap-x snap-mandatory items-start overflow-x-auto overscroll-x-contain",
            "[--shelf-gap:20px] md:[--shelf-gap:28px] [--shelf-half:calc(var(--shelf-gap)/2)] gap-x-(--shelf-gap)",
            "-mx-(--shelf-half) scroll-px-(--shelf-half) px-(--shelf-half) pt-5",
            "rounded-[4px] focus-visible:outline-offset-4",
          )}
          style={style}
        >
          {children}
          {/* Takes the free space at the end of a short row and carries the
              shelf edge to the right side (zero width when the row overflows). */}
          <div aria-hidden className="-ml-(--shelf-gap) min-w-0 flex-1" style={{ paddingTop: ledgeTop ?? 0 }}>
            {ledgeTop !== null && <ShelfLedge className="ml-0" />}
          </div>
        </div>
      </div>
    </ShelfCtx.Provider>
  );
}

/**
 * The shelf edge under a book: a 2 px `line-strong` edge and a 10 px
 * `paper-sunk` band with an inner top shadow. It extends half a gap on each
 * side so neighbouring segments join into one shelf.
 */
export function ShelfLedge({ className }: { className?: string }) {
  return (
    <div aria-hidden data-shelf-ledge className={cn("-mx-(--shelf-half)", className)}>
      <div className="h-0.5 bg-line-strong" />
      <div className="shelf__ledge" />
    </div>
  );
}

export type ShelfItemProps = {
  /** Usually a `<Book>`. Bottom-aligned on the ledge. */
  children: React.ReactNode;
  /** Text under the ledge (title, meta). */
  caption?: React.ReactNode;
  /** Item width (CSS length). Default: the child's width. */
  width?: string | number;
  className?: string;
};

/** One book on a shelf, with its ledge segment and an optional caption. */
export function ShelfItem({ children, caption, width, className }: ShelfItemProps) {
  const ctx = useContext(ShelfCtx);
  return (
    <div
      data-shelf-item
      className={cn("flex shrink-0 flex-col", ctx?.mode !== "wrap" && "snap-start", className)}
      style={width !== undefined ? { width } : undefined}
    >
      <div className="flex items-end">{children}</div>
      <ShelfLedge />
      {caption && <div className="pt-3">{caption}</div>}
    </div>
  );
}

export default Shelf;
