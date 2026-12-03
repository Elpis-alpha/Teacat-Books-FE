"use client";
import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Callout, IconButton } from "@/source/components/ui";
import { formatDate, toDate } from "@/source/lib/format";
import { notify } from "@/source/lib/notify";

/** A titled block inside a ticket detail. */
export function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      {children}
    </section>
  );
}

/** The author's or applicant's note. */
export function Note({ children }: { children?: string | null }) {
  if (!children?.trim()) return <p className="text-sm text-ink-3">No note was left.</p>;
  return <blockquote className="measure whitespace-pre-wrap border-l-2 border-line-strong pl-4 font-reading text-sm leading-relaxed text-ink-2">{children}</blockquote>;
}

/** How a decided ticket ended, with the reviewer's words. */
export function Outcome({
  status,
  feedback,
  reviewedAt,
  mine,
}: {
  status: string;
  feedback?: string | null;
  reviewedAt?: string | null;
  /** Written for the author ("Your request was approved"). */
  mine?: boolean;
}) {
  if (status === "pending" || status === "processing") return null;
  const when = toDate(reviewedAt);
  const tone = status === "approved" ? "leaf" : status === "rejected" ? "stamp" : "info";
  const title =
    status === "approved"
      ? mine ? "Your request was approved" : "Approved"
      : status === "rejected"
        ? mine ? "Your request was rejected" : "Rejected"
        : "Cancelled by the author";
  return (
    <Callout tone={tone} title={when ? `${title}, ${formatDate(when)}` : title} role="status">
      {feedback?.trim() ? (
        <span className="mt-1 block whitespace-pre-wrap text-ink">{feedback}</span>
      ) : status === "cancelled" ? null : (
        <span className="text-ink-2">No feedback was left.</span>
      )}
    </Callout>
  );
}

/** Text with a copy button (wallet addresses). */
export function CopyText({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="flex items-center gap-2 rounded-control border border-line bg-paper-sunk/60 py-1 pl-3 pr-1">
      <code className="min-w-0 flex-1 break-all font-sans text-sm tabular-nums text-ink">{value}</code>
      <IconButton
        size="sm"
        variant="ghost"
        label={done ? "Copied" : `Copy ${label}`}
        icon={done ? <CheckIcon /> : <CopyIcon />}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setDone(true);
            setTimeout(() => setDone(false), 1600);
          } catch {
            notify.error("We could not copy that. Select it and copy by hand.");
          }
        }}
      />
    </div>
  );
}
