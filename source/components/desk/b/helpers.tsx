"use client";
import { formatShortDate, formatDate, toDate } from "@/source/lib/format";
import { Countdown } from "@/source/components/ui";
import type { BookTicketInterface } from "@/source/types/states";

/**
 * Base URL of the Helio dashboard. One constant for the whole desk; set
 * NEXT_PUBLIC_HELIO_HOST in production. Defaults to the dev dashboard.
 */
export const HELIO_HOST = (process.env.NEXT_PUBLIC_HELIO_HOST || "https://app.dev.hel.io").replace(/\/$/, "");
export const HELIO_WALLETS_URL = `${HELIO_HOST}/settings/manage-wallets`;

export type Person = { id: string; name: string; avatar?: string | null };

type AuthorRef = string | { _id: string; name: string; avatar?: string } | null | undefined;

/** Normalises the `string | populated` author field. */
export function personOf(author: AuthorRef, self?: { _id: string; name: string; avatar?: string } | null): Person {
  if (!author) return { id: "", name: "Author" };
  if (typeof author === "string") {
    return self && self._id === author
      ? { id: author, name: self.name, avatar: self.avatar }
      : { id: author, name: "Author" };
  }
  return { id: author._id, name: author.name || "Author", avatar: author.avatar };
}

export type BookTicketKind = BookTicketInterface["action"];

/** The ticket as the API returns it: status can also be "processing" (see api-additions.md). */
export type BTicket = Omit<BookTicketInterface, "status"> & { status: BookTicketInterface["status"] | "processing" };

/** Plain-words type of a book ticket. */
export function bookTicketType(t: Pick<BookTicketInterface, "action" | "updateImage" | "updateMeta">): string {
  switch (t.action) {
    case "new-book":
      return "New book";
    case "update-image":
      return t.updateImage?.imageType === "cover" ? "Banner image" : "Cover image";
    case "update-text":
      return "Manuscript";
    case "update-meta":
      return t.updateMeta?.textType === "description" ? "Description" : "Title";
    case "update-tags":
      return "Shelves";
    case "delete-book":
      return "Remove book";
    default:
      return "Request";
  }
}

export function bookTicketSubject(t: BTicket): string {
  return t.action === "new-book" ? t.newBook?.title || "Untitled" : t.cachedBookName || "Book";
}

/** "5m", "2h", "3d", then a short date. Rendered after mount by Countdown. */
export function shortAge(date: Date, now = Date.now()): string {
  const mins = Math.max(0, Math.round((now - date.getTime()) / 60000));
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d`;
  return formatShortDate(date);
}

export function Age({ to, className }: { to: string; className?: string }) {
  const d = toDate(to);
  if (!d) return null;
  return <Countdown to={d} className={className} format={({ date }) => shortAge(date)} fallback={formatShortDate(d)} />;
}

export function dateLine(label: string, value?: string | null) {
  const d = toDate(value);
  return d ? `${label} ${formatDate(d)}` : null;
}
