import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import BookPage from "@/source/components/books/BookPage";
import type {
  BookPageData,
  OtherLoan,
  TocResponse,
} from "@/source/components/books/book/types";
import { fetchAllCopies } from "@/source/components/books/book/utils";
import type { BookCardBook } from "@/source/components/ui";
import { host } from "@/source/config";
import { JsonLd } from "@/source/components/seo/JsonLd";
import { authorOf } from "@/source/lib/format";
import { abs, excerpt, pageMeta } from "@/source/lib/seo";

import { getBook, isId, token } from "./data";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ bookID: string }>;
}): Promise<Metadata> {
  const { bookID } = await params;
  // Resolved before the body streams, so a missing or withdrawn book is a real 404.
  if (!isId(bookID)) notFound();
  const res = await getBook(bookID);
  if (!res.ok) {
    if (res.error === "failed-to-connect") return { title: "Book" };
    notFound();
  }

  const { book } = res.data;
  const author = authorOf(book);
  const created = new Date(book.createdAt);
  const title = author?.name ? `${book.title} by ${author.name}` : book.title;
  const description = excerpt(book.description) || `${book.title} on Teacat Books.`;
  const path = `/book/${bookID}`;
  return {
    ...pageMeta({
      title,
      description,
      path,
      siteImage: false,
      // No `images`: the designed `opengraph-image` file in this folder is used.
      og: {
        type: "book",
        authors: author?.name ? [author.name] : undefined,
        releaseDate: isNaN(created.getTime()) ? undefined : created.toISOString(),
        tags: book.tags?.map((t) => t.title),
      },
    }),
    authors: author?.name ? [{ name: author.name, url: `${host}/profile/${author.id}` }] : undefined,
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

  const book = data.book;
  const author = authorOf(book);
  const firstTag = book.tags?.[0];
  const published = new Date(book.createdAt);
  const url = abs(`/book/${bookID}`);
  const image = book.mainImage || book.coverImage;
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "Book",
      name: book.title,
      url,
      ...(author?.name
        ? { author: { "@type": "Person", name: author.name, url: abs(`/profile/${author.id}`) } }
        : {}),
      ...(image ? { image } : {}),
      ...(book.description ? { description: book.description } : {}),
      ...(book.tags?.length ? { genre: book.tags.map((t) => t.title) } : {}),
      ...(isNaN(published.getTime()) ? {} : { datePublished: published.toISOString() }),
      ...(book.numberOfReviews > 0
        ? {
            aggregateRating: {
              "@type": "AggregateRating",
              ratingValue: Number(book.averageRating.toFixed(2)),
              ratingCount: book.numberOfReviews,
              bestRating: 5,
              worstRating: 1,
            },
          }
        : {}),
      offers: {
        "@type": "Offer",
        price: Number(book.price).toFixed(2),
        priceCurrency: "USD",
        availability: "https://schema.org/InStock",
        url,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Browse", item: abs("/books") },
        ...(firstTag
          ? [{ "@type": "ListItem", position: 2, name: firstTag.title, item: abs(`/books?tags=${encodeURIComponent(firstTag.slug)}`) }]
          : []),
        { "@type": "ListItem", position: firstTag ? 3 : 2, name: book.title, item: url },
      ],
    },
  ];

  return (
    <>
      <JsonLd data={ld} />
      <BookPage data={pageData} />
    </>
  );
}
