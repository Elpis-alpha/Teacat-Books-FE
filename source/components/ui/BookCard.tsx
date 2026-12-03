"use client";
import { BookmarkSimpleIcon, BooksIcon } from "@phosphor-icons/react";
import { cn } from "@/source/lib/cn";
import { authorOf, formatShortDate } from "@/source/lib/format";
import { Book, BOOK_WIDTHS, type BookSize } from "./Book";
import { CopyMarks } from "./CopyMarks";
import { Price } from "./Price";
import { Rating } from "./Rating";
import { ShelfLedge } from "./Shelf";
import { Tag } from "./Badge";
import { TransitionLink } from "./TransitionLink";

/** The fields BookCard reads. `BookInterface` satisfies it. */
export type BookCardBook = {
  _id: string;
  title: string;
  mainImage?: string;
  author?: string | { _id: string; name?: string; avatar?: string } | null;
  description?: string;
  tags?: { title: string; slug: string }[];
  price?: number;
  totalCopies?: number;
  availableCopies?: number;
  averageRating?: number;
  numberOfReviews?: number;
  isCompleted?: boolean;
};

export type BookCardProps = {
  book: BookCardBook;
  /** "cover": Book + caption (grids, shelves). "row": list view with description and actions. */
  variant?: "cover" | "row";
  /** Ownership: "borrowed" shows "Borrowed, due 17 Dec"; "bought" shows "In your library". */
  mine?: "borrowed" | "bought" | null;
  /**
   * Cover variant: keep the ownership line's height even when this book is not
   * the reader's, so captions in a row stay aligned. Pass it to every card in
   * a list where any card has `mine`.
   */
  reserveOwnership?: boolean;
  /** Due date for the borrowed ribbon. */
  dueAt?: string | Date | null;
  /** When all copies are out: "next due back …". */
  nextDueBack?: string | Date | null;
  /** Cover size (resolution). Default md for cover, sm for row. */
  size?: BookSize;
  /** Cover variant: fill the grid cell width. Default true unless `onShelf`. */
  fluid?: boolean;
  /** Cover variant: draw a shelf ledge segment under the book (inside `<Shelf>`). */
  onShelf?: boolean;
  /** Row variant: buttons on the right (separate focus stops). */
  actions?: React.ReactNode;
  /** Link target. Default `/book/<id>`. */
  href?: string;
  /** Heading level of the title. Default 3. */
  headingLevel?: 2 | 3 | 4;
  /** Hide parts of the caption. */
  hide?: { rating?: boolean; copies?: boolean; price?: boolean; author?: boolean; tags?: boolean };
  priority?: boolean;
  className?: string;
};

function Ownership({
  mine,
  dueAt,
  compact = false,
  className,
}: {
  mine: "borrowed" | "bought";
  dueAt?: string | Date | null;
  /** One line on narrow cover cards: "Due 17 Dec" (screen readers still hear "Borrowed, due …"). */
  compact?: boolean;
  className?: string;
}) {
  return mine === "borrowed" ? (
    <p className={cn("inline-flex items-center gap-1.5 whitespace-nowrap text-xs leading-4 text-leaf", className)}>
      <BookmarkSimpleIcon weight="fill" aria-hidden className="size-3.5 shrink-0" />
      {dueAt && compact ? (
        <span>
          <span className="sr-only">Borrowed, due </span>
          <span aria-hidden>Due </span>
          {formatShortDate(dueAt)}
        </span>
      ) : dueAt ? (
        `Borrowed, due ${formatShortDate(dueAt)}`
      ) : (
        "Borrowed"
      )}
    </p>
  ) : (
    <p className={cn("inline-flex items-center gap-1.5 whitespace-nowrap text-xs leading-4 text-tea-ink", className)}>
      <BooksIcon weight="fill" aria-hidden className="size-3.5 shrink-0" />
      In your library
    </p>
  );
}

/**
 * The standard catalogue item. The whole card is one link (the title);
 * buttons in `actions` are separate focus stops.
 *
 *   <BookCard book={b} mine={mineOf(b._id)} />                      // grid
 *   <BookCard book={b} variant="cover" onShelf />                     // on a <Shelf>
 *   <BookCard book={b} variant="row" actions={<Button size="sm">Borrow</Button>} />
 */
export function BookCard({
  book,
  variant = "cover",
  mine = null,
  reserveOwnership = false,
  dueAt,
  nextDueBack,
  size,
  fluid,
  onShelf = false,
  actions,
  href,
  headingLevel = 3,
  hide = {},
  priority,
  className,
}: BookCardProps) {
  const author = authorOf(book);
  const link = href ?? `/book/${book._id}`;
  const H = `h${headingLevel}` as "h2" | "h3" | "h4";
  const total = book.totalCopies ?? 0;
  const available = book.availableCopies ?? 0;
  const ribbon = mine === "borrowed" ? "leaf" : mine === "bought" ? "tea" : null;

  if (variant === "row") {
    const s = size ?? "sm";
    return (
      <article
        data-vt-scope
        data-book-hover
        className={cn(
          "group relative grid grid-cols-[auto_1fr] gap-x-5 gap-y-4 rounded-card border border-line bg-card p-4 sm:p-5",
          "transition-[border-color,background-color] duration-(--dur-1) ease-out hover:border-line-strong",
          actions && "md:grid-cols-[auto_1fr_auto]",
          className,
        )}
      >
        <Book
          src={book.mainImage}
          title={book.title}
          author={author?.name}
          size={s}
          vtName={`book-${book._id}`}
          vtMode="on-navigate"
          priority={priority}
          ribbon={ribbon}
        />
        <div className="flex min-w-0 flex-col gap-2">
          {mine && <Ownership mine={mine} dueAt={dueAt} />}
          <H className="text-lead font-semibold leading-snug text-ink">
            <TransitionLink
              href={link}
              className="rounded-sm outline-offset-4 after:absolute after:inset-0 after:rounded-card after:content-[''] hover:text-leaf focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-leaf"
            >
              {book.title}
            </TransitionLink>
          </H>
          {!hide.author && author?.name && <p className="-mt-1.5 text-sm text-ink-2">{author.name}</p>}
          {!hide.rating && (
            <Rating value={book.averageRating ?? 0} count={book.numberOfReviews ?? 0} size="sm" />
          )}
          {book.description && (
            <p className="line-clamp-2 font-reading text-sm leading-relaxed text-ink-2">{book.description}</p>
          )}
          {!hide.tags && book.tags && book.tags.length > 0 && (
            <ul className="relative z-10 flex flex-wrap gap-1.5">
              {book.tags.slice(0, 4).map((t) => (
                <li key={t.slug}>
                  <Tag title={t.title} slug={t.slug} size="sm" />
                </li>
              ))}
            </ul>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-x-6 gap-y-2">
            {!hide.copies && <CopyMarks total={total} available={available} nextDueBack={nextDueBack} />}
            {!hide.price && typeof book.price === "number" && <Price amount={book.price} size="sm" />}
          </div>
        </div>
        {actions && (
          <div className="relative z-10 col-span-2 flex flex-wrap items-center gap-2 md:col-span-1 md:flex-col md:items-stretch md:justify-center">
            {actions}
          </div>
        )}
      </article>
    );
  }

  const s = size ?? "md";
  const isFluid = fluid ?? !onShelf;
  return (
    <article
      data-vt-scope
      data-book-hover
      data-shelf-item={onShelf ? "" : undefined}
      className={cn(
        "group relative flex flex-col",
        onShelf && "shrink-0 snap-start",
        className,
      )}
      style={onShelf && !isFluid ? { width: BOOK_WIDTHS[s] } : undefined}
    >
      <div className="flex items-end">
        <Book
          src={book.mainImage}
          title={book.title}
          author={author?.name}
          size={s}
          fluid
          vtName={`book-${book._id}`}
          vtMode="on-navigate"
          priority={priority}
          ribbon={ribbon}
        />
      </div>
      {onShelf ? <ShelfLedge /> : null}
      <div className={cn("flex min-w-0 flex-col gap-1", onShelf ? "pt-3.5" : "pt-4")}>
        {mine ? (
          <Ownership mine={mine} dueAt={dueAt} compact />
        ) : (
          // Same element and height as the ownership line, so this caption lines up with a neighbour's.
          reserveOwnership && <Ownership mine="bought" className="invisible" />
        )}
        {/* Exactly two lines reserved, so titles of one and two lines align in a row. */}
        <H className="line-clamp-2 min-h-[2lh] text-body font-semibold leading-snug text-ink">
          <TransitionLink
            href={link}
            className="rounded-sm after:absolute after:inset-0 after:content-[''] hover:text-leaf focus-visible:outline-none focus-visible:after:rounded-[6px] focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-leaf"
          >
            {book.title}
          </TransitionLink>
        </H>
        {!hide.author && author?.name && <p className="truncate text-sm text-ink-2">{author.name}</p>}
        {!hide.rating &&
          ((book.numberOfReviews ?? 0) > 0 ? (
            <Rating value={book.averageRating ?? 0} count={book.numberOfReviews} size="sm" className="mt-0.5" />
          ) : (
            // Unrated: keep the row's height so cards in a row stay aligned.
            <div aria-hidden className="invisible mt-0.5 flex">
              <Rating value={0} count={1} size="sm" />
            </div>
          ))}
        {(!hide.copies || !hide.price) && (
          <div className="mt-1.5 flex flex-col gap-1.5">
            {!hide.copies && (
              <CopyMarks stacked total={total} available={available} nextDueBack={nextDueBack} />
            )}
            {!hide.price && typeof book.price === "number" && <Price amount={book.price} size="sm" />}
          </div>
        )}
      </div>
    </article>
  );
}

export default BookCard;
