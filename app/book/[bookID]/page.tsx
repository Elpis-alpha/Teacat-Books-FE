import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import BookPage from "@/source/components/books/BookPage";
import type {
  BookOneResponse,
  BookPageData,
  OtherLoan,
  TocResponse,
} from "@/source/components/books/book/types";
import { fetchAllCopies } from "@/source/components/books/book/utils";
import type { BookCardBook } from "@/source/components/ui";
import { host, tokenCookieName } from "@/source/config";
import { authorOf } from "@/source/lib/format";

const isId = (id: string | undefined) => !!id && /^[a-f0-9]{24}$/i.test(id);

async function token() {
  const store = await cookies();
  return store.get(tokenCookieName)?.value;
}

/** One `book.one` call per request, shared by the metadata and the page. */
const getBook = cache(async (bookID: string) => {
  const res = await getApiJson<BookOneResponse>(routes.book.one(bookID), await token());
  if (res.error || !res.book) return { ok: false as const, error: res.error, message: res.errorMessage };
  return { ok: true as const, data: res as BookOneResponse };
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ bookID: string }>;
}): Promise<Metadata> {
  const { bookID } = await params;
  if (!isId(bookID)) return { title: "Book not found" };
  const res = await getBook(bookID);
  if (!res.ok) return { title: "Book not found" };

  const { book } = res.data;
  const author = authorOf(book);
  const created = new Date(book.createdAt);
  const description = (book.description || "").slice(0, 300);
  return {
    title: book.title,
    description,
    authors: author ? [{ name: author.name, url: `${host}/profile/${author.id}` }] : undefined,
    category: "book",
    openGraph: {
      type: "book",
      title: book.title,
      description,
      images: [book.mainImage, book.coverImage].filter(Boolean),
      authors: author ? [author.name] : undefined,
      releaseDate: isNaN(created.getTime()) ? undefined : created.toISOString(),
      tags: book.tags?.map((t) => t.title),
    },
  };
}

export default async function Page({ params }: { params: Promise<{ bookID: string }> }) {
  const { bookID } = await params;
  if (!isId(bookID)) notFound();

  const res = await getBook(bookID);
  if (!res.ok) {
    // A failed connection goes to the error boundary (with retry); every API
    // answer (unknown book, withdrawn for this viewer) is "not on the shelf".
    if (res.error === "failed-to-connect") throw new Error(res.message);
    notFound();
  }

  const data = res.data;
  const myData = data.myData ?? {};
  const signedIn = myData.canReview !== undefined;
  const tok = signedIn ? await token() : undefined;

  const [toc, related, copies, otherLoan] = await Promise.all([
    getApiJson<TocResponse>(routes.book.toc(bookID)).then((r) => (r.error || !r.chapters ? null : (r as TocResponse))),
    getApiJson<{ books: BookCardBook[] }>(routes.book.related(bookID, 8)).then((r) =>
      r.error || !Array.isArray(r.books) ? [] : r.books,
    ),
    fetchAllCopies(bookID),
    signedIn && !myData.borrowed && !myData.bought
      ? getApiJson<{
          books: { borrowed: { copy: { holdEndDate?: string }; book: { _id: string; title: string } } | null };
        }>(routes.book.mine(1, 0, "createdAt:desc", false), tok).then((r): OtherLoan => {
          const b = r.error ? null : r.books?.borrowed;
          if (!b || !b.book || b.book._id === bookID) return null;
          return { bookId: b.book._id, title: b.book.title, dueAt: b.copy?.holdEndDate };
        })
      : Promise.resolve(null),
  ]);

  const pageData: BookPageData = {
    ...data,
    myData,
    nextDueBack: data.nextDueBack ?? null,
    toc,
    related,
    copies,
    otherLoan,
    signedIn,
  };

  return <BookPage data={pageData} />;
}
