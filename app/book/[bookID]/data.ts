import { cookies } from "next/headers";
import { cache } from "react";
import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import type { BookOneResponse } from "@/source/components/books/book/types";
import { tokenCookieName } from "@/source/config";

export const isId = (id: string | undefined) => !!id && /^[a-f0-9]{24}$/i.test(id);

export async function token() {
  const store = await cookies();
  return store.get(tokenCookieName)?.value;
}

/** One `book.one` call per request, shared by the layout, the metadata and the page. */
export const getBook = cache(async (bookID: string) => {
  const res = await getApiJson<BookOneResponse>(routes.book.one(bookID), await token());
  if (res.error || !res.book) return { ok: false as const, error: res.error, message: res.errorMessage };
  return { ok: true as const, data: res as BookOneResponse };
});
