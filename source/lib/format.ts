/**
 * Formatting helpers. Dates follow design system 10: `d MMM yyyy` ("17 Dec 2026").
 *
 * Dates that depend on "now" (days left, overdue) must be computed after mount
 * on the client to avoid hydration mismatches: use them inside client components
 * that render after `useMounted()` or in effects.
 */
import { format, isValid } from "date-fns";

type DateInput = string | number | Date | null | undefined;

const DAY = 24 * 60 * 60 * 1000;

export function toDate(d: DateInput): Date | null {
  if (d === null || d === undefined || d === "") return null;
  const date = d instanceof Date ? d : new Date(d);
  return isValid(date) ? date : null;
}

/** "17 Dec 2026". Returns "" for invalid input. */
export function formatDate(d: DateInput): string {
  const date = toDate(d);
  return date ? format(date, "d MMM yyyy") : "";
}

/** "17 Dec" (no year) for compact ribbons. */
export function formatShortDate(d: DateInput): string {
  const date = toDate(d);
  return date ? format(date, "d MMM") : "";
}

/** "17 Dec 2026, 14:05" in the viewer's time zone. */
export function formatDateTime(d: DateInput): string {
  const date = toDate(d);
  return date ? format(date, "d MMM yyyy, HH:mm") : "";
}

/** Stamp format: "17 DEC 2026" (uppercase is applied by `.stamp-text`). */
export function formatStampDate(d: DateInput): string {
  return formatDate(d);
}

/** ISO string for `<time dateTime>`. */
export function isoDate(d: DateInput): string | undefined {
  return toDate(d)?.toISOString();
}

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
});

/** "$12.99". */
export function formatPrice(amount: number | null | undefined): string {
  return usd.format(Number(amount) || 0);
}

/** `pluralize(1, "copy", "copies")` → "1 copy"; `pluralize(3, "day")` → "3 days". */
export function pluralize(
  count: number,
  singular: string,
  plural = `${singular}s`,
  { includeCount = true }: { includeCount?: boolean } = {},
): string {
  const word = count === 1 ? singular : plural;
  return includeCount ? `${count} ${word}` : word;
}

/**
 * Whole days left before `dueAt`. 0 means it is due within 24 hours,
 * 1 means due tomorrow, negative means overdue by that many days.
 */
export function daysLeft(dueAt: DateInput, now: Date = new Date()): number {
  const due = toDate(dueAt);
  if (!due) return 0;
  const ms = due.getTime() - now.getTime();
  if (ms <= 0) return -Math.max(1, Math.ceil(-ms / DAY));
  return Math.floor(ms / DAY);
}

export type LoanState = "active" | "due-soon" | "overdue";

/** `overdue` once past due, `due-soon` with 3 days or fewer left, else `active`. */
export function loanState(dueAt: DateInput, now: Date = new Date()): LoanState {
  const due = toDate(dueAt);
  if (!due) return "active";
  if (due.getTime() <= now.getTime()) return "overdue";
  return daysLeft(due, now) <= 3 ? "due-soon" : "active";
}

/** "9 days left", "Due tomorrow", "Due today", "Overdue by 2 days". */
export function dueSentence(dueAt: DateInput, now: Date = new Date()) {
  const d = daysLeft(dueAt, now);
  if (d < 0) return `Overdue by ${pluralize(-d, "day")}`;
  if (d === 0) return "Due today";
  if (d === 1) return "Due tomorrow";
  return `${pluralize(d, "day")} left`;
}

export type AuthorRef = { id: string; name: string; avatar: string };

/**
 * The author of a book, ticket or review when it is populated.
 * Returns `null` when the field is only an id or missing.
 */
export function authorOf(
  item:
    | { author?: string | { _id: string; name?: string; avatar?: string } | null }
    | null
    | undefined,
): AuthorRef | null {
  const a = item?.author;
  if (!a || typeof a === "string") return null;
  if (!a._id) return null;
  return { id: a._id, name: a.name || "", avatar: a.avatar || "" };
}

/** Author id whether populated or not. */
export function authorIdOf(
  item: { author?: string | { _id: string } | null } | null | undefined,
): string | null {
  const a = item?.author;
  if (!a) return null;
  return typeof a === "string" ? a : a._id || null;
}

/** "12,345" */
export function formatNumber(n: number | null | undefined): string {
  return new Intl.NumberFormat("en-US").format(Number(n) || 0);
}

/** Initials for avatar fallbacks: "Ada Lovelace" → "AL". */
export function initials(name: string | null | undefined): string {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0] || "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

/** Two-digit copy number: 7 → "07". */
export function copyNo(n: number | null | undefined): string {
  return String(Math.max(0, Number(n) || 0)).padStart(2, "0");
}
