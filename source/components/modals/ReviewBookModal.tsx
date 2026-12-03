"use client";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { postApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import type { PageBook } from "@/source/components/books/book/types";
import { bookCache, loadBook } from "@/source/components/books/book/utils";
import {
  Book,
  Button,
  Callout,
  Field,
  ModalShell,
  RatingInput,
  Textarea,
  useModalSlot,
} from "@/source/components/ui";
import { authorOf } from "@/source/lib/format";
import { fade } from "@/source/lib/motion";
import { useAppDispatch } from "@/source/store/hooks";
import { setHasReviewed } from "@/source/store/slice/UIslice";

const MAX_CHARS = 5000;

export default function ReviewBookModal() {
  const { data: bookId = "", close } = useModalSlot();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [book, setBook] = useState<PageBook | null>(() => bookCache.get(bookId) ?? null);
  const [stars, setStars] = useState(0);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<{ stars?: string; text?: string; form?: string }>({});
  const [done, setDone] = useState<null | "rating" | "review">(null);

  useEffect(() => {
    if (book || !bookId) return;
    let alive = true;
    loadBook(bookId).then((b) => alive && setBook(b));
    return () => {
      alive = false;
    };
  }, [book, bookId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const reviewText = text.trim();
    const next: typeof errors = {};
    if (stars < 1) next.stars = "Choose a rating from one to five stars.";
    if (reviewText.length > MAX_CHARS) next.text = `Keep the review under ${MAX_CHARS.toLocaleString("en-US")} characters.`;
    setErrors(next);
    if (next.stars || next.text) return;

    setBusy(true);
    const res = await postApiJson<{ review: unknown }>(routes.book.review.review, {
      bookID: bookId,
      rating: stars,
      reviewText,
    });
    setBusy(false);
    if (res.error || !res.review) {
      const msg = res.errorMessage || "We could not post your review. Try again.";
      if (/inappropriate/i.test(msg)) setErrors({ text: "The review has words we cannot publish. Reword it and try again." });
      else setErrors({ form: msg });
      return;
    }
    dispatch(setHasReviewed(bookId));
    setDone(reviewText ? "review" : "rating");
    router.refresh();
  };

  const author = book ? authorOf(book) : null;

  return (
    <ModalShell
      title={done ? "Thanks for reviewing" : "Review this book"}
      description={done ? undefined : book ? `${book.title}${author ? `, by ${author.name}` : ""}` : undefined}
      centered={!!done}
      dismissible={!busy}
      footer={
        done ? (
          <Button onClick={close}>Done</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={close} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" form="review-form" loading={busy} loadingText="Posting…">
              Post review
            </Button>
          </>
        )
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <motion.div key="done" {...fade} className="flex flex-col items-center gap-4 pb-2 text-center" role="status">
            {book && <Book src={book.mainImage} title={book.title} author={author?.name} size="sm" />}
            <p className="max-w-[36ch] text-body text-ink-2 text-pretty">
              {done === "review"
                ? "Your review will appear on the book page once a moderator approves it. Your rating counts from then too."
                : "Your rating counts now. You can see it on the book page."}
            </p>
          </motion.div>
        ) : (
          <motion.form key="form" {...fade} id="review-form" onSubmit={submit} noValidate className="flex flex-col gap-6">
            {errors.form && (
              <Callout tone="stamp" role="alert">
                {errors.form}
              </Callout>
            )}
            <div>
              <RatingInput
                value={stars}
                onChange={(v) => {
                  setStars(v);
                  if (errors.stars) setErrors((e) => ({ ...e, stars: undefined }));
                }}
                disabled={busy}
              />
              {errors.stars && (
                <p role="alert" className="mt-1 text-sm text-stamp">
                  {errors.stars}
                </p>
              )}
            </div>
            <Field
              label="Your review"
              optional
              hint="Written reviews appear after a moderator approves them."
              error={errors.text}
              count={{ value: text.length, max: MAX_CHARS }}
            >
              <Textarea
                prose
                rows={5}
                value={text}
                disabled={busy}
                placeholder="What stayed with you?"
                onChange={(e) => {
                  setText(e.target.value);
                  if (errors.text) setErrors((er) => ({ ...er, text: undefined }));
                }}
              />
            </Field>
          </motion.form>
        )}
      </AnimatePresence>
    </ModalShell>
  );
}
