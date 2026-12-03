"use client";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/source/lib/cn";
import { cloudinarySrcSet, cloudinaryUrl } from "@/source/lib/image";
import { TransitionLink } from "./TransitionLink";

export type BookSize = "xs" | "sm" | "md" | "lg" | "xl";

/** Cover widths in px; height is always width × 1.5. */
export const BOOK_WIDTHS: Record<BookSize, number> = { xs: 56, sm: 96, md: 148, lg: 220, xl: 320 };

export type BookProps = {
  /** Cover image (Cloudinary URLs are resized; others pass through). */
  src?: string | null;
  title: string;
  author?: string | null;
  /** xs 56, sm 96, md 148, lg 220, xl 320 px wide. Default md. */
  size?: BookSize;
  /**
   * Fill the parent's width instead of the fixed size width (grids). `size`
   * still picks the image resolution.
   */
  fluid?: boolean;
  /** Hover tilt showing the page block. Default true for md and up. */
  tilt?: boolean;
  /** Make the book a link (its accessible name is the title). */
  href?: string;
  /**
   * Text alternative for the cover. Default "Cover of {title}". Pass "" when
   * the cover is purely decorative. Ignored with `href`: the link is named by
   * the title, so the image inside it stays silent.
   */
  alt?: string;
  /**
   * view-transition-name for the cover morph, e.g. `book-<id>`. On the book
   * page use `vtMode="static"` (default). In lists, `BookCard` uses
   * "on-navigate" so the name is applied only to the clicked cover.
   */
  vtName?: string;
  vtMode?: "static" | "on-navigate";
  /** Eager-load (above the fold). */
  priority?: boolean;
  /** Decorative ribbon hanging from the top edge: leaf (borrowed) or tea (bought). */
  ribbon?: "leaf" | "tea" | null;
  className?: string;
};

/** Stable index 0–5 from a title. */
function coverIndex(title: string) {
  let h = 0;
  for (let i = 0; i < title.length; i++) h = (h * 31 + title.charCodeAt(i)) | 0;
  return Math.abs(h) % 6;
}

/**
 * The book as an object: spine crease, sheen, page block on tilt, cast shadow.
 * Without an image (or on error) it renders a typeset cover. Never a broken image.
 *
 *   <Book src={book.mainImage} title={book.title} author={name} size="lg" priority />
 *   <Book src={…} title={…} size="md" href={`/book/${id}`} />
 */
export function Book({
  src,
  title,
  author,
  size = "md",
  fluid = false,
  tilt,
  href,
  alt,
  vtName,
  vtMode = "static",
  priority = false,
  ribbon = null,
  className,
}: BookProps) {
  const w = BOOK_WIDTHS[size];
  const small = size === "xs" || size === "sm";
  const canTilt = (tilt ?? !small) && !small;
  const [status, setStatus] = useState<"loading" | "loaded" | "error">(src ? "loading" : "error");
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setStatus(src ? "loading" : "error");
  }, [src]);

  // A cached image can finish before hydration attaches onLoad.
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete) setStatus(img.naturalWidth > 0 ? "loaded" : "error");
  }, [src]);

  const showTypeset = !src || status === "error";
  // Inside a link the link's own name (the title) already says it; repeating
  // "Cover of …" there would make screen readers announce the title twice.
  const label = href ? "" : (alt ?? `Cover of ${title}`);
  const imgSrc = src ? cloudinaryUrl(src, { w }) : "";

  const body = (
    <div
      className="book__body"
      data-vt-name={vtName}
      data-vt-mode={vtName ? vtMode : undefined}
      style={
        vtName && vtMode === "static"
          ? ({ viewTransitionName: vtName, viewTransitionClass: "book" } as React.CSSProperties)
          : undefined
      }
    >
      <div className="book__face">
        {showTypeset ? (
          <div
            className="book__typeset"
            data-cover={coverIndex(title)}
            {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
          >
            <span className="book__typeset-title">{title}</span>
            {author && <span className="book__typeset-author">{author}</span>}
          </div>
        ) : (
          <img
            ref={imgRef}
            className="book__cover"
            src={imgSrc}
            srcSet={cloudinarySrcSet(src, { w })}
            sizes={fluid ? undefined : `${w}px`}
            width={w}
            height={Math.round(w * 1.5)}
            alt={label}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            decoding="async"
            draggable={false}
            data-loaded={status === "loaded"}
            onLoad={() => setStatus("loaded")}
            onError={() => setStatus("error")}
          />
        )}
      </div>
      {ribbon && (
        <span
          aria-hidden
          className={cn(
            "absolute -top-px right-[14%] z-[3] w-[7%] min-w-[6px] max-w-[14px]",
            ribbon === "leaf" ? "bg-leaf" : "bg-tea",
          )}
          style={{ height: "17%", clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%)" }}
        />
      )}
      {!small && <div className="book__pages" aria-hidden />}
    </div>
  );

  const classes = cn(
    "book",
    `book--${size}`,
    small && "book--small",
    canTilt && "book--tilt",
    fluid ? "w-full" : undefined,
    className,
  );
  const style = fluid ? undefined : { width: w };
  const inner = (
    <>
      <div className="book__shadow" aria-hidden />
      {body}
    </>
  );

  if (href) {
    return (
      <TransitionLink href={href} aria-label={title} className={cn(classes, "rounded-cover")} style={style}>
        {inner}
      </TransitionLink>
    );
  }
  return (
    <div className={classes} style={style}>
      {inner}
    </div>
  );
}

export default Book;
