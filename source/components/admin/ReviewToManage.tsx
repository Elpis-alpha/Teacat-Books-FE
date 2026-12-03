"use client";
import { CheckIcon, XIcon } from "@phosphor-icons/react";
import { motion } from "motion/react";
import Link from "next/link";
import { forwardRef, useEffect, useState } from "react";
import { getApiJson, postApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import { Avatar, Book, Button, Rating, useConfirm } from "@/source/components/ui";
import { cn } from "@/source/lib/cn";
import { formatDate } from "@/source/lib/format";
import { dur, ease } from "@/source/lib/motion";
import { notify } from "@/source/lib/notify";
import type { BookReviewInterface } from "@/source/types/states";

const covers = new Map<string, string | null>();

/** The pending-review list now carries `book.mainImage`; older back ends do not, so fetch the cover once per book. */
function useCover(bookId: string, given?: string) {
  const [src, setSrc] = useState<string | null | undefined>(covers.get(bookId));
  useEffect(() => {
    if (given || !bookId || covers.has(bookId)) return;
    let alive = true;
    getApiJson<{ book?: { mainImage?: string } }>(routes.book.one(bookId)).then((res) => {
      const v = res.error ? null : (res.book?.mainImage ?? null);
      covers.set(bookId, v);
      if (alive) setSrc(v);
    });
    return () => {
      alive = false;
    };
  }, [bookId, given]);
  return given ?? src ?? undefined;
}

type Props = {
  review: BookReviewInterface;
  /** Called once the decision is saved. */
  onDecided: (id: string, approved: boolean) => void;
};

/** One review waiting for moderation. Focus the card and press A to approve or R to reject. */
const ReviewToManage = forwardRef<HTMLLIElement, Props>(function ReviewToManage({ review, onDecided }, ref) {
  const confirm = useConfirm();
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const book = typeof review.book === "string" ? { _id: review.book, title: "Book" } : review.book;
  const user = typeof review.user === "string" ? { _id: review.user, name: "Reader", avatar: "" } : review.user;
  const cover = useCover(book?._id ?? "", (book as { mainImage?: string } | undefined)?.mainImage);

  const decide = async (approve: boolean) => {
    if (busy) return;
    if (!approve) {
      const ok = await confirm({
        title: "Reject this review?",
        description: `${user.name}'s review of “${book?.title}” will not appear on the book page.`,
        confirmLabel: "Reject review",
      });
      if (!ok) return;
    }
    setBusy(approve ? "approve" : "reject");
    setError(null);
    const res = await postApiJson(routes.book.review.process, { reviewID: review._id, approve });
    setBusy(null);
    if (res.error) {
      const msg = res.errorMessage || `We could not ${approve ? "approve" : "reject"} this review.`;
      setError(msg);
      notify.error(msg);
      return;
    }
    notify.success(approve ? "Review approved" : "Review rejected");
    onDecided(review._id, approve);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === "a") {
      e.preventDefault();
      decide(true);
    } else if (k === "r") {
      e.preventDefault();
      decide(false);
    }
  };

  return (
    <motion.li
      ref={ref}
      layout="position"
      initial={false}
      exit={{ height: 0, opacity: 0, marginBottom: 0 }}
      transition={{ duration: dur[3], ease: ease.out }}
      className="-m-1.5 overflow-hidden p-1.5"
    >
      <article
        tabIndex={0}
        onKeyDown={onKeyDown}
        aria-keyshortcuts="A R"
        aria-label={`Review of ${book?.title} by ${user.name}`}
        data-review-card
        className={cn(
          "flex flex-col gap-4 rounded-card border border-line bg-card p-5 sm:flex-row sm:gap-6",
          "transition-colors duration-(--dur-1) ease-out focus-visible:border-leaf focus-visible:outline-offset-2",
        )}
      >
        <div className="flex items-start gap-3 sm:w-44 sm:shrink-0 sm:flex-col">
          <Book src={cover} title={book?.title ?? "Book"} size="xs" tilt={false} />
          <div className="min-w-0">
            <Link href={`/book/${book?._id}`} target="_blank" rel="noreferrer" className="font-display text-base leading-snug text-ink underline-offset-4 hover:underline">
              {book?.title}
            </Link>
          </div>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link href={`/profile/${user._id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-ink underline-offset-4 hover:underline">
              <Avatar src={user.avatar} name={user.name} size={24} />
              {user.name}
            </Link>
            <Rating value={review.stars} size="sm" />
            <time dateTime={review.createdAt} className="text-xs tabular-nums text-ink-3">
              Submitted {formatDate(review.createdAt)}
            </time>
          </div>
          {review.reviewText?.trim() ? (
            <p className="measure-read whitespace-pre-wrap font-reading text-read text-ink">{review.reviewText}</p>
          ) : (
            <p className="text-sm text-ink-3">Stars only. This reader did not write anything.</p>
          )}
          {error && (
            <p role="alert" className="text-sm text-stamp">
              {error}
            </p>
          )}
          <div className="mt-auto flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<XIcon />}
              onClick={() => decide(false)}
              loading={busy === "reject"}
              loadingText="Rejecting…"
              disabled={busy === "approve"}
            >
              Reject
            </Button>
            <Button
              size="sm"
              leftIcon={<CheckIcon />}
              onClick={() => decide(true)}
              loading={busy === "approve"}
              loadingText="Approving…"
              disabled={busy === "reject"}
            >
              Approve
            </Button>
          </div>
        </div>
      </article>
    </motion.li>
  );
});

export default ReviewToManage;
