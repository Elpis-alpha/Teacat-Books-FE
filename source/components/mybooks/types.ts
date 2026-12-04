import type { BookCopyInterface, BookInterface } from "@/source/types/states";

export type ReadingProgress = {
  currentChapter: number;
  totalChapters: number;
  percentComplete: number;
  lastReadAt: string;
  /** The current chapter's title, when known (from the table of contents). */
  chapterTitle?: string;
} | null;

export type MineBook = BookInterface & { withdrawn?: boolean };

export type LoanData = {
  copy: BookCopyInterface;
  book: MineBook;
  progress: ReadingProgress;
};

export type OwnedItem = {
  book: MineBook;
  bought: { _id: string; createdAt: string };
  epubURL?: string;
  progress: ReadingProgress;
};

export type MineResponse = {
  books: { borrowed: LoanData | null; bought: OwnedItem[] };
  count: number;
};

export type HistoryItem = {
  _id: string;
  book: {
    _id: string;
    title: string;
    mainImage: string;
    author?: { _id: string; name: string; avatar: string };
    withdrawn?: boolean;
  } | null;
  bookTitle: string;
  copyNumber: number;
  borrowedAt: string;
  dueAt: string;
  returnedAt: string | null;
  current: boolean;
  wasOverdue: boolean;
};

export type MeResponse = {
  user: { createdAt?: string; borrowLockdownEndsAt?: string };
  stats?: { borrowed?: number; bought?: number; reviews?: number };
};
