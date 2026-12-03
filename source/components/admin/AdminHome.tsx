"use client";
import { useCallback, useEffect, useState } from "react";
import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import { DeskSection } from "@/source/components/desk/a/DeskSection";
import { Stats, StatsSkeleton } from "@/source/components/desk/a/Stats";
import { TicketRows, type TicketRow } from "@/source/components/desk/a/TicketRows";
import { ticketLabel, type TicketLite } from "@/source/components/desk/a/types";
import { useSummary } from "@/source/components/desk/a/useSummary";
import { ErrorState, PageHeader, Skeleton } from "@/source/components/ui";
import { formatNumber } from "@/source/lib/format";

type Waiting = { status: "loading" | "ready" | "error"; rows: TicketRow[]; error?: string };

const authorName = (t: TicketLite) => (typeof t.author === "object" && t.author ? t.author.name : undefined);

export default function AdminHome() {
  const { summary: s, status, error, reload } = useSummary("admin");
  const [waiting, setWaiting] = useState<Waiting>({ status: "loading", rows: [] });

  const load = useCallback(async () => {
    setWaiting((w) => ({ ...w, status: "loading" }));
    const [books, authors] = await Promise.all([
      getApiJson<{ tickets: TicketLite[] }>(routes.ticket.book.get(5, 0, "createdAt:asc", false, true)),
      getApiJson<{ tickets: TicketLite[] }>(routes.ticket.author.tickets(5, 0, "createdAt:asc", false, true)),
    ]);
    if (books.error && authors.error) return setWaiting({ status: "error", rows: [], error: books.errorMessage });
    const rows: TicketRow[] = [
      ...(books.tickets ?? []).map<TicketRow>((t) => ({
        key: t._id,
        number: t.ticketNumber,
        kind: ticketLabel(t),
        subject: t.newBook?.title || t.cachedBookName ? `“${t.newBook?.title || t.cachedBookName}”` : undefined,
        by: authorName(t),
        status: t.status,
        at: t.createdAt,
        href: "/admin/book-tickets",
      })),
      ...(authors.tickets ?? []).map<TicketRow>((t) => ({
        key: t._id,
        number: t.ticketNumber,
        kind: t.action === "become-author" ? "Wants to publish" : "Wants to stop publishing",
        by: authorName(t),
        status: t.status,
        at: t.createdAt,
        href: "/admin/author-tickets",
      })),
    ]
      .sort((a, b) => new Date(a.at ?? 0).getTime() - new Date(b.at ?? 0).getTime())
      .slice(0, 5);
    setWaiting({ status: "ready", rows });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const n = (v?: number) => formatNumber(v ?? 0);

  return (
    <div className="flex flex-col gap-10 pb-16">
      <PageHeader size="desk" title="Admin office" description="What is waiting for a decision, and how the library looks today." />

      {status === "loading" && (
        <>
          <StatsSkeleton count={3} />
          <StatsSkeleton />
        </>
      )}
      {status === "error" && <ErrorState compact title="We could not load the figures." description={error} onRetry={reload} />}
      {status === "ready" && s && (
        <div className="flex flex-col gap-6">
          <Stats
            label="Waiting for a decision"
            items={[
              { label: "Pending book tickets", value: n(s.pendingBookTickets), href: "/admin/book-tickets", attention: (s.pendingBookTickets ?? 0) > 0 },
              { label: "Pending author tickets", value: n(s.pendingAuthorTickets), href: "/admin/author-tickets", attention: (s.pendingAuthorTickets ?? 0) > 0 },
              { label: "Pending reviews", value: n(s.pendingReviews), href: "/admin/reviews", attention: (s.pendingReviews ?? 0) > 0 },
            ]}
          />
          <Stats
            label="The library"
            items={[
              { label: "Books", value: n(s.books), href: "/admin/books" },
              { label: "Authors", value: n(s.authors), href: "/admin/authors" },
              { label: "Readers", value: n(s.readers) },
              { label: "Copies out", value: n(s.copiesOut) },
            ]}
          />
        </div>
      )}

      <DeskSection title="Waiting longest" description="The oldest requests that still need a decision.">
        {waiting.status === "loading" && (
          <div aria-busy="true" className="flex flex-col gap-3">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </div>
        )}
        {waiting.status === "error" && <ErrorState compact title="We could not load the queues." description={waiting.error} onRetry={load} />}
        {waiting.status === "ready" &&
          (waiting.rows.length === 0 ? (
            <p className="rounded-card border border-dashed border-line px-5 py-5 text-sm text-ink-2">
              Nothing is waiting. The queues are empty.
            </p>
          ) : (
            <TicketRows rows={waiting.rows} label="Oldest pending requests" showAge />
          ))}
      </DeskSection>
    </div>
  );
}
