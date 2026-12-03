import type { BookCardBook } from "@/source/components/ui";

/** A book as `/book/home` returns it (author populated). */
export type HomeBook = BookCardBook & {
  coverImage?: string;
  featured?: boolean;
  createdAt?: string;
  /** Only on `backSoon`: earliest due date among the held copies (may be null). */
  nextDueBack?: string | null;
};

export type HomeTag = { title: string; slug: string; bookCount: number };

/** One book in the hero stack, with the copy its preview slip shows. */
export type HeroBook = {
  _id: string;
  title: string;
  author: string | null;
  mainImage?: string;
  totalCopies: number;
  availableCopies: number;
  /** Lowest copy number on the shelf (or 1 when every copy is out). */
  copyNumber: number;
};

/**
 * Dates for the illustrative slips, computed once on the server at noon UTC so
 * they read the same day in every time zone (no hydration mismatch).
 */
export type DemoDates = {
  today: string;
  inFourteenDays: string;
  /** For the "returned" example slip and the day-5 loan meter. */
  fiveDaysAgo: string;
  nineDaysFromNow: string;
  tenDaysAgo: string;
  fourDaysFromNow: string;
  threeDaysAgo: string;
};

export type HomeData = {
  /** ok: `/book/home`; fallback: two `/book/all` queries (no tags, no back soon); error: nothing loaded. */
  status: "ok" | "fallback" | "error";
  hero: HeroBook[];
  featured: HomeBook[];
  newArrivals: HomeBook[];
  backSoon: HomeBook[];
  tags: HomeTag[];
  dates: DemoDates;
};

/** A reading session from `GET /book/reading`. */
export type ReadingSession = {
  book: {
    _id: string;
    title: string;
    mainImage?: string;
    author?: { _id: string; name?: string } | string | null;
    withdrawn?: boolean;
  };
  access: "borrowed" | "bought" | string;
  currentChapter: number;
  chapterTitle?: string;
  totalChapters: number;
  chapterProgressPercent?: number;
  percentComplete: number;
  lastReadAt?: string;
  dueAt?: string;
};
