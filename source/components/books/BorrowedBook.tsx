"use client";
import { ArrowUUpLeftIcon, BookOpenIcon, ShoppingBagIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getApiJson, postApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import {
  Badge,
  Book,
  Button,
  ConfirmDialog,
  LoanMeter,
  LoanSlip,
  Skeleton,
  TextSkeleton,
} from "@/source/components/ui";
import { hasStarted, ReadProgress } from "@/source/components/mybooks/ReadProgress";
import type { LoanData } from "@/source/components/mybooks/types";
import { useAppDispatch } from "@/source/store/hooks";
import { setModal } from "@/source/store/slice/UIslice";
import { authorOf, formatDueDate, formatPrice, loanState } from "@/source/lib/format";
import { notify } from "@/source/lib/notify";

const COLLAPSE_AFTER_MS = 1300;

type Props = {
  loan: LoanData;
  /** Called once the RETURNED stamp has been seen; the parent removes the loan. */
  onReturned: () => void;
};

/**
 * The current loan: the book, the reading position, the days left and the
 * loan slip. Returning asks first, then the slip is stamped RETURNED.
 */
const BorrowedBook = ({ loan, onReturned }: Props) => {
  const dispatch = useAppDispatch();
  const { book, copy } = loan;
  // The progress from /book/mine has no chapter title; the table of contents does.
  const [chapterTitle, setChapterTitle] = useState<string | undefined>(undefined);
  const current = loan.progress?.currentChapter;
  useEffect(() => {
    if (!current) return;
    let live = true;
    getApiJson<{ chapters?: { chapterNumber: number; title: string }[] }>(routes.book.toc(book._id)).then((res) => {
      if (!live || res.error) return;
      setChapterTitle(res.chapters?.find((c) => c.chapterNumber === current)?.title);
    });
    return () => {
      live = false;
    };
  }, [book._id, current]);
  const progress = loan.progress ? { ...loan.progress, chapterTitle } : null;
  const author = authorOf(book);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [returnedAt, setReturnedAt] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const dueAt = copy.holdEndDate ?? "";
  const borrowedAt = copy.holdStartDate ?? "";
  const state = returnedAt ? "returned" : dueAt ? loanState(dueAt) : "active";
  const overdue = state === "overdue";

  async function doReturn() {
    const res = await postApiJson<{ overdue?: boolean; bookCopy?: unknown }>(routes.book.return, {
      bookID: book._id,
      copyNumber: copy.copyNumber,
    });
    if (res.error) throw new Error(res.errorMessage || "We could not return this copy. Try again.");
    notify.success(
      res.overdue
        ? "Copy returned. It was past due, so your next borrow is delayed."
        : "Copy returned. Thank you.",
    );
    setReturnedAt(new Date().toISOString());
    timer.current = setTimeout(onReturned, COLLAPSE_AFTER_MS);
  }

  const returned = !!returnedAt;
  const buyPrice = formatPrice(book.price);

  return (
    <article
      aria-label={`On loan: ${book.title}`}
      className="relative overflow-hidden rounded-card border border-line bg-card p-5 shadow-rest md:p-8"
    >
      <div className="grid gap-x-8 gap-y-7 md:grid-cols-[auto_minmax(0,1fr)] lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:gap-x-10">
        <div className="mx-auto w-[148px] md:mx-0 md:w-[220px] md:row-span-2 lg:row-span-1">
          <Book fluid src={book.mainImage} title={book.title} author={author?.name} size="lg" href={`/book/${book._id}`} />
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <h3 className="font-display text-h2 text-ink">
              <Link
                href={`/book/${book._id}`}
                className="rounded-sm transition-colors duration-(--dur-1) hover:text-leaf"
              >
                {book.title}
              </Link>
            </h3>
            {author?.name && (
              <p className="text-body text-ink-2">
                by{" "}
                <Link
                  href={`/profile/${author.id}`}
                  className="rounded-sm underline decoration-line-strong underline-offset-4 transition-colors duration-(--dur-1) hover:text-ink"
                >
                  {author.name}
                </Link>
              </p>
            )}
            {book.withdrawn && (
              <div className="pt-1">
                <Badge tone="neutral">Withdrawn</Badge>
              </div>
            )}
          </div>

          <ReadProgress progress={progress} className="max-w-md" />
          {borrowedAt && dueAt && !returned && (
            <LoanMeter borrowedAt={borrowedAt} dueAt={dueAt} className="max-w-md" />
          )}

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <Button asChild leftIcon={<BookOpenIcon />} disabled={returned}>
                <Link href={`/read/${book._id}`} aria-disabled={returned || undefined}>
                  {hasStarted(progress) ? "Continue reading" : "Start reading"}
                </Link>
              </Button>
              <Button
                variant="secondary"
                leftIcon={<ArrowUUpLeftIcon />}
                onClick={() => setConfirmOpen(true)}
                disabled={returned}
              >
                Return this copy
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-2">
              <span>Want to keep it?</span>
              <Button
                variant="buy"
                size="sm"
                leftIcon={<ShoppingBagIcon />}
                disabled={returned}
                onClick={() =>
                  dispatch(
                    setModal({ active: true, type: "buy-book", data: `${book._id}:${book.helioPayLinkID}` }),
                  )
                }
              >
                Buy for {buyPrice}
              </Button>
            </div>
          </div>
        </div>

        {borrowedAt && dueAt && (
          <div className="flex flex-col items-center gap-3 md:col-start-2 lg:col-start-3 lg:row-start-1 lg:items-end">
            <div className="w-full max-w-[340px] pt-1 max-md:mx-auto md:mx-0 lg:mx-0">
              <LoanSlip
                key={returned ? "returned" : "active"}
                copyNumber={copy.copyNumber}
                totalCopies={book.totalCopies}
                bookTitle={book.title}
                borrowedAt={borrowedAt}
                dueAt={dueAt}
                returnedAt={returnedAt}
                state={state}
                stampOnMount={returned}
              />
            </div>
            <p className="max-w-[340px] text-center text-sm text-ink-3 lg:text-right" aria-live="polite">
              {returned
                ? "Returned. This copy is back on the shelf."
                : `Due back ${formatDueDate(dueAt, { year: true })}`}
            </p>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        tone="primary"
        title="Return this copy?"
        description={
          overdue
            ? `Copy No. ${copy.copyNumber} is past its due date. You can still return it, but it counts as a late return and delays your next borrow.`
            : `Copy No. ${copy.copyNumber} goes back on the shelf for the next reader. You can borrow it again later.`
        }
        confirmLabel="Return this copy"
        loadingLabel="Returning…"
        onConfirm={doReturn}
      />
    </article>
  );
};

export const BorrowedBookSkeleton = () => (
  <div
    aria-busy="true"
    className="grid gap-x-10 gap-y-7 rounded-card border border-line bg-card p-5 shadow-rest md:grid-cols-[auto_1fr] md:p-8 lg:grid-cols-[auto_1fr_auto]"
  >
    <span className="sr-only">Loading your loan</span>
    <Skeleton className="mx-auto aspect-[2/3] w-[148px] rounded-cover md:mx-0 md:w-[220px]" />
    <div className="flex flex-col gap-4">
      <Skeleton className="h-9 w-3/4 max-w-sm rounded-[8px]" />
      <Skeleton shape="text" className="h-4 w-40" />
      <Skeleton className="mt-2 h-1.5 w-full max-w-md rounded-full" />
      <Skeleton className="h-1.5 w-full max-w-md rounded-full" />
      <div className="flex gap-3 pt-2">
        <Skeleton shape="control" className="w-44" />
        <Skeleton shape="control" className="w-40" />
      </div>
    </div>
    <div className="hidden w-[340px] flex-col gap-3 lg:flex">
      <TextSkeleton lines={4} />
      <Skeleton className="h-24 w-full rounded-slip" />
    </div>
  </div>
);

export default BorrowedBook;
