"use client";
import { CaretRightIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { Book, Button, LoanMeter } from "@/source/components/ui";
import { chapterOwnTitle } from "@/source/lib/chapterTitle";
import { cn } from "@/source/lib/cn";
import { dur, ease, spring } from "@/source/lib/motion";
import { useHomeMine } from "./MineProvider";
import type { ReadingSession } from "./types";

function authorName(a: ReadingSession["book"]["author"]) {
  return a && typeof a === "object" ? (a.name ?? null) : null;
}

function percent(n: number) {
  const v = Math.max(0, Math.min(100, Math.round(n)));
  return `${v}%`;
}

/** Thin reading-progress rule under a compact row. */
function Progress({ value, label, decorative }: { value: number; label: string; decorative?: boolean }) {
  if (decorative)
    return (
      <span aria-hidden className="block h-1 w-full overflow-hidden rounded-full bg-line">
        <span className="block h-full rounded-full bg-leaf" style={{ width: percent(value) }} />
      </span>
    );
  return (
    <span
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
      className="block h-1 w-full overflow-hidden rounded-full bg-line"
    >
      <span className="block h-full rounded-full bg-leaf" style={{ width: percent(value) }} />
    </span>
  );
}

/**
 * "Your desk": the current book one click away. Only for signed-in readers
 * with a loan or a reading session; opens with a height animation once the
 * data arrives (nothing is reserved before).
 */
export function YourDesk() {
  const { status, loan, sessions } = useHomeMine();

  const main: ReadingSession | null =
    sessions[0] ??
    (loan
      ? {
          book: { _id: loan.bookId, title: loan.book.title, mainImage: loan.book.mainImage, author: typeof loan.book.author === "object" ? (loan.book.author as ReadingSession["book"]["author"]) : null },
          access: "borrowed",
          currentChapter: 0,
          totalChapters: 0,
          percentComplete: 0,
          dueAt: loan.dueAt,
        }
      : null);
  const others = sessions.filter((s) => s.book._id !== main?.book._id).slice(0, 3);
  const show = status === "ready" && !!main;
  const isLoan = !!main && !!loan && loan.bookId === main.book._id;
  const started = !!main && main.currentChapter > 0 && main.totalChapters > 0;

  return (
    <AnimatePresence initial={false}>
      {show && main && (
        <motion.section
          key="desk"
          aria-labelledby="desk-title"
          className="overflow-hidden"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1, transition: { height: spring.soft, opacity: { duration: dur[3], ease: ease.out } } }}
          exit={{ height: 0, opacity: 0, transition: { duration: dur[2], ease: ease.in } }}
        >
          <div className="container-page pb-16 md:pb-20">
            <h2 id="desk-title" className="mb-6 font-display text-h2 text-ink">
              Your desk
            </h2>
            <div
              className={cn(
                "grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-card border border-line bg-card",
                others.length > 0 && "lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]",
              )}
            >
              {/* Current book */}
              <div className="flex items-center gap-5 p-5 sm:gap-7 sm:p-7" data-book-hover>
                <Book
                  src={main.book.mainImage}
                  title={main.book.title}
                  author={authorName(main.book.author)}
                  size="md"
                  href={`/read/${main.book._id}`}
                  className="max-sm:w-24!"
                />
                <div className="flex min-w-0 flex-1 flex-col">
                  <h3 className="font-display text-h3 text-ink">
                    <Link
                      href={`/book/${main.book._id}`}
                      className="line-clamp-2 rounded-sm transition-colors duration-(--dur-1) hover:text-leaf"
                    >
                      {main.book.title}
                    </Link>
                  </h3>
                  {authorName(main.book.author) && (
                    <p className="mt-1 text-sm text-ink-2">{authorName(main.book.author)}</p>
                  )}
                  <p className="mt-4 text-sm tabular-nums text-ink-2">
                    {started && main.percentComplete >= 100 ? (
                      "Finished"
                    ) : started ? (
                      <>
                        {chapterOwnTitle(main.chapterTitle) && <>{chapterOwnTitle(main.chapterTitle)}, </>}
                        <strong className="font-semibold text-ink">{percent(main.percentComplete)}</strong> read
                      </>
                    ) : (
                      "Not started yet"
                    )}
                  </p>
                  {isLoan && loan ? (
                    <LoanMeter className="mt-3 max-w-md" borrowedAt={loan.borrowedAt} dueAt={loan.dueAt} />
                  ) : (
                    <div className="mt-3 max-w-md">
                      <Progress value={main.percentComplete} label="Reading progress" />
                    </div>
                  )}
                  <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2">
                    <Button asChild>
                      <Link href={`/read/${main.book._id}`}>{started ? "Continue reading" : "Start reading"}</Link>
                    </Button>
                    {isLoan && (
                      <Button asChild variant="ghost">
                        <Link href="/my-books">Go to My books</Link>
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              {/* Also in progress */}
              {others.length > 0 && (
                <div className="flex flex-col border-t border-line p-5 sm:p-7 lg:border-l lg:border-t-0">
                  <h3 className="text-sm font-semibold text-ink">Also in progress</h3>
                  <ul className="mt-3 flex flex-col">
                    {others.map((s) => (
                      <li key={s.book._id}>
                        <Link
                          href={`/read/${s.book._id}`}
                          data-book-hover
                          className="group -mx-3 flex items-center gap-4 rounded-control px-3 py-2.5 transition-colors duration-(--dur-1) hover:bg-ink/[.04]"
                        >
                          {/* Decorative: the title is the text of this same link. */}
                          <Book src={s.book.mainImage} title={s.book.title} alt="" size="xs" />
                          <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                            <span className="truncate text-sm font-semibold text-ink group-hover:text-leaf">
                              {s.book.title}
                            </span>
                            <span className="flex items-center gap-3">
                              <Progress decorative value={s.percentComplete} label="" />
                              <span className="shrink-0 text-xs tabular-nums text-ink-3">{percent(s.percentComplete)} read</span>
                            </span>
                          </span>
                          <CaretRightIcon aria-hidden className="size-4 shrink-0 text-ink-3 group-hover:text-leaf" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/my-books"
                    className="mt-auto self-start rounded-sm pt-5 text-sm font-semibold text-leaf underline decoration-leaf/35 underline-offset-[5px] transition-colors duration-(--dur-1) hover:decoration-leaf"
                  >
                    Go to My books
                  </Link>
                </div>
              )}
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}

export default YourDesk;
