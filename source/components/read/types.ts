/** Data the reader works with (shapes of `/book/chapter` and `/book/one`). */

export type ReaderAuthor = { _id: string; name: string; avatar?: string } | string | null | undefined;

export interface ReaderBook {
  _id: string;
  title: string;
  description?: string;
  mainImage?: string;
  author?: ReaderAuthor;
  price?: number;
  helioPayLinkID?: string;
  totalCopies?: number;
  withdrawn?: boolean;
}

export interface ReaderChapterMeta {
  _id: string;
  chapterNumber: number;
  title: string;
  wordCount: number;
}

export interface ReaderPreChapter {
  _id: string;
  chapterNumber: number;
  title: string;
  text: string;
}

export interface ReaderSession {
  currentChapter: number;
  chapterProgressPercent?: number;
  lastReadAt?: string;
  updatedAt?: string;
}

export interface ReaderLoan {
  copyNumber: number;
  borrowedAt: string;
  dueAt: string;
}

/** What the server page hands to the client reader. */
export interface ReaderInitialData {
  book: ReaderBook;
  chapters: ReaderChapterMeta[];
  preChapters: ReaderPreChapter[];
  session: ReaderSession;
  bookmarks: number[];
  access: "borrowed" | "bought" | "other";
  loan: ReaderLoan | null;
  canReview: boolean;
}

export type ChapterStatus = "idle" | "loading" | "loaded" | "error";

export interface ChapterState {
  status: ChapterStatus;
  /** Sanitised HTML (set once, when loaded). */
  html?: string;
  error?: string;
}

export function authorName(a: ReaderAuthor): string | null {
  if (a && typeof a === "object" && typeof a.name === "string") return a.name;
  return null;
}
