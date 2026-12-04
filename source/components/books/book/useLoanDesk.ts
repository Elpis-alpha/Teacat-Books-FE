"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { postApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import { useRequireSignIn, useUser } from "@/source/lib/auth";
import { copyNo, toDate } from "@/source/lib/format";
import { useMounted } from "@/source/lib/hooks";
import { notify } from "@/source/lib/notify";
import { useAppDispatch } from "@/source/store/hooks";
import { setModal, updateMyBooks } from "@/source/store/slice/UIslice";
import type { BookPageData, OtherLoan, ReadingProgress } from "./types";

export type Loan = {
  copyNumber: number;
  borrowedAt: string;
  dueAt: string;
};

export type BorrowBlock = "withdrawn" | "other-loan" | "cooldown" | "all-out" | "no-copies";

export type DeskState =
  | { kind: "returned"; loan: Loan; returnedAt: string }
  | { kind: "bought"; since: string }
  | { kind: "borrowed"; loan: Loan; overdue: boolean }
  | { kind: "open"; block: BorrowBlock | null };

export type LoanDesk = {
  state: DeskState;
  bookId: string;
  title: string;
  price: number;
  totalCopies: number;
  availableCopies: number;
  nextDueBack: string | null;
  otherLoan: OtherLoan;
  cooldownEndsAt: Date | null;
  progress: ReadingProgress;
  epubURL?: string;
  withdrawn: boolean;
  readHref: string;
  readLabel: "Continue reading" | "Start reading";
  openBorrow: () => void;
  openBuy: () => void;
  /** Throws with a readable message on failure (ConfirmDialog shows it). */
  returnCopy: () => Promise<void>;
};

/** How long the RETURNED slip stays before the desk shows fresh data. */
const RETURNED_HOLD_MS = 1500;

/**
 * The loan desk state machine (plan 12, part B). Shared by the desk card, the
 * mobile action bar and its sheet so a return shows the same everywhere.
 */
export function useLoanDesk(data: BookPageData): LoanDesk {
  const { book, myData, nextDueBack, otherLoan } = data;
  const router = useRouter();
  const dispatch = useAppDispatch();
  const requireSignIn = useRequireSignIn();
  const { user } = useUser();
  const mounted = useMounted();
  const [returned, setReturned] = useState<{ loan: Loan; returnedAt: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Derived from props on every render (never a ref), so router.refresh() lands (L11).
  const loan: Loan | null = useMemo(() => {
    const b = myData.borrowed;
    if (!b || !b.holdEndDate) return null;
    return {
      copyNumber: b.copyNumber,
      borrowedAt: b.holdStartDate || b.holdEndDate,
      dueAt: b.holdEndDate,
    };
  }, [myData.borrowed]);

  // Cooldown is time-dependent: only evaluated in the browser.
  const lockEnd = toDate(user?.borrowLockdownEndsAt);
  const cooldownEndsAt = mounted && lockEnd && lockEnd.getTime() > Date.now() ? lockEnd : null;
  const overdue = mounted && !!loan && new Date(loan.dueAt).getTime() <= Date.now();

  let state: DeskState;
  if (returned) state = { kind: "returned", ...returned };
  else if (myData.bought) state = { kind: "bought", since: myData.bought.createdAt };
  else if (loan) state = { kind: "borrowed", loan, overdue };
  else {
    let block: BorrowBlock | null = null;
    if (book.withdrawn) block = "withdrawn";
    else if (book.totalCopies <= 0) block = "no-copies";
    else if (book.availableCopies <= 0) block = "all-out"; // says so first; loan and cooldown notes follow
    else if (otherLoan) block = "other-loan";
    else if (cooldownEndsAt) block = "cooldown";
    state = { kind: "open", block };
  }

  const openBorrow = useCallback(() => {
    if (!requireSignIn()) return;
    dispatch(setModal({ active: true, type: "borrow-book", data: book._id }));
  }, [requireSignIn, dispatch, book._id]);

  const openBuy = useCallback(() => {
    if (!requireSignIn()) return;
    dispatch(setModal({ active: true, type: "buy-book", data: `${book._id}:${book.helioPayLinkID}` }));
  }, [requireSignIn, dispatch, book._id, book.helioPayLinkID]);

  const returnCopy = useCallback(async () => {
    if (!loan) throw new Error("You do not have this book on loan.");
    const res = await postApiJson<{ bookCopy: unknown; overdue?: boolean }>(routes.book.return, {
      bookID: book._id,
      copyNumber: loan.copyNumber,
    });
    if (res.error) throw new Error(res.errorMessage || "We could not return this copy. Try again.");
    setReturned({ loan, returnedAt: new Date().toISOString() });
    if (res.overdue) notify.info("Returned late. This counts as an overdue return.");
    else notify.success(`Copy No. ${copyNo(loan.copyNumber)} is back on the shelf.`);
    dispatch(updateMyBooks());
    router.refresh();
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setReturned(null), RETURNED_HOLD_MS);
  }, [loan, book._id, dispatch, router]);

  const progress = useMemo(() => {
    const p = myData.progress ?? null;
    if (!p) return null;
    const chapterTitle = data.toc?.chapters.find((c) => c.chapterNumber === p.currentChapter)?.title;
    return { ...p, chapterTitle };
  }, [myData.progress, data.toc]);
  return {
    state,
    bookId: book._id,
    title: book.title,
    price: book.price,
    totalCopies: book.totalCopies,
    availableCopies: book.availableCopies,
    nextDueBack,
    otherLoan,
    cooldownEndsAt,
    progress,
    epubURL: myData.epubURL,
    withdrawn: !!book.withdrawn,
    readHref: `/read/${book._id}`,
    readLabel: progress && progress.currentChapter > 0 ? "Continue reading" : "Start reading",
    openBorrow,
    openBuy,
    returnCopy,
  };
}
