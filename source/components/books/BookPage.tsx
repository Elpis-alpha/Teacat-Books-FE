"use client";
import { useEffect } from "react";
import { Book, Callout, PageShell } from "@/source/components/ui";
import { authorOf } from "@/source/lib/format";
import { Banner, Description, TagRow, TitleBlock } from "./book/BookHero";
import { AboutBook, Contents, CopiesList, RelatedBooks } from "./book/BookSections";
import { LoanDesk } from "./book/LoanDesk";
import { MobileLoanBar } from "./book/MobileLoanBar";
import type { BookPageData } from "./book/types";
import { useLoanDesk } from "./book/useLoanDesk";
import { bookCache } from "./book/utils";
import ReviewsContainer from "./ReviewsContainer";

/**
 * /book/[bookID]. Three zones on lg+ (cover 3, main 6, sticky loan desk 3),
 * cover + main with the desk below the title on tablets, and a floating loan
 * bar on phones. All data arrives from the server page; mutations call
 * router.refresh(), so everything here is derived from props.
 */
const BookPage = ({ data }: { data: BookPageData }) => {
  const { book, myData } = data;
  const desk = useLoanDesk(data);
  const author = authorOf(book);
  const canRead = !!myData.bought || !!myData.borrowed;

  // Lets the borrow and buy dialogs show this book without refetching it.
  useEffect(() => {
    bookCache.set(book);
  }, [book]);

  const cover = (
    <Book
      src={book.mainImage}
      title={book.title}
      author={author?.name}
      size="xl"
      fluid
      vtName={`book-${book._id}`}
      priority
    />
  );

  return (
    <PageShell width="full" padded={false} className="pb-0">
      <Banner src={book.coverImage} />

      <div className="container-page relative">
        <div className="grid grid-cols-[9.25rem_minmax(0,1fr)] gap-x-5 md:grid-cols-[13.75rem_minmax(0,1fr)] md:gap-x-10 lg:grid-cols-12">
          {/* Cover: pulls up over the banner by about 40 % of its height. */}
          <div className="relative z-10 -mt-24 xs:-mt-28 md:row-span-2 md:-mt-36 lg:col-span-3 lg:col-start-1 lg:row-start-1 lg:-mt-52">
            {cover}
          </div>

          {/* Title block beside the cover (under it below 400 px). */}
          <div className="col-span-2 pt-5 xs:col-span-1 xs:pt-0 md:pt-2 lg:col-span-6 lg:col-start-4 lg:row-start-1 lg:pt-4">
            <TitleBlock book={book} compact />
          </div>

          {/* Shelves get the full width on phones. */}
          <TagRow book={book} className="col-span-2 mt-5 md:hidden" />

          <div className="col-span-2 mt-6 md:col-span-1 md:col-start-2 md:mt-6 lg:col-span-6 lg:col-start-4 lg:row-start-2">
            {book.withdrawn && (
              <Callout tone="tea" className="mb-6">
                {myData.bought
                  ? "This book was withdrawn by its author. You can still read your copy."
                  : "This book was withdrawn. Readers can no longer find, borrow or buy it; people who bought it keep their copy."}
              </Callout>
            )}
            <Description text={book.description} />
          </div>

          {/* Desk: full width under the hero on tablets, its own sticky column on desktop. */}
          <aside
            id="loan-desk"
            aria-label="Borrow or buy"
            className="hidden md:col-span-2 md:mt-10 md:block lg:col-span-3 lg:col-start-10 lg:row-span-3 lg:row-start-1 lg:mt-0 lg:pt-4"
          >
            <div className="lg:sticky lg:top-[calc(var(--topbar-h)+1.5rem)]">
              <LoanDesk desk={desk} />
            </div>
          </aside>

          <div className="col-span-2 mt-14 flex flex-col gap-14 md:mt-16 md:gap-16 lg:col-span-9 lg:col-start-1 lg:row-start-3">
            <AboutBook book={book} toc={data.toc} />
            <Contents toc={data.toc} bookId={book._id} canRead={canRead} />
            <CopiesList copies={data.copies} book={book} />
            <ReviewsContainer book={book} review={data.review} myData={myData} signedIn={data.signedIn} />
          </div>
        </div>
      </div>

      <RelatedBooks books={data.related} book={book} />
      <MobileLoanBar desk={desk} />
    </PageShell>
  );
};

export default BookPage;
