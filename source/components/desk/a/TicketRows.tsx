"use client";
import { formatDistanceToNowStrict } from "date-fns";
import Link from "next/link";
import { StatusBadge } from "@/source/components/ui";
import { cn } from "@/source/lib/cn";
import { toDate } from "@/source/lib/format";
import { useMounted } from "@/source/lib/hooks/useMounted";

export type TicketRow = {
  key: string;
  number: number;
  /** "Cover image update" */
  kind: string;
  /** Book title, or applicant name. */
  subject?: string;
  /** Who it belongs to (admin view). */
  by?: string;
  status?: string;
  /** Reviewer feedback or the author's message, one line. */
  detail?: string;
  at?: string;
  href: string;
};

export const ageOf = (d?: string | Date | null) => {
  const date = toDate(d);
  return date ? formatDistanceToNowStrict(date) : "";
};

/** "3 days", filled in after mount: the server clock and time zone differ from the reader's. */
function Age({ at }: { at: string }) {
  const mounted = useMounted();
  const date = toDate(at);
  if (!date) return null;
  return <time dateTime={date.toISOString()}>{mounted ? ageOf(date) : null}</time>;
}

/** Hairline list: `#1042  Cover image update  "Title"  status  3 days`. */
export function TicketRows({ rows, label, showAge }: { rows: TicketRow[]; label: string; showAge?: boolean }) {
  return (
    <ul aria-label={label} className="m-0 flex list-none flex-col border-y border-line p-0">
      {rows.map((r) => (
        <li key={r.key} className="border-b border-line last:border-b-0">
          <Link
            href={r.href}
            className={cn(
              "group flex items-center gap-4 py-3 text-sm transition-colors duration-(--dur-1) ease-out",
              "hover:bg-ink/[.03] focus-visible:-outline-offset-2",
            )}
          >
            <span className="w-14 shrink-0 tabular-nums text-ink-3">#{r.number}</span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate text-ink">
                <span className="font-semibold">{r.kind}</span>
                {r.subject && <span className="text-ink-2">, {r.subject}</span>}
              </span>
              {(r.by || r.detail) && (
                <span className="truncate text-xs text-ink-3">
                  {[r.by && `by ${r.by}`, r.detail].filter(Boolean).join(", ")}
                </span>
              )}
            </span>
            {r.status && <StatusBadge status={r.status} size="sm" className="shrink-0" />}
            {showAge && r.at && (
              <span className="hidden w-20 shrink-0 text-right tabular-nums text-ink-3 sm:block"><Age at={r.at} /></span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
