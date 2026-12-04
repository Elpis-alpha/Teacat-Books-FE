"use client";
import Link from "next/link";
import { getApiJson, unwrap } from "@/source/api";
import routes from "@/source/api/routes";
import { Badge, BlankSlip, EmptyState, Pagination, Skeleton } from "@/source/components/ui";
import { cn } from "@/source/lib/cn";
import { copyNo, formatDate, formatDueDate } from "@/source/lib/format";
import { usePaginated } from "@/source/lib/hooks";
import type { HistoryItem } from "./types";

const PAGE_SIZE = 10;

type Res = { history: HistoryItem[]; count: number };

function titleOf(h: HistoryItem) {
  return h.book?.title || h.bookTitle || "A removed book";
}

function Status({ h }: { h: HistoryItem }) {
  if (h.current) return <Badge tone={h.wasOverdue ? "stamp" : "leaf"}>{h.wasOverdue ? "Overdue" : "On loan"}</Badge>;
  if (h.wasOverdue) return <Badge tone="stamp">Returned late</Badge>;
  return null;
}

function Title({ h }: { h: HistoryItem }) {
  const title = titleOf(h);
  return h.book ? (
    <Link
      href={`/book/${h.book._id}`}
      className="rounded-sm font-semibold text-ink transition-colors duration-(--dur-1) hover:text-leaf"
    >
      {title}
    </Link>
  ) : (
    <span className="font-semibold text-ink-2">{title}</span>
  );
}

/** Past loans from /user/borrow-history. Renders nothing if the endpoint is unavailable. */
export function BorrowHistory({ refreshKey }: { refreshKey: number }) {
  const list = usePaginated<HistoryItem, Res>({
    pageSize: PAGE_SIZE,
    deps: [refreshKey],
    fetcher: async ({ limit, skip }) => {
      const res = unwrap(await getApiJson<Res>(routes.user.borrowHistory(limit, skip)));
      return { items: res.history ?? [], total: res.count ?? 0, meta: res };
    },
  });

  if (list.status === "error") return null;

  if (list.status === "loading") {
    return (
      <div aria-busy="true" className="flex flex-col gap-3">
        <span className="sr-only">Loading your borrowing history</span>
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} shape="control" className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (list.status === "empty") {
    return (
      <EmptyState
        illustration={<BlankSlip />}
        title="No past loans yet."
        description="Books you borrow and return are listed here."
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* desktop table */}
      <div
        className={cn(
          "hidden overflow-hidden rounded-card border border-line bg-card md:block",
          list.isRefreshing && "opacity-60 transition-opacity",
        )}
      >
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">Borrowing history, newest first</caption>
          <thead>
            <tr className="border-b border-line-strong text-ink-2">
              <th scope="col" className="px-5 py-3 font-semibold">Book</th>
              <th scope="col" className="px-3 py-3 font-semibold">Copy</th>
              <th scope="col" className="px-3 py-3 font-semibold">Borrowed</th>
              <th scope="col" className="px-3 py-3 font-semibold">Returned</th>
              <th scope="col" className="px-5 py-3 text-right font-semibold">
                <span className="sr-only">Status</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {list.items.map((h) => (
              <tr key={h._id} className="border-b border-line last:border-b-0">
                <td className="max-w-[26rem] truncate px-5 py-3.5">
                  <Title h={h} />
                </td>
                <td className="px-3 py-3.5 tabular-nums text-ink-2">No. {copyNo(h.copyNumber)}</td>
                <td className="px-3 py-3.5 tabular-nums text-ink-2">{formatDate(h.borrowedAt)}</td>
                <td className="px-3 py-3.5 tabular-nums text-ink-2">
                  {h.returnedAt ? formatDate(h.returnedAt) : h.current ? `Due ${formatDueDate(h.dueAt, { year: true })}` : "Not recorded"}
                </td>
                <td className="px-5 py-3.5 text-right">
                  <Status h={h} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* mobile rows */}
      <ul className={cn("flex flex-col gap-3 md:hidden", list.isRefreshing && "opacity-60 transition-opacity")}>
        {list.items.map((h) => (
          <li key={h._id} className="flex flex-col gap-2 rounded-card border border-line bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <Title h={h} />
              <Status h={h} />
            </div>
            <dl className="grid grid-cols-3 gap-3 text-sm">
              <div>
                <dt className="text-xs text-ink-3">Copy</dt>
                <dd className="tabular-nums text-ink-2">No. {copyNo(h.copyNumber)}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-3">Borrowed</dt>
                <dd className="tabular-nums text-ink-2">{formatDate(h.borrowedAt)}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-3">{h.returnedAt || !h.current ? "Returned" : "Due"}</dt>
                <dd className="tabular-nums text-ink-2">
                  {h.returnedAt ? formatDate(h.returnedAt) : h.current ? formatDueDate(h.dueAt, { year: true }) : "Not recorded"}
                </dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>

      <Pagination page={list.page} pageCount={list.pageCount} onPageChange={list.setPage} disabled={list.isRefreshing} />
    </div>
  );
}

export default BorrowHistory;
