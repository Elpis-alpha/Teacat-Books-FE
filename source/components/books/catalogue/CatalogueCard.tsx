"use client";
import { BookmarkSimpleIcon, BooksIcon } from "@phosphor-icons/react";
import { authorOf, formatShortDate } from "@/source/lib/format";
import { Book, CopyMarks, Price, Rating, TransitionLink } from "@/source/components/ui";
import type { CatalogueBook } from "./params";

/**
 * Grid item. Same anatomy as `BookCard cover`, but every text block has a
 * fixed slot so a row of cards lines up whatever the titles and counts are:
 *
 *   cover
 *   ownership line   (reserved, empty for most)   h-4
 *   title            two lines, always            2 x leading
 *   author           one line, truncated
 *   rating           stars, or "No reviews yet"
 *   copy marks       marks + sentence
 *   price
 */
export function CatalogueCard({
  book,
  mine,
  dueAt,
  priority,
}: {
  book: CatalogueBook;
  mine: "borrowed" | "bought" | null;
  dueAt?: string | null;
  priority?: boolean;
}) {
  const author = authorOf(book);
  const reviews = book.numberOfReviews ?? 0;
  const ribbon = mine === "borrowed" ? "leaf" : mine === "bought" ? "tea" : null;

  return (
    <article data-vt-scope data-book-hover className="group relative flex h-full flex-col">
      <Book
        src={book.mainImage}
        title={book.title}
        author={author?.name}
        size="md"
        fluid
        vtName={`book-${book._id}`}
        vtMode="on-navigate"
        priority={priority}
        ribbon={ribbon}
      />

      <div className="flex min-w-0 flex-1 flex-col pt-4">
        <p className="flex h-4 items-center gap-1.5 text-xs leading-none">
          {mine === "borrowed" && (
            <span className="inline-flex items-center gap-1.5 text-leaf">
              <BookmarkSimpleIcon weight="fill" aria-hidden className="size-3.5" />
              {dueAt ? `Borrowed, due ${formatShortDate(dueAt)}` : "Borrowed"}
            </span>
          )}
          {mine === "bought" && (
            <span className="inline-flex items-center gap-1.5 text-tea-ink">
              <BooksIcon weight="fill" aria-hidden className="size-3.5" />
              In your library
            </span>
          )}
        </p>

        <h3 className="mt-1 line-clamp-2 min-h-[2.7em] text-body font-semibold leading-[1.35] text-ink">
          <TransitionLink
            href={`/book/${book._id}`}
            className="rounded-sm after:absolute after:inset-0 after:content-[''] hover:text-leaf focus-visible:outline-none focus-visible:after:rounded-[6px] focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-leaf"
          >
            {book.title}
          </TransitionLink>
        </h3>

        <p className="mt-0.5 h-5 truncate text-sm text-ink-2">{author?.name ?? ""}</p>

        <div className="mt-2 flex h-5 items-center">
          {reviews > 0 ? (
            <Rating value={book.averageRating ?? 0} count={reviews} size="sm" />
          ) : (
            <span className="text-xs text-ink-3">No reviews yet</span>
          )}
        </div>

        <div className="mt-auto flex flex-col gap-2 pt-3">
          <CopyMarks stacked total={book.totalCopies ?? 0} available={book.availableCopies ?? 0} />
          {typeof book.price === "number" && <Price amount={book.price} size="sm" />}
        </div>
      </div>
    </article>
  );
}

export default CatalogueCard;
