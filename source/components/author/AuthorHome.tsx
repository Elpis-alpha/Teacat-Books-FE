"use client";
import { PlusIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import { DeskSection } from "@/source/components/desk/a/DeskSection";
import { Stats, StatsSkeleton } from "@/source/components/desk/a/Stats";
import { TicketRows, type TicketRow } from "@/source/components/desk/a/TicketRows";
import { ticketLabel, type DeskBook, type TicketLite } from "@/source/components/desk/a/types";
import { useSummary } from "@/source/components/desk/a/useSummary";
import {
  Book,
  Button,
  CopyMarks,
  EmptyShelf,
  EmptyState,
  ErrorState,
  PageHeader,
  Price,
  Skeleton,
} from "@/source/components/ui";
import { formatNumber } from "@/source/lib/format";
import { useUser } from "@/source/lib/auth";

type Attention = { status: "loading" | "ready" | "error"; rows: TicketRow[]; error?: string };
type Latest = { status: "loading" | "ready" | "error"; books: DeskBook[]; error?: string };

const subjectOf = (t: TicketLite) => t.newBook?.title || t.cachedBookName || undefined;

const toRow = (t: TicketLite): TicketRow => ({
  key: t._id,
  number: t.ticketNumber,
  kind: ticketLabel(t),
  subject: subjectOf(t) ? `“${subjectOf(t)}”` : undefined,
  status: t.status,
  detail: t.status === "rejected" ? t.reviewerFeedback : undefined,
  href: "/author/tickets",
});

export default function AuthorHome() {
  const { user } = useUser();
  const { summary, status: sumStatus, error: sumError, reload } = useSummary("author");
  const [attention, setAttention] = useState<Attention>({ status: "loading", rows: [] });
  const [latest, setLatest] = useState<Latest>({ status: "loading", books: [] });

  const load = useCallback(async () => {
    if (!user?._id) return;
    setAttention((a) => ({ ...a, status: "loading" }));
    setLatest((l) => ({ ...l, status: "loading" }));
    const [pending, reviewed, books] = await Promise.all([
      getApiJson<{ tickets: TicketLite[] }>(routes.ticket.book.get(5, 0, "createdAt:desc", false, false)),
      getApiJson<{ tickets: TicketLite[] }>(routes.ticket.book.get(10, 0, "dateReviewed:desc", true, false)),
      getApiJson<{ books: DeskBook[] }>(routes.book.list({ limit: 4, skip: 0, sort: "createdAt:desc", author: user._id })),
    ]);
    if (pending.error && reviewed.error) setAttention({ status: "error", rows: [], error: pending.errorMessage });
    else {
      const rejected = (reviewed.tickets ?? []).filter((t) => t.status === "rejected").slice(0, 3);
      const rows = [...rejected, ...(pending.tickets ?? [])].slice(0, 5).map(toRow);
      setAttention({ status: "ready", rows });
    }
    if (books.error) setLatest({ status: "error", books: [], error: books.errorMessage });
    else setLatest({ status: "ready", books: books.books ?? [] });
  }, [user?._id]);

  useEffect(() => {
    load();
  }, [load]);

  const upload = (
    <Button asChild leftIcon={<PlusIcon weight="bold" />}>
      <Link href="/author/upload">Upload a book</Link>
    </Button>
  );

  const empty = sumStatus === "ready" && summary?.books === 0 && latest.status === "ready" && latest.books.length === 0;

  return (
    <div className="flex flex-col gap-10 pb-16">
      <PageHeader size="desk" title="Author desk" description="Your books, what is out on loan, and anything waiting on you." actions={upload} />

      {empty ? (
        <EmptyState
          illustration={<EmptyShelf />}
          title="Your desk is clear."
          description="Upload your first book and a reviewer will look at it."
          action={upload}
        />
      ) : (
        <>
          {sumStatus === "loading" && <StatsSkeleton />}
          {sumStatus === "error" && <ErrorState compact title="We could not load your figures." description={sumError} onRetry={reload} />}
          {sumStatus === "ready" && summary && (
            <Stats
              label="Your figures"
              items={[
                { label: "Books", value: formatNumber(summary.books ?? 0), hidden: summary.books == null, href: "/author/manage" },
                {
                  label: "Copies out",
                  value: (
                    <>
                      {formatNumber(summary.copiesOut ?? 0)}
                      <span className="text-lead text-ink-3"> of {formatNumber(summary.totalCopies ?? 0)}</span>
                    </>
                  ),
                  hidden: summary.copiesOut == null,
                },
                { label: "Sales", value: formatNumber(summary.sales ?? 0), hidden: summary.sales == null },
                {
                  label: summary.reviews ? `Rating from ${formatNumber(summary.reviews)} reviews` : "Rating",
                  value: summary.averageRating ? summary.averageRating.toFixed(1) : "None yet",
                  hidden: summary.averageRating === undefined,
                },
              ]}
            />
          )}

          <DeskSection title="Needs your attention" href="/author/tickets" hrefLabel="All tickets">
            {attention.status === "loading" && (
              <div aria-busy="true" className="flex flex-col gap-3">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-11 w-full" />
                ))}
              </div>
            )}
            {attention.status === "error" && <ErrorState compact title="We could not load your tickets." description={attention.error} onRetry={load} />}
            {attention.status === "ready" &&
              (attention.rows.length === 0 ? (
                <p className="rounded-card border border-dashed border-line px-5 py-5 text-sm text-ink-2">
                  Nothing is waiting. Rejected and pending requests show up here.
                </p>
              ) : (
                <TicketRows rows={attention.rows} label="Tickets that need your attention" />
              ))}
          </DeskSection>

          <DeskSection title="Your books" href="/author/manage">
            {latest.status === "loading" && (
              <div aria-busy="true" className="grid gap-4 md:grid-cols-2">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="flex gap-4">
                    <Skeleton className="h-21 w-14" />
                    <div className="flex flex-1 flex-col gap-2 pt-1">
                      <Skeleton className="h-5 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            )}
            {latest.status === "error" && <ErrorState compact title="We could not load your books." description={latest.error} onRetry={load} />}
            {latest.status === "ready" && (
              <ul className="m-0 grid list-none gap-x-10 gap-y-5 p-0 md:grid-cols-2">
                {latest.books.map((b) => (
                  <li key={b._id}>
                    <Link href={`/book/${b._id}`} className="flex items-start gap-4 rounded-control focus-visible:outline-offset-4">
                      {/* Decorative: the title is the text of this same link. */}
                      <Book src={b.mainImage} title={b.title} alt="" size="xs" tilt={false} />
                      <span className="flex min-w-0 flex-col gap-1.5 pt-1">
                        <span className="line-clamp-2 font-semibold text-ink">{b.title}</span>
                        <CopyMarks total={b.totalCopies} available={b.availableCopies} size="sm" />
                        <Price amount={b.price} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </DeskSection>
        </>
      )}
    </div>
  );
}
