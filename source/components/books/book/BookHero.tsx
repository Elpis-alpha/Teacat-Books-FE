"use client";
import { CaretDownIcon } from "@phosphor-icons/react";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Avatar, Badge, Rating, Tag } from "@/source/components/ui";
import { cn } from "@/source/lib/cn";
import { authorOf, pluralize } from "@/source/lib/format";
import { cloudinarySrcSet, cloudinaryUrl } from "@/source/lib/image";
import { dur, ease } from "@/source/lib/motion";
import type { PageBook } from "./types";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** The atmospheric banner: book.coverImage, fading into the page. */
export function Banner({ src }: { src?: string }) {
  const [loaded, setLoaded] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (ref.current?.complete && ref.current.naturalWidth > 0) setLoaded(true);
  }, []);
  return (
    <div
      aria-hidden
      className={cn(
        "relative h-[28vh] min-h-[180px] w-full overflow-hidden md:h-[38vh] md:max-h-[420px] md:min-h-[240px]",
        "[mask-image:linear-gradient(to_bottom,black_45%,transparent)]",
      )}
    >
      {src ? (
        <img
          ref={ref}
          src={cloudinaryUrl(src, { w: 1600, ar: null, crop: "limit" })}
          srcSet={cloudinarySrcSet(src, { w: 1600, ar: null, crop: "limit" })}
          alt=""
          onLoad={() => setLoaded(true)}
          fetchPriority="high"
          decoding="async"
          className={cn(
            "absolute inset-0 size-full object-cover saturate-[.82] transition-opacity duration-(--dur-3) ease-out",
            "dark:brightness-[.72]",
            loaded ? "opacity-100" : "opacity-0",
          )}
        />
      ) : null}
      <div className="absolute inset-0 -z-10 bg-paper-sunk" />
    </div>
  );
}

/** Breadcrumb, title, author, rating, tags and status. */
export function TitleBlock({ book, compact = false }: { book: PageBook; compact?: boolean }) {
  const author = authorOf(book);
  const firstTag = book.tags?.[0];
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-x-1.5 text-sm text-ink-3">
          <li>
            <Link href="/books" className="rounded-sm hover:text-ink hover:underline">
              Browse
            </Link>
          </li>
          {firstTag && (
            <>
              <li aria-hidden>/</li>
              <li>
                <Link
                  href={`/books?tags=${encodeURIComponent(firstTag.slug)}`}
                  className="rounded-sm hover:text-ink hover:underline"
                >
                  {firstTag.title}
                </Link>
              </li>
            </>
          )}
        </ol>
      </nav>
      <h1
        className={cn(
          "font-display text-ink text-balance break-words",
          compact ? "text-h2 md:text-h1" : "text-h1",
        )}
      >
        {book.title}
      </h1>
      {author && author.id ? (
        <Link
          href={`/profile/${author.id}`}
          className="group inline-flex items-center gap-2 self-start rounded-full text-body text-ink-2"
        >
          <Avatar src={author.avatar} name={author.name} size={24} />
          <span>
            by <span className="font-semibold text-ink group-hover:underline">{author.name}</span>
          </span>
        </Link>
      ) : null}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {book.numberOfReviews > 0 ? (
          <a href="#reviews" className="inline-flex items-center gap-2 rounded-sm text-sm text-ink-2 hover:text-ink">
            <Rating value={book.averageRating} size="md" />
            <span className="tabular-nums">
              <strong className="font-semibold text-ink">{book.averageRating.toFixed(1)}</strong>{" "}
              <span className="underline decoration-line-strong underline-offset-4">
                {pluralize(book.numberOfReviews, "rating")}
              </span>
            </span>
          </a>
        ) : (
          <a href="#reviews" className="text-sm text-ink-3 hover:text-ink hover:underline">
            No ratings yet
          </a>
        )}
      </div>
      <TagRow book={book} className={cn("mt-1", compact && "hidden md:flex")} />
    </div>
  );
}

/** Tags row on its own (mobile: under the cover row). */
export function TagRow({ book, className }: { book: PageBook; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-2", className)} aria-label="Shelves">
      <li>
        <Badge tone={book.isCompleted ? "leaf" : "neutral"} size="md" className="h-8 px-3 text-sm">
          {book.isCompleted ? "Completed" : "Ongoing"}
        </Badge>
      </li>
      {book.tags?.map((t) => (
        <li key={t.slug}>
          <Tag title={t.title} slug={t.slug} />
        </li>
      ))}
    </ul>
  );
}

const CLAMP_LINES = 9;

/** The description in Literata, clamped to nine lines with "Read more". */
export function Description({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState<number | null>(null);
  const [clampH, setClampH] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const id = useId();

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const lh = parseFloat(getComputedStyle(el).lineHeight) || 28;
      setClampH(Math.round(lh * CLAMP_LINES));
      setFull(el.scrollHeight);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [text]);

  const overflowing = full !== null && clampH !== null && full > clampH + 4;
  if (!text?.trim()) return null;

  return (
    <div>
      <motion.div
        id={id}
        initial={false}
        animate={{ height: overflowing ? (open ? full! : clampH!) : "auto" }}
        transition={{ duration: dur[3], ease: ease.inOut }}
        className={cn(
          "relative overflow-hidden",
          overflowing && !open && "[mask-image:linear-gradient(to_bottom,black_70%,transparent)]",
        )}
      >
        <div
          ref={ref}
          className="measure-read whitespace-pre-line font-reading text-read text-ink text-pretty"
        >
          {text}
        </div>
      </motion.div>
      {overflowing && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((v) => !v)}
          className="mt-2 inline-flex min-h-11 items-center gap-1 rounded-sm text-sm font-semibold text-leaf hover:underline"
        >
          {open ? "Show less" : "Read more"}
          <CaretDownIcon
            size={14}
            weight="bold"
            className={cn("transition-transform duration-(--dur-2)", open && "rotate-180")}
          />
        </button>
      )}
    </div>
  );
}
