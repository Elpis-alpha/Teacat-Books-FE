// Server only: called from app/page.tsx.
import routes from "@/source/api/routes";
import { authorOf } from "@/source/lib/format";
import type { DemoDates, HeroBook, HomeBook, HomeData, HomeTag } from "./types";

/** Seconds the home HTML may be reused (no auth cookie is sent, so it is the same for everyone). */
export const HOME_REVALIDATE = 120;

const DAY = 86_400_000;

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { next: { revalidate: HOME_REVALIDATE } });
    if (!res.ok) return null;
    const body: unknown = await res.json();
    if (!body || typeof body !== "object" || "error" in body && (body as { error?: unknown }).error) return null;
    return body as T;
  } catch {
    return null;
  }
}

type HomeResponse = {
  featured?: HomeBook[];
  newArrivals?: HomeBook[];
  backSoon?: HomeBook[];
  tags?: HomeTag[];
};

type ListResponse = { books?: HomeBook[] };
type CopiesResponse = { copies?: { copyNumber: number }[] };

/** Noon UTC today, so "today" prints as the same date in every time zone. */
function demoDates(): DemoDates {
  const now = new Date();
  const noon = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 12);
  const at = (days: number) => new Date(noon + days * DAY).toISOString();
  return {
    today: at(0),
    inFourteenDays: at(14),
    fiveDaysAgo: at(-5),
    nineDaysFromNow: at(9),
    tenDaysAgo: at(-10),
    fourDaysFromNow: at(4),
    threeDaysAgo: at(-3),
  };
}

/** Lowest copy number on the shelf, for the hero's preview slip. */
async function lowestFreeCopy(book: HomeBook): Promise<number> {
  const total = book.totalCopies ?? 0;
  const available = book.availableCopies ?? 0;
  // A sensible guess if the lookup fails: copies go out lowest first.
  const guess = available > 0 ? Math.max(1, total - available + 1) : 1;
  if (available <= 0) return guess;
  const res = await getJson<CopiesResponse>(
    routes.book.copies(1, 0, "copyNumber:asc", book._id, false, null),
  );
  return res?.copies?.[0]?.copyNumber ?? guess;
}

async function heroFrom(featured: HomeBook[]): Promise<HeroBook[]> {
  const five = featured.slice(0, 5);
  const numbers = await Promise.all(five.map(lowestFreeCopy));
  return five.map((b, i) => ({
    _id: b._id,
    title: b.title,
    author: authorOf(b)?.name ?? null,
    mainImage: b.mainImage,
    totalCopies: b.totalCopies ?? 0,
    availableCopies: b.availableCopies ?? 0,
    copyNumber: numbers[i],
  }));
}

/**
 * Everything the home page needs, in one call to `GET /book/home`. If that
 * fails, falls back to two catalogue queries (featured, newest) and the page
 * renders without the tag and "back soon" sections.
 */
export async function getHomeData(): Promise<HomeData> {
  const dates = demoDates();
  const home = await getJson<HomeResponse>(routes.book.home);

  if (home) {
    const featured = home.featured ?? [];
    return {
      status: "ok",
      hero: await heroFrom(featured),
      featured: featured.slice(0, 8),
      newArrivals: (home.newArrivals ?? []).slice(0, 12),
      backSoon: (home.backSoon ?? []).slice(0, 6),
      tags: home.tags ?? [],
      dates,
    };
  }

  const [featuredRes, newestRes] = await Promise.all([
    getJson<ListResponse>(
      routes.book.list({ limit: 8, skip: 0, sort: "numberOfReviews:desc", featured: true }),
    ),
    getJson<ListResponse>(routes.book.list({ limit: 12, skip: 0, sort: "createdAt:desc" })),
  ]);

  if (!featuredRes && !newestRes) {
    return { status: "error", hero: [], featured: [], newArrivals: [], backSoon: [], tags: [], dates };
  }

  const featured = featuredRes?.books ?? [];
  return {
    status: "fallback",
    hero: await heroFrom(featured),
    featured,
    newArrivals: newestRes?.books ?? [],
    backSoon: [],
    tags: [],
    dates,
  };
}
