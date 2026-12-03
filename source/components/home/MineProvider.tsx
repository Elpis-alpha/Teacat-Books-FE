"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import { useUser } from "@/source/lib/auth";
import type { Mine } from "@/source/lib/hooks";
import type { ReadingSession } from "./types";

type Loan = {
  bookId: string;
  copyNumber: number;
  borrowedAt: string;
  dueAt: string;
  book: { _id: string; title: string; mainImage?: string; author?: { name?: string } | string | null };
};

type MineState = {
  /** "idle" while signed out or auth is unknown. */
  status: "idle" | "loading" | "ready";
  mineOf: (bookId: string) => Mine;
  /** Due date when `bookId` is the reader's loan. */
  dueOf: (bookId: string) => string | undefined;
  loan: Loan | null;
  sessions: ReadingSession[];
};

type MineResponse = {
  books?: {
    borrowed?: {
      copy?: { copyNumber: number; holdStartDate: string; holdEndDate: string };
      book?: Loan["book"];
    } | null;
    bought?: { book?: { _id: string } | null }[];
  };
};

type ReadingResponse = { sessions?: ReadingSession[] };

const EMPTY: MineState = {
  status: "idle",
  mineOf: () => null,
  dueOf: () => undefined,
  loan: null,
  sessions: [],
};

const MineCtx = createContext<MineState>(EMPTY);

/**
 * The signed-in reader's books, fetched once after hydration so the cached
 * home HTML is the same for everyone. Supplies ownership ribbons and the
 * "Your desk" strip.
 */
export function MineProvider({ children }: { children: React.ReactNode }) {
  const { status: auth, user } = useUser();
  const userId = user?._id;
  const [data, setData] = useState<{
    userId: string;
    mine: Record<string, "borrowed" | "bought">;
    loan: Loan | null;
    sessions: ReadingSession[];
  } | null>(null);

  useEffect(() => {
    if (auth !== "signed-in" || !userId) return;
    let cancelled = false;
    (async () => {
      const [mineRes, readingRes] = await Promise.all([
        getApiJson<MineResponse>(routes.book.mine(20, 0, "createdAt:desc", false)),
        getApiJson<ReadingResponse>(routes.book.reading(4)),
      ]);
      if (cancelled) return;
      const mine: Record<string, "borrowed" | "bought"> = {};
      let loan: Loan | null = null;
      if (!mineRes.error && mineRes.books) {
        for (const b of mineRes.books.bought ?? []) if (b?.book?._id) mine[b.book._id] = "bought";
        const br = mineRes.books.borrowed;
        if (br?.book?._id && br.copy) {
          if (!mine[br.book._id]) mine[br.book._id] = "borrowed";
          loan = {
            bookId: br.book._id,
            copyNumber: br.copy.copyNumber,
            borrowedAt: br.copy.holdStartDate,
            dueAt: br.copy.holdEndDate,
            book: br.book,
          };
        }
      }
      const sessions = !readingRes.error ? (readingRes.sessions ?? []).filter((s) => s?.book?._id) : [];
      setData({ userId, mine, loan, sessions });
    })();
    return () => {
      cancelled = true;
    };
  }, [auth, userId]);

  const current = auth === "signed-in" && data && data.userId === userId ? data : null;
  const mineOf = useCallback((id: string): Mine => current?.mine[id] ?? null, [current]);
  const dueOf = useCallback(
    (id: string) => (current?.loan?.bookId === id ? current.loan.dueAt : undefined),
    [current],
  );

  const value = useMemo<MineState>(
    () =>
      auth !== "signed-in"
        ? EMPTY
        : {
            status: current ? "ready" : "loading",
            mineOf,
            dueOf,
            loan: current?.loan ?? null,
            sessions: current?.sessions ?? [],
          },
    [auth, current, mineOf, dueOf],
  );

  return <MineCtx.Provider value={value}>{children}</MineCtx.Provider>;
}

export function useHomeMine() {
  return useContext(MineCtx);
}
