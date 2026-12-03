import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import { pluralize } from "@/source/lib/format";
import type { CopiesResponse, PageBook, PageCopy } from "./types";

/** Reading speed used for every time estimate on the book page. */
export const WORDS_PER_MINUTE = 250;

/** "about 6 h", "about 40 min", or null without a word count. */
export function readingTime(words: number | null | undefined): string | null {
  const w = Number(words) || 0;
  if (w <= 0) return null;
  const minutes = Math.max(1, Math.round(w / WORDS_PER_MINUTE));
  if (minutes < 60) return `about ${minutes} min`;
  const hours = Math.round(minutes / 60);
  return `about ${hours} h`;
}

/** Minutes for one chapter, at least 1. */
export function chapterMinutes(words: number) {
  return Math.max(1, Math.round((Number(words) || 0) / WORDS_PER_MINUTE));
}

export type HolderInfo = { kind: "public"; id: string; name: string; avatar: string } | { kind: "private" };

/** Who holds a copy: a named reader, or "A reader" when their history is private. */
export function holderOf(copy: Pick<PageCopy, "holder">): HolderInfo | null {
  const h = copy.holder;
  if (!h) return null;
  if (typeof h === "string") return { kind: "private" };
  if (h.keepBorrowHistoryPrivate) return { kind: "private" };
  return { kind: "public", id: h._id, name: h.name || "A reader", avatar: h.avatar || "" };
}

const COPY_PAGE = 20;
const MAX_COPY_PAGES = 5;

/**
 * Every copy of a book (both on the shelf and out), ordered by number.
 * Fetches pages of 20 (the API limit), at most 100 copies per side.
 */
export async function fetchAllCopies(bookID: string): Promise<PageCopy[] | null> {
  const side = async (taken: boolean) => {
    const out: PageCopy[] = [];
    for (let page = 0; page < MAX_COPY_PAGES; page++) {
      const res = await getApiJson<CopiesResponse>(
        routes.book.copies(COPY_PAGE, page * COPY_PAGE, "copyNumber:asc", bookID, taken, null),
      );
      if (res.error || !Array.isArray(res.copies)) return null;
      out.push(...res.copies);
      if (res.copies.length < COPY_PAGE || out.length >= (res.count ?? 0)) break;
    }
    return out;
  };
  const [taken, free] = await Promise.all([side(true), side(false)]);
  if (!taken || !free) return null;
  return [...taken, ...free].sort((a, b) => a.copyNumber - b.copyNumber);
}

/** Helio pay page for a pay link, with the buyer encoded safely (logic finding H2). */
export function helioPayUrl(payLinkID: string, userID: string, email: string) {
  const host = process.env.NEXT_PUBLIC_HELIO_HOST || "https://app.dev.hel.io";
  const url = new URL(`/pay/${encodeURIComponent(payLinkID)}`, host);
  url.searchParams.set("email", email);
  url.searchParams.set("productValue", userID);
  return url.toString();
}

/**
 * The book page registers the book it shows so the borrow and buy dialogs can
 * show its title and cover at once, without a second request.
 */
const cache = new Map<string, PageBook>();
export const bookCache = {
  set(book: PageBook) {
    cache.set(book._id, book);
  },
  get(id: string | undefined | null) {
    return id ? cache.get(id) : undefined;
  },
};

/** Loads a book for a dialog when the page did not register it. */
export async function loadBook(bookID: string): Promise<PageBook | null> {
  const cached = bookCache.get(bookID);
  if (cached) return cached;
  const res = await getApiJson<{ book: PageBook }>(routes.book.one(bookID));
  if (res.error || !res.book) return null;
  bookCache.set(res.book);
  return res.book;
}

export function reviewsWord(n: number) {
  return pluralize(n, "review");
}
