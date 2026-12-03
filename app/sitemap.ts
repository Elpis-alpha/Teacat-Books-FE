import type { MetadataRoute } from "next";
import routes from "@/source/api/routes";
import { host } from "@/source/config";

export const revalidate = 3600;

const base = host.replace(/\/$/, "");

type Listed = { _id: string; updatedAt?: string };

/** Static routes plus every catalogue book; tolerates the API being down. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${base}/books`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/colophon`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/terms`, changeFrequency: "yearly", priority: 0.2 },
  ];

  const books: Listed[] = [];
  try {
    const limit = 20;
    for (let page = 0; page < 50; page++) {
      const res = await fetch(routes.book.list({ limit, skip: page * limit, sort: "createdAt:desc" }), {
        next: { revalidate: 3600 },
      });
      const json = (await res.json()) as { books?: Listed[]; error?: string };
      if (!res.ok || json.error || !Array.isArray(json.books)) break;
      books.push(...json.books);
      if (json.books.length < limit) break;
    }
  } catch {
    // API unavailable: ship the static routes only.
  }

  return [
    ...staticRoutes,
    ...books.map((b) => ({
      url: `${base}/book/${b._id}`,
      lastModified: b.updatedAt ? new Date(b.updatedAt) : undefined,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
