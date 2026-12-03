"use client";
import { CaretDownIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useId, useState } from "react";
import BookCopy from "@/source/components/reusable/BookCopy";
import {
  BookCard,
  type BookCardBook,
  DataList,
  Shelf,
  ShelfControls,
  useShelf,
} from "@/source/components/ui";
import { cn } from "@/source/lib/cn";
import { authorIdOf, authorOf, formatDate, formatNumber, pluralize } from "@/source/lib/format";
import { useMounted } from "@/source/lib/hooks";
import { dur, ease } from "@/source/lib/motion";
import type { PageBook, PageCopy, TocResponse } from "./types";
import { chapterMinutes, readingTime } from "./utils";

export function SectionHeading({ id, children, aside }: { id: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <h2 id={id} className="font-display text-h3 text-ink md:text-[1.625rem] md:leading-[1.2]">
        {children}
      </h2>
      {aside}
    </div>
  );
}

function ShowAll({
  open,
  onToggle,
  controls,
  more,
  less = "Show fewer",
}: {
  open: boolean;
  onToggle: () => void;
  controls: string;
  more: string;
  less?: string;
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={controls}
      onClick={onToggle}
      className="mt-3 inline-flex min-h-11 items-center gap-1 rounded-sm text-sm font-semibold text-leaf hover:underline"
    >
      {open ? less : more}
      <CaretDownIcon size={14} weight="bold" className={cn("transition-transform duration-(--dur-2)", open && "rotate-180")} />
    </button>
  );
}

/** Rows past the first `n` appear and leave with a height animation. */
function Reveal({ open, children }: { open: boolean; children: React.ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: dur[3], ease: ease.inOut }}
          className="overflow-hidden"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function AboutBook({ book, toc }: { book: PageBook; toc: TocResponse | null }) {
  const words = toc?.totalWords || book.wordCount;
  const time = readingTime(words);
  const chapters = toc?.totalChapters ?? book.totalChapters;
  return (
    <section aria-labelledby="about-title">
      <SectionHeading id="about-title">About this book</SectionHeading>
      <DataList
        layout="grid"
        columns={4}
        className="gap-y-6"
        items={[
          {
            label: "Length",
            value: (
              <>
                {formatNumber(words)} words
                {time && <span className="block text-sm text-ink-3">{time} to read</span>}
              </>
            ),
            hidden: !words,
          },
          { label: "Chapters", value: formatNumber(chapters), hidden: !chapters },
          { label: "Published", value: formatDate(book.createdAt), hidden: !book.createdAt },
          {
            label: "Updated",
            value: formatDate(book.epubUpdatedAt),
            hidden: !book.epubUpdatedAt || formatDate(book.epubUpdatedAt) === formatDate(book.createdAt),
          },
          { label: "Status", value: book.isCompleted ? "Completed" : "Ongoing" },
          { label: "Copies", value: pluralize(book.totalCopies, "copy", "copies"), hidden: !book.totalCopies },
          { label: "AI training", value: book.allowsLLM ? "Permitted" : "Not permitted" },
        ]}
      />
    </section>
  );
}

const TOC_FIRST = 8;

export function Contents({ toc, bookId, canRead }: { toc: TocResponse | null; bookId: string; canRead: boolean }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!toc || toc.chapters.length === 0) return null;
  const first = toc.chapters.slice(0, TOC_FIRST);
  const rest = toc.chapters.slice(TOC_FIRST);

  const row = (c: TocResponse["chapters"][number]) => {
    const inner = (
      <>
        <span className="w-7 shrink-0 text-right text-sm tabular-nums text-ink-3">{c.chapterNumber}</span>
        <span className="min-w-0 flex-1 truncate text-body text-ink">{c.title || `Chapter ${c.chapterNumber}`}</span>
        <span className="shrink-0 text-sm tabular-nums text-ink-3">{chapterMinutes(c.wordCount)} min</span>
      </>
    );
    return (
      <li key={c.chapterNumber} className="border-b border-line last:border-b-0">
        {canRead ? (
          <Link
            href={`/read/${bookId}#chapter-${c.chapterNumber}`}
            className="flex min-h-11 items-center gap-4 rounded-sm py-2 transition-colors duration-(--dur-1) hover:bg-paper-sunk/60"
          >
            {inner}
          </Link>
        ) : (
          <div className="flex min-h-11 items-center gap-4 py-2">{inner}</div>
        )}
      </li>
    );
  };

  return (
    <section aria-labelledby="contents-title">
      <SectionHeading id="contents-title">Contents</SectionHeading>
      <ol className="border-y border-line">{first.map(row)}</ol>
      {rest.length > 0 && (
        <>
          <div id={id}>
            <Reveal open={open}>
              <ol start={TOC_FIRST + 1} className="border-b border-line">
                {rest.map(row)}
              </ol>
            </Reveal>
          </div>
          <ShowAll
            open={open}
            onToggle={() => setOpen((v) => !v)}
            controls={id}
            more={`Show all ${toc.chapters.length} chapters`}
          />
        </>
      )}
      {!canRead && (
        <p className="mt-2 text-sm text-ink-3">Borrow or buy the book to open a chapter.</p>
      )}
    </section>
  );
}

const COPIES_FIRST = 12;

export function CopiesList({ copies, book }: { copies: PageCopy[] | null; book: PageBook }) {
  const [open, setOpen] = useState(false);
  const mounted = useMounted();
  const id = useId();
  if (!copies || copies.length === 0) return null;
  const now = mounted ? Date.now() : undefined;
  const first = copies.slice(0, COPIES_FIRST);
  const rest = copies.slice(COPIES_FIRST);
  const grid = "grid grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] justify-items-center gap-x-2 gap-y-6";
  return (
    <section aria-labelledby="copies-title" id="copies" className="scroll-mt-[calc(var(--topbar-h)+1.5rem)]">
      <SectionHeading id="copies-title">Copies</SectionHeading>
      <p className="-mt-3 mb-6 text-sm text-ink-2">
        {pluralize(book.totalCopies, "numbered copy", "numbered copies")}, one reader each. A loan lasts 14 days.
      </p>
      <ul className={grid} aria-label="Copies of this book">
        {first.map((c) => (
          <li key={c._id}>
            <BookCopy copy={c} now={now} />
          </li>
        ))}
      </ul>
      {rest.length > 0 && (
        <>
          <div id={id}>
            <Reveal open={open}>
              <ul className={cn(grid, "pt-6")}>
                {rest.map((c) => (
                  <li key={c._id}>
                    <BookCopy copy={c} now={now} />
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
          <ShowAll open={open} onToggle={() => setOpen((v) => !v)} controls={id} more={`Show all ${copies.length} copies`} />
        </>
      )}
    </section>
  );
}

export function RelatedBooks({ books, book }: { books: BookCardBook[]; book: PageBook }) {
  const shelf = useShelf();
  if (books.length === 0) return null;
  const authorId = authorIdOf(book);
  const sameAuthor = !!authorId && books.every((b) => authorIdOf(b) === authorId);
  const title = sameAuthor ? `More by ${authorOf(book)?.name ?? "this author"}` : "You might also like";
  return (
    <section aria-labelledby="related-title" className="container-page py-16 md:py-24">
      <SectionHeading id="related-title" aside={<ShelfControls controller={shelf} />}>
        {title}
      </SectionHeading>
      <Shelf controller={shelf} label={title}>
        {books.map((b) => (
          <BookCard key={b._id} book={b} onShelf />
        ))}
      </Shelf>
    </section>
  );
}
