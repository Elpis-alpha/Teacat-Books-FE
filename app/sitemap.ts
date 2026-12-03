import type { MetadataRoute } from "next";
import routes from "@/source/api/routes";
import { host } from "@/source/config";

export const revalidate = 3600;

const base = host.replace(/\/$/, "");

/** The API caps every list at 20 per page. */
const PAGE = 20;
/** Safety stop: 50 pages of 20. */
const MAX_PAGES = 50;

type ListedBook = { _id: string; updatedAt?: string };
type ListedUser = { _id: string; booksCount?: number };

/** Every page of a paginated list; stops quietly on the first failure. */
async function collect<T>(url: (skip: number) => string, key: "books" | "users"): Promise<T[]> {
  const out: T[] = [];
  try {
    for (let page = 0; page < MAX_PAGES; page++) {
      const res = await fetch(url(page * PAGE), {
        headers: { "Content-Type": "application/json" },
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) break;
      const json = (await res.json()) as Record<string, unknown> & { error?: unknown };
      const items = json[key];
      if (json.error || !Array.isArray(items)) break;
      out.push(...(items as T[]));
      if (items.length < PAGE) break;
    }
  } catch {
    // API unavailable or slow: keep what we have.
  }
  return out;
}

/**
 * Static routes, every listed book (`lastModified` from `updatedAt`) and every
 * author with at least one listed book. Never throws: if the API is down the
 * static routes still ship.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${base}/books`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/colophon`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/terms`, changeFrequency: "yearly", priority: 0.2 },
  ];

  const [books, authors] = await Promise.all([
    collect<ListedBook>((skip) => routes.book.list({ limit: PAGE, skip, sort: "createdAt:desc" }), "books"),
    collect<ListedUser>((skip) => routes.user.all(PAGE, skip, "createdAt:desc", true, null), "users"),
  ]);

  const seen = new Set<string>();
  const unique = <T extends { _id: string }>(items: T[]) =>
    items.filter((i) => i._id && !seen.has(i._id) && seen.add(i._id));

  return [
    ...staticRoutes,
    ...unique(books).map((b) => {
      const updated = b.updatedAt ? new Date(b.updatedAt) : null;
      return {
        url: `${base}/book/${b._id}`,
        lastModified: updated && !isNaN(updated.getTime()) ? updated : undefined,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      };
    }),
    ...unique(authors)
      .filter((u) => (u.booksCount ?? 0) > 0)
      .map((u) => ({
        url: `${base}/profile/${u._id}`,
        changeFrequency: "weekly" as const,
        priority: 0.5,
      })),
  ];
}
