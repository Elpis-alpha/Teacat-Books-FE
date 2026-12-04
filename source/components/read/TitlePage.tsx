"use client";
import { ListIcon, TextAaIcon } from "@phosphor-icons/react";
import { memo } from "react";
import { Book, Button, LoanMeter } from "@/source/components/ui";
import { useMounted } from "@/source/lib/hooks";
import { copyNo, formatDueDate, formatShortDate, pluralize } from "@/source/lib/format";
import type { ReaderBook, ReaderLoan } from "./types";

type Props = {
  book: ReaderBook;
  author: string | null;
  chapterCount: number;
  totalMinutes: number;
  /** Saved place; null for a new reader. */
  resume: { label: string; bookPercent: number; lastReadAt?: string } | null;
  loan: ReaderLoan | null;
  focusContinue: boolean;
  onContinue: () => void;
  onContents: () => void;
  onSettings: () => void;
};

function readingTime(min: number) {
  if (min < 60) return `about ${pluralize(Math.max(1, Math.round(min)), "minute")}`;
  const h = Math.floor(min / 60);
  const m = Math.round((min - h * 60) / 5) * 5;
  return m ? `about ${h} h ${m} min` : `about ${pluralize(h, "hour")}`;
}

/** Chapter 0: the title page, with Continue (or Start reading). */
function TitlePageImpl({
  book,
  author,
  chapterCount,
  totalMinutes,
  resume,
  loan,
  focusContinue,
  onContinue,
  onContents,
  onSettings,
}: Props) {
  // Dates are formatted in the reader's own time zone, so only after mount (the server's zone differs).
  const mounted = useMounted();
  return (
    <section
      id="title-page"
      data-chapter="0"
      aria-labelledby="reader-book-title"
      className="flex min-h-[100dvh] items-center py-24 md:py-28"
    >
      <div className="mx-auto grid w-full max-w-[60rem] gap-10 px-(--gutter) md:grid-cols-[auto_1fr] md:items-center md:gap-16">
        <div className="hidden md:block">
          <Book src={book.mainImage} title={book.title} author={author} size="lg" priority tilt={false} />
        </div>
        <div className="md:hidden">
          <Book src={book.mainImage} title={book.title} author={author} size="md" priority tilt={false} />
        </div>

        <div className="flex min-w-0 flex-col items-start font-sans">
          <h1 id="reader-book-title" tabIndex={-1} className="font-display text-h1 text-ink outline-none">
            {book.title}
          </h1>
          {author && <p className="mt-3 text-lead text-ink-2">{author}</p>}
          <span className="my-8 block h-px w-16 bg-line-strong" aria-hidden />

          <Button
            size="lg"
            onClick={onContinue}
            autoFocus={focusContinue}
            data-reader-continue
            className="h-auto min-h-12 max-w-full whitespace-normal py-3 text-left leading-snug"
          >
            {resume ? `Continue with ${resume.label}` : "Start reading"}
          </Button>
          <p className="mt-3 text-sm text-ink-3 tabular-nums">
            {resume
              ? `${Math.round(resume.bookPercent)}% read${resume.lastReadAt && mounted ? `, last opened ${formatShortDate(resume.lastReadAt)}` : ""}`
              : `${pluralize(chapterCount, "chapter")}, ${readingTime(totalMinutes)}`}
          </p>

          {loan && (
            <div className="mt-8 w-full max-w-sm">
              <p className="mb-2 text-sm text-ink-2">
                Copy No. {copyNo(loan.copyNumber)}
                {mounted && `, due back ${formatDueDate(loan.dueAt)}`}
              </p>
              <LoanMeter borrowedAt={loan.borrowedAt} dueAt={loan.dueAt} />
            </div>
          )}

          <div className="mt-8 flex flex-wrap gap-2">
            <Button variant="secondary" leftIcon={<ListIcon />} onClick={onContents} data-reader-chrome>
              Contents
            </Button>
            <Button variant="ghost" leftIcon={<TextAaIcon />} onClick={onSettings} data-reader-chrome>
              Reading settings
            </Button>
          </div>

          {book.description && (
            <p className="mt-10 max-w-[38rem] font-reading text-read text-ink-2 line-clamp-6 whitespace-pre-line">
              {book.description}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

export const TitlePage = memo(TitlePageImpl);
export default TitlePage;
