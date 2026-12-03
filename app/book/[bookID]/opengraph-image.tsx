import { ImageResponse } from "next/og";
import { ogCat, ogFonts, ogImageUrl, remoteImage } from "@/app/_og/assets";
import BookCard from "@/app/_og/BookCard";
import { getOgBook } from "@/app/_og/data";
import SiteCard from "@/app/_og/SiteCard";
import { OG_HEADERS, OG_HEADERS_DEGRADED, OG_SIZE } from "@/app/_og/theme";
import { authorOf } from "@/source/lib/format";

export const alt = "Book cover, author and copies on the shelf at Teacat Books";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ bookID: string }> }) {
  const { bookID } = await params;
  const res = await getOgBook(bookID);
  // Unknown, withdrawn or API down: the site card, cached briefly.
  if (!res) {
    return new ImageResponse(<SiteCard cat={ogCat} />, { ...size, fonts: ogFonts(), headers: OG_HEADERS_DEGRADED });
  }

  const { book } = res;
  const cover = await remoteImage(ogImageUrl(book.mainImage, 560, "2:3"));
  // A cover that failed to load gets the typeset cover now and a retry soon.
  const headers = cover || !book.mainImage ? OG_HEADERS : OG_HEADERS_DEGRADED;
  const options = { ...size, fonts: ogFonts(), headers };
  return new ImageResponse(
    <BookCard
      cat={ogCat}
      book={{
        title: book.title,
        author: authorOf(book)?.name || undefined,
        cover,
        tags: (book.tags ?? []).map((t) => t.title).filter(Boolean),
        averageRating: Number(book.averageRating) || 0,
        numberOfReviews: Number(book.numberOfReviews) || 0,
        totalCopies: Number(book.totalCopies) || 0,
        availableCopies: Number(book.availableCopies) || 0,
      }}
    />,
    options,
  );
}
