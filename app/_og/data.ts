import { cache } from "react";
import routes from "@/source/api/routes";
import type { BookOneResponse } from "@/source/components/books/book/types";

const isId = (id: string | undefined) => !!id && /^[a-f0-9]{24}$/i.test(id);

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { "Content-Type": "application/json" },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as T & { error?: unknown };
    return body && typeof body === "object" && !body.error ? body : null;
  } catch {
    return null;
  }
}

/**
 * Public `book.one` for the share card. Anonymous on purpose: the card is the
 * same for everyone, and a withdrawn book (404 to the public) gets the site card.
 */
export const getOgBook = cache(async (bookID: string) => {
  if (!isId(bookID)) return null;
  const res = await getJson<BookOneResponse>(routes.book.one(bookID));
  return res?.book ? res : null;
});

export type OgUser = {
  id: string;
  name: string;
  avatar?: string;
  bio?: string;
  isAuthor?: boolean;
  authorStats?: { books: number; reviews: number; averageRating: number };
};

export type OgShelfBook = { _id: string; title: string; mainImage?: string };

/** Public profile plus, for authors, their newest books. */
export const getOgUser = cache(async (userID: string) => {
  if (!isId(userID)) return null;
  const res = await getJson<{ user: OgUser }>(routes.user.one(userID));
  if (!res?.user?.id) return null;
  const user = res.user;
  let books: OgShelfBook[] = [];
  let count = 0;
  if (user.isAuthor) {
    const list = await getJson<{ books: OgShelfBook[]; count: number }>(
      routes.book.list({ limit: 6, skip: 0, sort: "averageRating:desc", author: user.id }),
    );
    books = list?.books ?? [];
    count = list?.count ?? books.length;
  }
  return { user, books, count };
});
