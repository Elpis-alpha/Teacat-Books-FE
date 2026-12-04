import type { BookCardBook } from "@/source/components/ui";
import type { BookInterface, SimpleBookPageReview, SimpleUser } from "@/source/types/states";

/** `GET /book/one` book, with the fields added in API 1.1. */
export type PageBook = BookInterface & {
  totalChapters?: number;
  withdrawn?: boolean;
};

export type ReadingProgress = {
  currentChapter: number;
  totalChapters: number;
  percentComplete: number;
  lastReadAt: string;
  /** Filled in from the table of contents on the book page. */
  chapterTitle?: string;
} | null;

export type OwnReview = {
  _id: string;
  stars: number;
  reviewText?: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
} | null;

/** `myData` of `GET /book/one`. Empty object when signed out. */
export type PageMyData = {
  bought?: { _id: string; createdAt: string };
  borrowed?: {
    _id?: string;
    copyNumber: number;
    holdStartDate?: string;
    holdEndDate?: string;
  };
  canReview?: true | string;
  epubURL?: string;
  progress?: ReadingProgress;
  review?: OwnReview;
};

export type BookOneResponse = {
  book: PageBook;
  nextDueBack: string | null;
  review: SimpleBookPageReview;
  myData: PageMyData;
};

export type TocChapter = { chapterNumber: number; title: string; wordCount: number };
export type TocResponse = { chapters: TocChapter[]; totalChapters: number; totalWords: number };

export type CopyHolder = (SimpleUser & { keepBorrowHistoryPrivate?: boolean }) | "private" | string;

export type PageCopy = {
  _id: string;
  book: string;
  copyNumber: number;
  holder?: CopyHolder;
  holdStartDate?: string;
  holdEndDate?: string;
  /** The API hides the date: "on-cooldown" when the copy is resting. */
  cooldownReleaseDate?: string;
  /** ISO date the copy is back on the shelf; absent when no cooldown is active. */
  cooldownUntil?: string;
};

export type CopiesResponse = {
  copies: PageCopy[];
  count: number;
  hasBorrowed?: { _id: string } | false | null;
};

/** The caller's loan of another book (from `GET /book/mine`). */
export type OtherLoan = {
  bookId: string;
  title: string;
  dueAt?: string;
} | null;

/** Everything the server page hands to the client page. */
export type BookPageData = BookOneResponse & {
  toc: TocResponse | null;
  related: BookCardBook[];
  copies: PageCopy[] | null;
  otherLoan: OtherLoan;
  /** True when a token was sent and accepted (myData is populated). */
  signedIn: boolean;
};
