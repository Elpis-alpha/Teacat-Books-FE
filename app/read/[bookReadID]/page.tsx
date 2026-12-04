import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { cache } from "react";
import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import ReaderPage from "@/source/components/read/ReaderPage";
import { LoadErrorState, NoAccessState, NotFoundState, SignedOutState } from "@/source/components/read/ReaderStates";
import type {
  ReaderBook,
  ReaderChapterMeta,
  ReaderInitialData,
  ReaderPreChapter,
  ReaderSession,
} from "@/source/components/read/types";
import { tokenCookieName } from "@/source/config";
import { parseReaderSettings, READ_THEME_COOKIE, readerStyleVars } from "@/source/helpers/read";

type Params = { params: Promise<{ bookReadID: string }> };

type ChapterZero = {
  book: ReaderBook;
  chapters: ReaderChapterMeta[];
  readingSession: ReaderSession;
  bookmarks: number[];
  preChapters: ReaderPreChapter[];
};

type BookOne = {
  book: ReaderBook;
  myData?: {
    borrowed?: { copyNumber: number; holdStartDate: string; holdEndDate: string } | null;
    bought?: unknown;
    canReview?: boolean | string;
  } | null;
};

const ID = /^[a-f0-9]{24}$/i;

/** One request per page view, shared by metadata and the page. */
const load = cache(async (bookID: string, token: string) => {
  const [zero, one] = await Promise.all([
    getApiJson<ChapterZero>(routes.book.chapter(bookID, 0), token),
    getApiJson<BookOne>(routes.book.one(bookID), token),
  ]);
  return { zero, one };
});

async function tokenFromCookie() {
  return (await cookies()).get(tokenCookieName)?.value;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { bookReadID } = await params;
  const token = await tokenFromCookie();
  let title = "Reading";
  if (ID.test(bookReadID) && token) {
    const { zero, one } = await load(bookReadID, token);
    const t = zero.book?.title ?? one.book?.title;
    if (t) title = `Reading ${t}`;
  }
  return { title, robots: { index: false, follow: false } };
}

export async function generateViewport(): Promise<Viewport> {
  const s = parseReaderSettings((await cookies()).get(READ_THEME_COOKIE)?.value);
  const bg = readerStyleVars(s)["--r-bg"];
  return {
    themeColor: bg
      ? bg
      : [
          { media: "(prefers-color-scheme: light)", color: "#FBF8EF" },
          { media: "(prefers-color-scheme: dark)", color: "#0E1512" },
        ],
  };
}

function classify(message: string | undefined) {
  const m = message ?? "";
  if (/not authenticated|authentication failed/i.test(m)) return "auth";
  if (/do not have access|forbidden/i.test(m)) return "access";
  if (/not found|invalid book/i.test(m)) return "missing";
  return "other";
}

/** Hide the text until a #chapter-n link is positioned (no flash of the title page). */
const POSITIONING_SCRIPT = `try{if(/^#chapter-\\d+$/.test(location.hash))document.documentElement.setAttribute("data-reader-positioning","")}catch(e){}`;

export default async function ReadPage({ params }: Params) {
  const { bookReadID } = await params;
  if (!ID.test(bookReadID)) return <NotFoundState />;

  const token = await tokenFromCookie();
  if (!token) return <SignedOutState />;

  const { zero, one } = await load(bookReadID, token);

  if (zero.error || !zero.book || !Array.isArray(zero.chapters)) {
    const kind = classify(zero.errorMessage);
    if (kind === "auth") return <SignedOutState />;
    if (kind === "missing") return <NotFoundState />;
    if (kind === "access") {
      const b = one.error ? undefined : one.book;
      // The chapter route answers "no access" for ids that do not exist; /book/one tells them apart.
      if (!b) return <NotFoundState />;
      return (
        <NoAccessState
          bookID={bookReadID}
          title={b?.title}
          mainImage={b?.mainImage}
          canBuy={!!b && !b.withdrawn && typeof b.price === "number"}
          price={b?.price}
          helioPayLinkID={b?.helioPayLinkID}
        />
      );
    }
    return <LoadErrorState message={zero.errorMessage} />;
  }

  // Price, pay link and the loan come from /book/one; the reader still opens without them.
  const details = one.error ? null : one;
  const borrowed = details?.myData?.borrowed;
  const data: ReaderInitialData = {
    book: { ...(details?.book ?? {}), ...zero.book, _id: bookReadID },
    chapters: zero.chapters.filter((c) => Number.isInteger(c.chapterNumber) && c.chapterNumber > 0),
    preChapters: Array.isArray(zero.preChapters) ? zero.preChapters : [],
    session: zero.readingSession ?? { currentChapter: 1, chapterProgressPercent: 0 },
    bookmarks: Array.isArray(zero.bookmarks) ? zero.bookmarks.filter((n) => Number.isInteger(n)) : [],
    access: borrowed ? "borrowed" : details?.myData?.bought ? "bought" : "other",
    loan: borrowed
      ? { copyNumber: borrowed.copyNumber, borrowedAt: borrowed.holdStartDate, dueAt: borrowed.holdEndDate }
      : null,
    canReview: details?.myData?.canReview === true,
  };

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: POSITIONING_SCRIPT }} />
      <ReaderPage key={bookReadID} data={data} />
    </>
  );
}
