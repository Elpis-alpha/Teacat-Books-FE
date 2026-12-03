"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { getApiJson, unwrap } from "@/source/api";
import routes from "@/source/api/routes";
import BorrowHistory from "@/source/components/mybooks/BorrowHistory";
import { LibraryCard } from "@/source/components/mybooks/LibraryCard";
import type { LoanData, MeResponse, MineResponse, OwnedItem } from "@/source/components/mybooks/types";
import {
  BlankSlip,
  Button,
  Callout,
  EmptyShelf,
  EmptyState,
  ErrorState,
  PageHeader,
  PageShell,
  Pagination,
  Section,
  Shelf,
} from "@/source/components/ui";
import { cn } from "@/source/lib/cn";
import { formatDate, pluralize } from "@/source/lib/format";
import { usePaginated } from "@/source/lib/hooks";
import { dur, ease } from "@/source/lib/motion";
import { useAppSelector } from "@/source/store/hooks";
import BorrowedBook, { BorrowedBookSkeleton } from "./BorrowedBook";
import BoughtBook, { BoughtBookSkeleton } from "./BoughtBook";

const LIBRARY_PAGE_SIZE = 12;

type LoanState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; loan: LoanData | null };

const MyBooksPage = () => {
  const user = useAppSelector((s) => s.user.data);
  const updateMyBooks = useAppSelector((s) => s.ui.updateMyBooks);
  const [bump, setBump] = useState(0);
  const refreshKey = updateMyBooks + bump;

  // The current loan.
  const [loanState, setLoanState] = useState<LoanState>({ status: "loading" });
  const [loanVersion, setLoanVersion] = useState(0);
  useEffect(() => {
    let live = true;
    setLoanState((s) => (s.status === "ready" ? s : { status: "loading" }));
    getApiJson<MineResponse>(routes.book.mine(1, 0, "createdAt:desc", false)).then((res) => {
      if (!live) return;
      if (res.error || !res.books) {
        setLoanState({
          status: "error",
          message: res.errorMessage || "We could not load your loan. Try again in a moment.",
        });
      } else {
        setLoanState({ status: "ready", loan: res.books.borrowed ?? null });
      }
    });
    return () => {
      live = false;
    };
  }, [refreshKey, loanVersion]);

  // Library card numbers and cooldown.
  const [me, setMe] = useState<MeResponse | null>(null);
  const [meLoading, setMeLoading] = useState(true);
  useEffect(() => {
    let live = true;
    getApiJson<MeResponse>(routes.user.me).then((res) => {
      if (!live) return;
      if (!res.error && res.user) setMe(res as MeResponse);
      setMeLoading(false);
    });
    return () => {
      live = false;
    };
  }, [refreshKey]);

  // The shelf of owned books.
  const library = usePaginated<OwnedItem, MineResponse>({
    pageSize: LIBRARY_PAGE_SIZE,
    deps: [refreshKey],
    fetcher: async ({ limit, skip }) => {
      const res = unwrap(await getApiJson<MineResponse>(routes.book.mine(limit, skip, "createdAt:desc", true)));
      return { items: res.books?.bought ?? [], total: res.count ?? 0, meta: res };
    },
  });

  const onReturned = useCallback(() => {
    setLoanState({ status: "ready", loan: null });
    setBump((n) => n + 1);
  }, []);

  const loan = loanState.status === "ready" ? loanState.loan : null;
  const lockdown = me?.user?.borrowLockdownEndsAt ? new Date(me.user.borrowLockdownEndsAt) : null;
  const onCooldown = !!lockdown && lockdown.getTime() > Date.now();

  return (
    <PageShell>
      <PageHeader title="My books" description="Your library card, your loan and the books you own." />

      <div className="mt-8 md:mt-10">
        <LibraryCard
          name={user?.name ?? ""}
          avatar={user?.avatar}
          me={me}
          loading={meLoading}
          onLoan={loanState.status === "ready" ? (loan ? 1 : 0) : undefined}
        />
      </div>

      <Section title="On loan" spacing="compact" id="on-loan">
        {loanState.status === "loading" && <BorrowedBookSkeleton />}
        {loanState.status === "error" && (
          <ErrorState
            title="We could not load your loan."
            description={loanState.message}
            onRetry={() => setLoanVersion((n) => n + 1)}
          />
        )}
        {loanState.status === "ready" && (
          <AnimatePresence initial={false} mode="wait">
            {loan ? (
              <motion.div
                key={loan.copy._id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                transition={{ duration: dur[3], ease: ease.out }}
                style={{ overflow: "hidden", padding: "0 2px 2px" }}
              >
                <BorrowedBook loan={loan} onReturned={onReturned} />
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: dur[3], ease: ease.out }}
                className="flex flex-col gap-4"
              >
                {onCooldown && lockdown && (
                  <Callout tone="tea" title="Borrowing is paused">
                    You can borrow again on {formatDate(lockdown)}.
                  </Callout>
                )}
                <EmptyState
                  illustration={<BlankSlip />}
                  title="Nothing on loan."
                  description="You can borrow one book at a time, free for 14 days."
                  action={
                    <Button asChild>
                      <Link href="/books">Browse the catalogue</Link>
                    </Button>
                  }
                />
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </Section>

      <Section
        title="Your library"
        spacing="compact"
        id="library"
       
        actions={
          library.total > 0 ? (
            <p className="text-sm text-ink-2 tabular-nums">{pluralize(library.total, "book")}</p>
          ) : undefined
        }
      >
        {library.status === "loading" && (
          <div aria-busy="true" className="flex flex-wrap gap-x-7 gap-y-10 px-3.5">
            <span className="sr-only">Loading your library</span>
            {Array.from({ length: 6 }, (_, i) => (
              <BoughtBookSkeleton key={i} />
            ))}
          </div>
        )}
        {library.status === "error" && (
          <ErrorState
            title="We could not load your library."
            description={library.error ?? undefined}
            onRetry={library.refetch}
          />
        )}
        {library.status === "empty" && (
          <EmptyState
            illustration={<EmptyShelf />}
            title="Your shelf is empty."
            description="Books you buy live here."
            action={
              <Button asChild>
                <Link href="/books">Browse the catalogue</Link>
              </Button>
            }
          />
        )}
        {library.status === "ready" && (
          <div className="flex flex-col gap-10">
            <div className={cn("transition-opacity duration-(--dur-2)", library.isRefreshing && "opacity-60")}>
              <Shelf mode="wrap" rowGap={44}>
                {library.items.map((item) => (
                  <BoughtBook key={item.bought._id} item={item} />
                ))}
              </Shelf>
            </div>
            <Pagination
              page={library.page}
              pageCount={library.pageCount}
              onPageChange={library.setPage}
              disabled={library.isRefreshing}
              aria-label="Library pages"
            />
          </div>
        )}
      </Section>

      <Section title="Borrowing history" spacing="compact" id="history">
        <BorrowHistory refreshKey={refreshKey} />
      </Section>
    </PageShell>
  );
};

export default MyBooksPage;
