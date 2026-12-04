"use client";
import { BookOpenTextIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { getApiJson, postApiJson, unwrap } from "@/source/api";
import routes from "@/source/api/routes";
import type { CopiesResponse, PageBook, PageCopy } from "@/source/components/books/book/types";
import { bookCache, loadBook } from "@/source/components/books/book/utils";
import { CopyCaption, CopyToken } from "@/source/components/reusable/BookCopy";
import {
  Book,
  Button,
  Callout,
  ErrorState,
  LoanSlip,
  ModalShell,
  Pagination,
  SegmentedControl,
  Skeleton,
  Tooltip,
  useModalSlot,
} from "@/source/components/ui";
import { useUser } from "@/source/lib/auth";
import { authorOf, copyNo, formatDate, formatDueDate, loanState, toDate } from "@/source/lib/format";
import { usePaginated } from "@/source/lib/hooks";
import { dur, ease, fade, fadeRise } from "@/source/lib/motion";
import { useAppDispatch } from "@/source/store/hooks";
import { updateMyBooks } from "@/source/store/slice/UIslice";

const PAGE_SIZE = 20;
type Tab = "free" | "out";
type Loan = { copyNumber: number; borrowedAt: string; dueAt: string };

/** "Book was just borrowed by another user." and friends: the copy is gone. */
const LOST_RACE = /just borrowed|already borrowed|on cooldown/i;
const HAS_LOAN = /already have a book on loan/i;

function BookLine({ book }: { book: PageBook | null }) {
  if (!book) {
    return (
      <div className="flex items-center gap-4">
        <Skeleton className="h-[84px] w-14 rounded-cover" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton shape="text" className="h-4 w-3/4" />
          <Skeleton shape="text" className="h-3 w-1/2" />
        </div>
      </div>
    );
  }
  const author = authorOf(book);
  return (
    <div className="flex items-center gap-4">
      <Book src={book.mainImage} title={book.title} author={author?.name} size="xs" />
      <div className="min-w-0">
        <p className="font-semibold leading-snug text-ink text-balance">{book.title}</p>
        {author && <p className="mt-0.5 text-sm text-ink-2">by {author.name}</p>}
        <p className="mt-1.5 text-sm text-ink-3">Free for 14 days. It returns itself on the due date.</p>
      </div>
    </div>
  );
}

function TokenSkeletons() {
  return (
    <div aria-busy="true" className="flex flex-wrap gap-3">
      <span className="sr-only">Loading copies</span>
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} className="h-[84px] w-16 rounded-slip" />
      ))}
    </div>
  );
}

/** The success moment: the slip is placed, then stamped. */
function Stamped({ loan, book }: { loan: Loan; book: PageBook | null }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Let the choosing view finish leaving before the paper lands.
    const t = setTimeout(() => setReady(true), 80);
    return () => clearTimeout(t);
  }, []);
  const slip = (stamp: boolean) => (
    <LoanSlip
      copyNumber={loan.copyNumber}
      totalCopies={book?.totalCopies}
      bookTitle={book?.title}
      borrowedAt={loan.borrowedAt}
      dueAt={loan.dueAt}
      state={loanState(loan.dueAt)}
      stampOnMount={stamp}
      tilted
    />
  );
  return (
    <div className="flex flex-col items-center gap-6 px-1 pb-2 pt-6 text-center">
      <div className="relative flex w-full justify-center">
        {!ready ? (
          <div className="invisible w-full max-w-[340px]" aria-hidden>
            {slip(false)}
          </div>
        ) : (
          <motion.div
            className="flex w-full justify-center"
            initial={{ opacity: 0, y: -8, scale: 1.02 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: dur[1], ease: ease.out }}
          >
            {slip(true)}
          </motion.div>
        )}
      </div>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={ready ? { opacity: 1, y: 0 } : undefined}
        transition={{ duration: dur[3], ease: ease.out, delay: 0.34 }}
        className="flex flex-col items-center gap-2"
      >
        <p className="font-display text-h3 text-ink" role="status">
          It’s yours until {formatDueDate(loan.dueAt)}.
        </p>
        <p className="max-w-[38ch] text-sm text-ink-2 text-pretty">
          Copy No. {copyNo(loan.copyNumber)} returns itself at the end of {formatDueDate(loan.dueAt)} (UTC). You
          can return it sooner from the book page or My books.
        </p>
      </motion.div>
    </div>
  );
}

export default function BorrowBookModal() {
  const { data: bookId = "", close } = useModalSlot();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user } = useUser();

  const [book, setBook] = useState<PageBook | null>(() => bookCache.get(bookId) ?? null);
  const [tab, setTab] = useState<Tab>("free");
  const [selected, setSelected] = useState<number | null>(null);
  const [gone, setGone] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ tone: "stamp" | "tea"; text: string } | null>(null);
  const [hasLoan, setHasLoan] = useState(false);
  const [loan, setLoan] = useState<Loan | null>(null);
  const tokenRefs = useRef<Map<number, HTMLButtonElement>>(new Map());

  useEffect(() => {
    if (book || !bookId) return;
    let alive = true;
    loadBook(bookId).then((b) => alive && setBook(b));
    return () => {
      alive = false;
    };
  }, [book, bookId]);

  const list = usePaginated<PageCopy, CopiesResponse>({
    pageSize: PAGE_SIZE,
    deps: [bookId, tab],
    enabled: !!bookId,
    fetcher: async ({ limit, skip }) => {
      const res = unwrap(
        await getApiJson<CopiesResponse>(
          routes.book.copies(limit, skip, "copyNumber:asc", bookId, tab === "out", user?._id ?? null),
        ),
      );
      return { items: res.copies, total: res.count, meta: res };
    },
  });

  const lockEnd = toDate(user?.borrowLockdownEndsAt);
  const cooldown = lockEnd && lockEnd.getTime() > Date.now() ? lockEnd : null;
  const alreadyBorrowing = hasLoan || !!list.meta?.hasBorrowed;
  const blocked = alreadyBorrowing || !!cooldown;

  const choosable = useMemo(
    () =>
      tab === "free"
        ? list.items.filter((c) => !c.holder && !c.cooldownReleaseDate && !gone.includes(c.copyNumber))
        : [],
    [list.items, tab, gone],
  );

  // Preselect the lowest free number, so the primary button works at once.
  useEffect(() => {
    if (blocked || tab !== "free") return;
    if (selected !== null && choosable.some((c) => c.copyNumber === selected)) return;
    setSelected(choosable[0]?.copyNumber ?? null);
  }, [choosable, selected, blocked, tab]);

  // The dialog opens before the copies load, so its primary action is still
  // disabled then. Once a copy is preselected, move focus to it, unless the
  // reader has already moved focus themselves.
  const primaryRef = useRef<HTMLButtonElement>(null);
  const focusedPrimary = useRef(false);
  useEffect(() => {
    if (focusedPrimary.current || selected === null || blocked) return;
    focusedPrimary.current = true;
    const active = document.activeElement as HTMLElement | null;
    const dialog = primaryRef.current?.closest('[role="dialog"]');
    if (!dialog || (active && dialog.contains(active) && active !== dialog && !active.matches('[role="radio"]'))) return;
    requestAnimationFrame(() => primaryRef.current?.focus({ preventScroll: true }));
  }, [selected, blocked]);

  const outCount = book ? Math.max(0, book.totalCopies - book.availableCopies) : null;
  const freeCount = book ? book.availableCopies : null;

  const borrow = async () => {
    if (selected === null || busy || blocked) return;
    setBusy(true);
    setError(null);
    const copyNumber = selected;
    const res = await postApiJson<{ bookCopy: PageCopy }>(routes.book.borrow, { bookID: bookId, copyNumber });
    setBusy(false);
    if (res.error || !res.bookCopy) {
      const msg = res.errorMessage || "We could not borrow this copy. Try again.";
      if (LOST_RACE.test(msg)) {
        setError({ tone: "stamp", text: `Someone borrowed copy No. ${copyNo(copyNumber)} a moment ago. Pick another.` });
        setGone((g) => [...g, copyNumber]);
        setSelected(null);
        list.refetch();
        router.refresh();
      } else if (HAS_LOAN.test(msg)) {
        setHasLoan(true);
      } else {
        setError({ tone: "stamp", text: msg });
      }
      return;
    }
    const c = res.bookCopy;
    setLoan({
      copyNumber: c.copyNumber,
      borrowedAt: c.holdStartDate || new Date().toISOString(),
      dueAt: c.holdEndDate || new Date(Date.now() + 14 * 864e5).toISOString(),
    });
    dispatch(updateMyBooks());
    router.refresh();
  };

  const onTokenKey = (e: React.KeyboardEvent<HTMLButtonElement>, copyNumber: number) => {
    const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"];
    if (!keys.includes(e.key) || choosable.length === 0) return;
    e.preventDefault();
    const idx = choosable.findIndex((c) => c.copyNumber === copyNumber);
    let next = idx;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (idx + 1) % choosable.length;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (idx - 1 + choosable.length) % choosable.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = choosable.length - 1;
    const n = choosable[next].copyNumber;
    setSelected(n);
    tokenRefs.current.get(n)?.focus();
  };

  const choose = (
    <div className="flex flex-col gap-5">
      <h2 className="pr-10 font-display text-h3 text-ink" aria-hidden>
        Borrow a copy
      </h2>
      <BookLine book={book} />

      {alreadyBorrowing && (
        <Callout tone="tea">
          You already have a book on loan. Return it to borrow this one.{" "}
          <Link href="/my-books" onClick={close} className="font-semibold text-leaf underline underline-offset-4">
            Go to My books
          </Link>
        </Callout>
      )}
      {!alreadyBorrowing && cooldown && (
        <Callout tone="tea">You can borrow again on {formatDate(cooldown)}.</Callout>
      )}
      {error && (
        <Callout tone={error.tone} role="alert">
          {error.text}
        </Callout>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p id="choose-copy" className="text-sm font-semibold text-ink">
          {tab === "free" ? "Choose a copy" : "Out on loan"}
        </p>
        <SegmentedControl<Tab>
          aria-label="Which copies to show"
          size="sm"
          value={tab}
          onValueChange={(v) => {
            setTab(v);
            setError(null);
          }}
          options={[
            { value: "free", label: freeCount === null ? "On the shelf" : `On the shelf (${freeCount})` },
            { value: "out", label: outCount === null ? "Out" : `Out (${outCount})` },
          ]}
        />
      </div>

      <div className="min-h-[96px]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={`${tab}-${list.status === "loading" ? "l" : "r"}`} {...fade}>
            {list.status === "loading" ? (
              <TokenSkeletons />
            ) : list.status === "error" ? (
              <ErrorState compact title="We could not load the copies." description={list.error} onRetry={list.refetch} />
            ) : list.status === "empty" ? (
              <p className="rounded-card bg-paper-sunk px-4 py-5 text-sm text-ink-2">
                {tab === "free"
                  ? "Every copy is out right now. Check the Out tab to see when each one is due back."
                  : "Every copy is on the shelf."}
              </p>
            ) : tab === "free" ? (
              <div
                role="radiogroup"
                aria-labelledby="choose-copy"
                aria-disabled={blocked || undefined}
                className={list.isRefreshing ? "flex flex-wrap gap-3 pt-2 opacity-60" : "flex flex-wrap gap-3 pt-2"}
              >
                {list.items.map((c) => {
                  const resting = !!c.cooldownReleaseDate;
                  const isGone = gone.includes(c.copyNumber) || !!c.holder;
                  const disabled = blocked || resting || isGone || busy;
                  const token = (
                    <CopyToken
                      key={c._id}
                      ref={(el) => {
                        if (el) tokenRefs.current.set(c.copyNumber, el);
                        else tokenRefs.current.delete(c.copyNumber);
                      }}
                      copyNumber={c.copyNumber}
                      status={isGone ? "out" : resting ? "resting" : "free"}
                      selected={!blocked && selected === c.copyNumber}
                      disabled={disabled}
                      tabIndex={selected === c.copyNumber || (selected === null && c === choosable[0]) ? 0 : -1}
                      onKeyDown={(e) => onTokenKey(e, c.copyNumber)}
                      onSelect={() => {
                        setSelected(c.copyNumber);
                        setError(null);
                      }}
                      label={`Copy No. ${copyNo(c.copyNumber)}${resting ? ", resting after its last loan" : ""}${isGone ? ", just borrowed" : ""}`}
                    />
                  );
                  return resting ? (
                    <Tooltip key={c._id} content="Resting after its last loan">
                      {token}
                    </Tooltip>
                  ) : (
                    token
                  );
                })}
              </div>
            ) : (
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] gap-x-2 gap-y-5 pt-2">
                {list.items.map((c) => {
                  const due = c.holdEndDate ? new Date(c.holdEndDate).getTime() : null;
                  const overdue = due !== null && due <= Date.now();
                  return (
                    <li key={c._id} className="flex flex-col items-center gap-2">
                      <CopyToken copyNumber={c.copyNumber} status="out" overdue={overdue} />
                      <CopyCaption copy={c} now={Date.now()} linkHolder={false} />
                    </li>
                  );
                })}
              </ul>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {list.pageCount > 1 && (
        <Pagination
          page={list.page}
          pageCount={list.pageCount}
          onPageChange={list.setPage}
          disabled={list.isRefreshing || busy}
          aria-label="Copy pages"
        />
      )}
    </div>
  );

  const footer = loan ? (
    <>
      <Button variant="secondary" onClick={close}>
        Done
      </Button>
      <Button asChild leftIcon={<BookOpenTextIcon />}>
        <Link href={`/read/${bookId}`} onClick={close}>
          Start reading
        </Link>
      </Button>
    </>
  ) : (
    <>
      <Button variant="secondary" onClick={close} disabled={busy}>
        Cancel
      </Button>
      <Button
        ref={primaryRef}
        data-autofocus
        onClick={borrow}
        loading={busy}
        loadingText="Borrowing…"
        disabled={selected === null || blocked || tab !== "free"}
      >
        {selected !== null && !blocked ? `Borrow copy No. ${copyNo(selected)}` : "Borrow a copy"}
      </Button>
    </>
  );

  return (
    <ModalShell
      title={loan ? `It’s yours until ${formatDueDate(loan.dueAt)}` : "Borrow a copy"}
      hideTitle
      dismissible={!busy}
      footer={footer}
    >
      <AnimatePresence mode="wait" initial={false}>
        {loan ? (
          <motion.div key="done" initial={{ opacity: 1 }} animate={{ opacity: 1 }}>
            <Stamped loan={loan} book={book} />
          </motion.div>
        ) : (
          <motion.div key="choose" {...fadeRise} initial={false}>
            {choose}
          </motion.div>
        )}
      </AnimatePresence>
    </ModalShell>
  );
}
