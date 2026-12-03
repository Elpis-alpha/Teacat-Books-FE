"use client";
import { ArrowUUpLeftIcon, ShoppingBagIcon, StarIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { memo, useEffect, useRef, useState } from "react";
import { getApiJson, postApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import { BookCard, Button, Shelf, ShelfControls, Skeleton, useConfirm, useShelf, type BookCardBook } from "@/source/components/ui";
import { copyNo, formatPrice } from "@/source/lib/format";
import { notify } from "@/source/lib/notify";
import { useAppDispatch, useAppSelector } from "@/source/store/hooks";
import { setModal, updateMyBooks } from "@/source/store/slice/UIslice";
import type { ReaderBook, ReaderLoan } from "./types";

type Props = {
  book: ReaderBook;
  author: string | null;
  access: "borrowed" | "bought" | "other";
  loan: ReaderLoan | null;
  canReview: boolean;
  /** Start fetching related books (the end is near). */
  near: boolean;
  onReturned: () => void;
};

/** After the last chapter: a quiet end page with what to do next. */
function EndPageImpl({ book, author, access, loan, canReview, near, onReturned }: Props) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const confirm = useConfirm();
  const hasReviewed = useAppSelector((s) => s.ui.hasReviewed === book._id);
  const [related, setRelated] = useState<BookCardBook[] | null>(null);
  const requested = useRef(false);
  const shelf = useShelf();

  useEffect(() => {
    if (!near || requested.current) return;
    requested.current = true;
    getApiJson<{ books: BookCardBook[] }>(routes.book.related(book._id, 8)).then((res) => {
      setRelated(res.error ? [] : (res.books ?? []));
    });
  }, [near, book._id]);

  const returnCopy = async () => {
    if (!loan) return;
    const ok = await confirm({
      title: "Return this copy?",
      description: `Copy No. ${copyNo(loan.copyNumber)} goes back on the shelf for the next reader. You keep your place and bookmarks if you borrow it again.`,
      confirmLabel: "Return this copy",
      cancelLabel: "Keep reading",
      tone: "primary",
    });
    if (!ok) return;
    const res = await postApiJson<{ bookCopy: unknown; overdue?: boolean }>(routes.book.return, {
      bookID: book._id,
      copyNumber: loan.copyNumber,
    });
    if (res.error) {
      notify.error(res.errorMessage || "We could not return this copy. Try again.");
      return;
    }
    if (res.overdue) notify.info("Returned late. This counts as an overdue return.");
    else notify.success(`Copy No. ${copyNo(loan.copyNumber)} is back on the shelf.`);
    onReturned();
    dispatch(updateMyBooks());
    router.push("/my-books");
  };

  const buy = () =>
    dispatch(setModal({ active: true, type: "buy-book", data: `${book._id}:${book.helioPayLinkID ?? ""}` }));

  const showBuy = access === "borrowed" && !book.withdrawn && typeof book.price === "number";

  return (
    <section id="the-end" data-chapter="-1" aria-labelledby="reader-end-title" className="font-sans">
      <div className="mx-auto flex w-full max-w-[46rem] flex-col items-start px-(--gutter) pb-28 pt-24 md:pt-32">
        <span className="mb-10 block h-px w-16 bg-line-strong" aria-hidden />
        <h2 id="reader-end-title" className="font-display text-h1 text-ink">
          The end
        </h2>
        <p className="mt-4 text-lead text-ink-2">
          <span className="font-reading italic">{book.title}</span>
          {author ? <> by {author}</> : null}
        </p>

        <div className="mt-10 flex flex-wrap gap-3">
          {access === "borrowed" && loan && (
            <Button size="lg" variant="secondary" leftIcon={<ArrowUUpLeftIcon />} onClick={returnCopy}>
              Return this copy
            </Button>
          )}
          {showBuy && (
            <Button size="lg" variant="buy" leftIcon={<ShoppingBagIcon />} onClick={buy}>
              Buy to keep it, {formatPrice(book.price as number)}
            </Button>
          )}
          {canReview && !hasReviewed && (
            <Button
              size="lg"
              variant={access === "borrowed" ? "secondary" : "primary"}
              leftIcon={<StarIcon />}
              onClick={() => dispatch(setModal({ active: true, type: "review-book", data: book._id }))}
            >
              Rate this book
            </Button>
          )}
        </div>
        {hasReviewed && <p className="mt-4 text-sm text-ink-2">Thank you for your review. It appears once a librarian has read it.</p>}

        <div className="mt-20 w-full">
          <div className="flex items-center justify-between gap-4">
            <h3 className="font-display text-h3 text-ink">More like this</h3>
            <ShelfControls controller={shelf} />
          </div>
          <div className="mt-6">
            {related === null ? (
              <div className="flex gap-6 overflow-hidden" aria-hidden>
                {Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className="flex w-[148px] shrink-0 flex-col gap-3">
                    <Skeleton className="aspect-[2/3] w-full rounded-cover" />
                    <Skeleton shape="text" className="w-4/5" />
                  </div>
                ))}
              </div>
            ) : related.length ? (
              <Shelf controller={shelf} label="More like this">
                {related.map((b) => (
                  <BookCard key={b._id} book={b} onShelf size="md" hide={{ tags: true }} />
                ))}
              </Shelf>
            ) : (
              <p className="text-body text-ink-2">
                Nothing similar on the shelf yet. <Link className="text-leaf underline underline-offset-4" href="/books">Browse the catalogue</Link>
              </p>
            )}
          </div>
        </div>

        <Button asChild variant="link" className="mt-16">
          <Link href="/my-books">Back to my books</Link>
        </Button>
      </div>
    </section>
  );
}

export const EndPage = memo(EndPageImpl);
export default EndPage;
