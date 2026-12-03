"use client";
import { PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion, useAnimate } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Book, CopyMarks, IconButton, OpenBook } from "@/source/components/ui";
import { cn } from "@/source/lib/cn";
import { usePrefersReducedMotion } from "@/source/lib/hooks";
import { dur, ease, spring } from "@/source/lib/motion";
import { HeroSlip } from "./HeroSlip";
import type { DemoDates, HeroBook } from "./types";

/** How long the front book rests before the stack advances. */
const ADVANCE_MS = 6000;
/** First paint: the slip stamps once, half a second after load. */
const FIRST_STAMP_MS = 500;

/**
 * Resting positions, front (0) to back (4). Each book behind is smaller,
 * stands a little higher (further away on the same table), turns its fore-edge
 * away and fades toward the paper. x steps are 22 % of each book's own width.
 */
const SCALE = [1, 0.86, 0.74, 0.64, 0.56];
const TURN = [0, -9, -15, -19, -23];
const DIM = [0, 0.12, 0.26, 0.4, 0.54];
const LEFT = SCALE.reduce<number[]>((acc, s, i) => {
  acc.push(i === 0 ? 0 : acc[i - 1] - 0.22 * s);
  return acc;
}, []);
const RISE = SCALE.map((s) => -(1 - s) * 0.14);

function rest(p: number) {
  return { x: `${LEFT[p] * 100}%`, y: `${RISE[p] * 100}%`, scale: SCALE[p] };
}
const zOf = (p: number) => 20 - p;

function StackItem({
  book,
  position,
  onSelect,
}: {
  book: HeroBook;
  position: number;
  onSelect: () => void;
}) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const [initial] = useState(position);
  const prev = useRef(position);
  const run = useRef(0);

  useEffect(() => {
    const from = prev.current;
    prev.current = position;
    if (from === position) return;
    const el = scope.current;
    if (!el) return;
    const token = ++run.current;
    const target = rest(position);

    if (position > from) {
      // Going to the back: slide out to the right and fade, then reappear behind.
      el.style.zIndex = "30";
      (async () => {
        await animate(
          el,
          { x: `${(LEFT[from] + 0.4) * 100}%`, opacity: 0 },
          { duration: dur[4], ease: ease.in },
        );
        if (run.current !== token) return;
        el.style.zIndex = String(zOf(position));
        await animate(el, target, { duration: 0 });
        if (run.current !== token) return;
        await animate(el, { opacity: 1 }, { duration: dur[3], ease: ease.out });
      })();
    } else {
      el.style.zIndex = String(zOf(position));
      animate(el, { ...target, opacity: 1 }, spring.soft);
    }
  }, [position, animate, scope]);

  const front = position === 0;
  return (
    <motion.div
      ref={scope}
      className="absolute bottom-0 left-(--stack-pad) w-(--w) origin-bottom-left"
      style={{ ...rest(initial), zIndex: zOf(initial) }}
      onClick={front ? undefined : onSelect}
      aria-hidden={front ? undefined : true}
    >
      <div
        inert={!front}
        className={cn(
          "transition-[filter,opacity] duration-(--dur-4) ease-(--ease-out)",
          "[filter:brightness(calc(1_+_var(--k)*0.1))_saturate(calc(1_-_var(--k)*0.7))_contrast(calc(1_-_var(--k)*0.45))]",
          "dark:[filter:brightness(calc(1_-_var(--k)*0.85))_saturate(calc(1_-_var(--k)*0.5))]",
          position >= 3 && "max-md:opacity-0",
        )}
        style={{ "--k": DIM[position], "--ry": `${TURN[position]}deg` } as React.CSSProperties}
      >
        <Book
          src={book.mainImage}
          title={book.title}
          author={book.author}
          size="xl"
          fluid
          href={`/book/${book._id}`}
          vtName={`book-${book._id}`}
          vtMode="on-navigate"
          priority={initial < 3}
          className={cn(!front && "[&_.book__body]:[transform:rotateY(var(--ry))]!")}
        />
      </div>
    </motion.div>
  );
}

export function HeroStack({ books, dates }: { books: HeroBook[]; dates: DemoDates }) {
  const n = books.length;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [stamped, setStamped] = useState(false);
  const [announce, setAnnounce] = useState(false);
  const reduce = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    const onVis = () => setTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const running = n > 1 && !paused && !hovered && !focused && onScreen && tabVisible && !reduce;

  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => {
      setStamped(true);
      setActive((a) => (a + 1) % n);
    }, ADVANCE_MS);
    return () => window.clearTimeout(t);
  }, [running, active, n]);

  const select = useCallback((i: number) => {
    setStamped(true);
    setAnnounce(true);
    setActive(i);
  }, []);

  if (n === 0) {
    return (
      <div className="flex items-center justify-center text-ink-3 lg:justify-end" aria-hidden>
        <OpenBook className="h-auto w-64 lg:w-80" />
      </div>
    );
  }

  const book = books[active];
  const slipDelay = stamped ? Math.round((dur[2] + dur[3]) * 1000) : FIRST_STAMP_MS;

  return (
    <div
      ref={rootRef}
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured books"
      className={cn(
        "relative flex flex-col",
        // Front cover width; the stack is measured in it.
        "[--w:12.5rem] xs:[--w:13rem] sm:[--w:15rem] md:[--w:18rem] lg:[--w:14rem] xl:[--w:17rem] min-[87.5rem]:[--w:20rem]",
        // The preview slip: horizontal anchor on the front cover (fraction of --w),
        // its bottom edge above the books' baseline, drawn width, and how far it
        // hangs below the books (phones: it is tucked under the cover's foot).
        "[--slip-a:0.3] [--slip-bottom:-3.75rem] [--slip-vis:13rem] [--slip-hang:4.25rem]",
        "sm:[--slip-a:0.45] sm:[--slip-bottom:calc(var(--w)*0.06)] sm:[--slip-vis:15.5rem] sm:[--slip-hang:0rem]",
        n >= 3 ? "[--stack-pad:calc(var(--w)*0.352)]" : n === 2 ? "[--stack-pad:calc(var(--w)*0.189)]" : "[--stack-pad:0px]",
        n >= 5 && "md:[--stack-pad:calc(var(--w)*0.616)]",
        n === 4 && "md:[--stack-pad:calc(var(--w)*0.493)]",
      )}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
    >
      {/* The stack, resting on the same baseline as the caption column. */}
      <div className="relative mb-(--slip-hang) h-[calc(var(--w)*1.5)] w-[calc(var(--stack-pad)+var(--w)*var(--slip-a)+var(--slip-vis)+0.75rem)]">
        {books.map((b, i) => (
          <StackItem key={b._id} book={b} position={(i - active + n) % n} onSelect={() => select(i)} />
        ))}

        {/* The preview slip tucked against the front book's lower right corner. */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={book._id}
            className="absolute bottom-(--slip-bottom) left-[calc(var(--stack-pad)+var(--w)*var(--slip-a))] z-40 w-[15.5rem] origin-bottom-left max-sm:scale-[.84]"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0, transition: { duration: dur[3], ease: ease.out } }}
            exit={{ opacity: 0, transition: { duration: dur[2], ease: ease.in } }}
          >
            <Link
              href={`/book/${book._id}`}
              tabIndex={-1}
              aria-hidden
              className="block rotate-[4deg] rounded-slip shadow-lift transition-[rotate] duration-(--dur-2) ease-out hover:rotate-[2.5deg]"
            >
              <HeroSlip
                delay={slipDelay}
                copyNumber={book.copyNumber}
                totalCopies={book.totalCopies}
                bookTitle={book.title}
                borrowedAt={dates.today}
                dueAt={dates.inFourteenDays}
              />
            </Link>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Caption under the front book. */}
      <div className="ml-(--stack-pad) mt-10 flex w-[calc(var(--w)*1.05)] max-w-full flex-col gap-5">
        <div aria-live={announce ? "polite" : "off"} className="min-h-[7.5rem]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={book._id}
              className="flex flex-col gap-1"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: dur[2], ease: ease.out } }}
              exit={{ opacity: 0, transition: { duration: dur[1], ease: ease.in } }}
            >
              <p className="font-display text-h3 text-ink">
                <Link
                  href={`/book/${book._id}`}
                  className="line-clamp-2 rounded-sm transition-colors duration-(--dur-1) hover:text-leaf"
                >
                  {book.title}
                </Link>
              </p>
              {book.author && <p className="text-sm text-ink-2">{book.author}</p>}
              <CopyMarks className="mt-2" total={book.totalCopies} available={book.availableCopies} />
            </motion.div>
          </AnimatePresence>
        </div>

        {n > 1 && (
          <div className="-ml-3 flex items-center gap-1">
            <ul className="flex items-center" aria-label="Choose a featured book">
              {books.map((b, i) => (
                <li key={b._id}>
                  <button
                    type="button"
                    aria-label={`Show ${b.title}`}
                    aria-current={i === active ? "true" : undefined}
                    onClick={() => select(i)}
                    className="group relative grid size-11 place-items-center rounded-full md:size-8"
                  >
                    <span
                      className={cn(
                        "block size-2 rounded-full bg-line-strong transition-colors duration-(--dur-1)",
                        i !== active && "group-hover:bg-ink-3",
                      )}
                    />
                    {i === active && (
                      <motion.span
                        layoutId="hero-dot"
                        transition={spring.snappy}
                        className="absolute h-2 w-5 rounded-full bg-leaf"
                      />
                    )}
                  </button>
                </li>
              ))}
            </ul>
            {!reduce && (
              <IconButton
                size="sm"
                round
                className="max-md:size-11"
                label={paused ? "Play the featured books" : "Pause the featured books"}
                icon={paused ? <PlayIcon weight="fill" /> : <PauseIcon weight="fill" />}
                onClick={() => setPaused((v) => !v)}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default HeroStack;
