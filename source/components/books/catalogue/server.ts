import { cache } from "react";
import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import {
  bookListUrl,
  resultKey,
  type AuthorInfo,
  type CatalogueResult,
  type Filters,
  type InitialCatalogue,
  type TagInfo,
  type View,
} from "./params";

/** Tags in use with counts. Shared by the page and `generateMetadata`. */
export const getTags = cache(async (): Promise<TagInfo[]> => {
  const res = await getApiJson<{ tags: TagInfo[] }>(routes.tag.all(200));
  return !res.error && Array.isArray(res.tags) ? res.tags : [];
});

/** The author for the `?author=` strip. A missing bio or avatar must not drop the filter (finding L15). */
export const getAuthor = cache(async (id: string): Promise<AuthorInfo | null> => {
  if (!id) return null;
  try {
    const res = await getApiJson<{ user: { id?: string; _id?: string; name?: string; avatar?: string } }>(routes.user.one(id));
    const u = res.user;
    if (res.error || !u?.name) return null;
    return { id: u.id ?? u._id ?? id, name: u.name, avatar: u.avatar || undefined };
  } catch {
    return null;
  }
});

/** First result set, fetched on the server so the page arrives with books. */
export async function loadInitial(filters: Filters, view: View, token?: string): Promise<InitialCatalogue> {
  const key = resultKey(filters, view);
  const res = await getApiJson<CatalogueResult>(bookListUrl(filters, view), token);
  if (res.error || !Array.isArray(res.books)) {
    return { key, error: res.errorMessage || "We could not load the catalogue." };
  }
  return {
    key,
    result: {
      books: res.books,
      count: typeof res.count === "number" ? res.count : res.books.length,
      borrowedBook: res.borrowedBook && !Array.isArray(res.borrowedBook) ? res.borrowedBook : null,
      boughtBooks: res.boughtBooks ?? [],
    },
  };
}
