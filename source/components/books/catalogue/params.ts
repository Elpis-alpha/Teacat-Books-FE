/**
 * The catalogue's state lives in the URL. This file is the single place that
 * reads it, writes it and turns it into an API request, on the server and the
 * client alike, so both always agree on the cache key.
 *
 *   /books?q=&tags=a,b&status=new|ongoing|completed&available=1&minRating=4
 *         &author=<id>&sort=field:dir&page=2&view=grid|list
 */
import routes, { type BookListQuery, type BookStatusFilter } from "@/source/api/routes";

export type View = "grid" | "list";
export type StatusParam = "" | "new" | "ongoing" | "completed";

export type Filters = {
  q: string;
  tags: string[];
  status: StatusParam;
  available: boolean;
  /** 0 = any. */
  minRating: number;
  author: string;
  sort: string;
  /** 0-based. */
  page: number;
  /** `null` = the reader's saved default. */
  view: View | null;
};

export const GRID_LIMIT = 24;
export const LIST_LIMIT = 12;
export const MAX_QUERY_LENGTH = 200;
export const VIEW_COOKIE = "teacat-view";

export const DEFAULT_SORT = "numberOfReviews:desc";
export const RELEVANCE_SORT = "relevance:desc";

export const SORT_OPTIONS: { value: string; label: string }[] = [
  { value: "numberOfReviews:desc", label: "Most reviewed" },
  { value: "averageRating:desc", label: "Highest rated" },
  { value: "createdAt:desc", label: "Newest" },
  { value: "epubUpdatedAt:desc", label: "Recently updated" },
  { value: "title:asc", label: "Title A to Z" },
  { value: "price:asc", label: "Price, low to high" },
  { value: "price:desc", label: "Price, high to low" },
  { value: "availableCopies:desc", label: "Most copies available" },
  { value: "wordCount:desc", label: "Longest" },
];

export const STATUS_OPTIONS: { value: StatusParam; label: string }[] = [
  { value: "", label: "All" },
  { value: "new", label: "New" },
  { value: "ongoing", label: "Ongoing" },
  { value: "completed", label: "Completed" },
];

export const RATING_OPTIONS: { value: number; label: string }[] = [
  { value: 0, label: "Any rating" },
  { value: 4, label: "4 stars and up" },
  { value: 3, label: "3 stars and up" },
];

const STATUS_TO_API: Record<Exclude<StatusParam, "">, BookStatusFilter> = {
  new: "new-books",
  ongoing: "ongoing-books",
  completed: "completed-books",
};

const OBJECT_ID = /^[a-f0-9]{24}$/i;
const SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/;

export const defaultSortFor = (q: string) => (q ? RELEVANCE_SORT : DEFAULT_SORT);

/** Sort options for the select; "Best match" only exists while searching. */
export function sortOptionsFor(q: string) {
  return q ? [{ value: RELEVANCE_SORT, label: "Best match" }, ...SORT_OPTIONS] : SORT_OPTIONS;
}

type Params = { get(name: string): string | null };

/** Read filters from any `URLSearchParams`-like object. Unknown values fall back to defaults. */
export function parseFilters(params: Params): Filters {
  const q = (params.get("q") ?? "").trim().slice(0, MAX_QUERY_LENGTH);

  const tags = Array.from(
    new Set(
      (params.get("tags") ?? "")
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter((t) => SLUG.test(t)),
    ),
  ).slice(0, 12);

  const statusRaw = params.get("status") ?? "";
  const status: StatusParam = statusRaw === "new" || statusRaw === "ongoing" || statusRaw === "completed" ? statusRaw : "";

  const ratingRaw = Number(params.get("minRating"));
  const minRating = Number.isFinite(ratingRaw) && ratingRaw >= 1 && ratingRaw <= 5 ? Math.round(ratingRaw) : 0;

  const authorRaw = (params.get("author") ?? "").replace(/[[\]"]/g, "").trim();
  const author = OBJECT_ID.test(authorRaw) ? authorRaw : "";

  const sortRaw = params.get("sort") ?? "";
  const sort = sortOptionsFor(q).some((o) => o.value === sortRaw) ? sortRaw : defaultSortFor(q);

  const pageRaw = Number(params.get("page"));
  const page = Number.isFinite(pageRaw) && pageRaw >= 2 ? Math.min(Math.floor(pageRaw) - 1, 999) : 0;

  const viewRaw = params.get("view");
  const view: View | null = viewRaw === "grid" || viewRaw === "list" ? viewRaw : null;

  return {
    q,
    tags,
    status,
    available: params.get("available") === "1" || params.get("available") === "true",
    minRating,
    author,
    sort,
    page,
    view,
  };
}

/** Fixed parameter order, defaults omitted. Returns "" or "?a=b&…". */
export function serializeFilters(f: Filters): string {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  if (f.tags.length) sp.set("tags", f.tags.join(","));
  if (f.status) sp.set("status", f.status);
  if (f.available) sp.set("available", "1");
  if (f.minRating) sp.set("minRating", String(f.minRating));
  if (f.author) sp.set("author", f.author);
  if (f.sort !== defaultSortFor(f.q)) sp.set("sort", f.sort);
  if (f.page > 0) sp.set("page", String(f.page + 1));
  if (f.view) sp.set("view", f.view);
  const s = sp.toString();
  return s ? `?${s}` : "";
}

/** How many filters (not search, sort or paging) are narrowing the list. */
export function filterCount(f: Filters): number {
  return f.tags.length + (f.status ? 1 : 0) + (f.available ? 1 : 0) + (f.minRating ? 1 : 0) + (f.author ? 1 : 0);
}

export const hasAnyFilter = (f: Filters) => filterCount(f) > 0 || !!f.q;

export const limitFor = (view: View) => (view === "list" ? LIST_LIMIT : GRID_LIMIT);

/** The cache key: every input that changes the result set. */
export function resultKey(f: Filters, view: View): string {
  return serializeFilters({ ...f, view });
}

/** The API URL for a filter set. Without a sort the API ranks text matches by relevance. */
export function bookListUrl(f: Filters, view: View): string {
  const limit = limitFor(view);
  const query: BookListQuery = {
    limit,
    skip: f.page * limit,
    sort: f.sort,
    status: f.status ? STATUS_TO_API[f.status] : null,
    author: f.author || null,
    text: f.q || null,
    slugs: f.tags,
    available: f.available,
    minRating: f.minRating || null,
  };
  const url = routes.book.list(query);
  return f.sort === RELEVANCE_SORT ? url.replace(/([?&])sort=[^&]*&?/, "$1").replace(/[?&]$/, "") : url;
}

export type CatalogueBook = {
  _id: string;
  title: string;
  mainImage?: string;
  author?: { _id: string; name?: string; avatar?: string } | string | null;
  description?: string;
  tags?: { title: string; slug: string }[];
  price?: number;
  totalCopies?: number;
  availableCopies?: number;
  averageRating?: number;
  numberOfReviews?: number;
  isCompleted?: boolean;
  /** Present only on the caller's current loan. */
  myData?: { dueDate?: string };
};

export type CatalogueResult = {
  books: CatalogueBook[];
  count: number;
  borrowedBook?: { _id?: string; book?: string } | null;
  boughtBooks?: ({ _id?: string; book?: string } | null)[] | null;
};

export type InitialCatalogue = { key: string; result?: CatalogueResult; error?: string };

export type TagInfo = { title: string; slug: string; bookCount: number };

export type AuthorInfo = { id: string; name: string; avatar?: string };

/** "fantasy-books" fallback title for a slug the tag list does not know. */
export function slugTitle(slug: string) {
  return slug
    .split("-")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}
