import { BookObject, CopyMarks, fitDisplay, fonts, ShelfEdge, Stars, Wordmark } from "./parts";
import { og } from "./theme";

export type BookCardData = {
  title: string;
  author?: string;
  /** Cover as a data URI, or null for the typeset cover. */
  cover: string | null;
  tags: string[];
  averageRating: number;
  numberOfReviews: number;
  totalCopies: number;
  availableCopies: number;
};

const COVER_W = 280;
const PANEL_W = 470;
const TEXT_W = 586;

/** Book share card: the book standing on a shelf at left, its details at right. */
/** Typographic apostrophes in titles ("Hero's" to "Hero’s"). */
const curly = (s: string) => s.replace(/(\w)'(\w)/g, "$1\u2019$2");

export default function BookCard({ book: raw, cat }: { book: BookCardData; cat: string }) {
  const book = { ...raw, title: curly(raw.title) };
  const { size, lines } = fitDisplay(book.title, TEXT_W, 3, [76, 70, 64, 58, 52, 48, 44, 40]);
  const rating = Math.round(book.averageRating * 10) / 10;
  const reviews = book.numberOfReviews;

  return (
    <div style={{ width: "100%", height: "100%", display: "flex", background: og.paper, fontFamily: fonts.SANS }}>
      {/* the shelf */}
      <div
        style={{
          width: PANEL_W,
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "flex-end",
          background: og.paperSunk,
          borderRight: `1px solid ${og.line}`,
          paddingBottom: 62,
        }}
      >
        <BookObject src={book.cover} title={book.title} author={book.author} width={COVER_W} />
        <ShelfEdge width={PANEL_W} style={{ marginTop: 0 }} />
      </div>

      {/* the details */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          padding: "64px 80px 56px 64px",
        }}
      >
        <div style={{ display: "flex", gap: 10, height: 38 }}>
          {book.tags.slice(0, 3).map((t) => (
            <div
              key={t}
              style={{
                display: "flex",
                alignItems: "center",
                height: 38,
                padding: "0 16px",
                borderRadius: 999,
                background: og.leafSoft,
                color: og.leaf,
                fontSize: 19,
                fontWeight: 600,
              }}
            >
              {t}
            </div>
          ))}
        </div>

        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center" }}>
          <div
            style={{
              display: "block",
              fontFamily: fonts.DISPLAY,
              fontSize: size,
              lineHeight: 1.06,
              letterSpacing: "-0.015em",
              color: og.ink,
              lineClamp: 3,
              width: TEXT_W,
            }}
          >
            {book.title}
          </div>
          {book.author ? (
            <div style={{ display: "flex", marginTop: lines > 2 ? 18 : 22, fontSize: 30, color: og.ink2 }}>
              {`by ${book.author}`}
            </div>
          ) : null}
          {reviews > 0 ? (
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 22, fontSize: 24, color: og.ink3 }}>
              <Stars rating={book.averageRating} size={26} />
              <span style={{ fontWeight: 600, color: og.ink }}>{rating.toFixed(1)}</span>
              <span>{reviews === 1 ? "from 1 review" : `from ${reviews} reviews`}</span>
            </div>
          ) : null}
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          {book.totalCopies > 0 ? (
            <CopyMarks total={book.totalCopies} available={book.availableCopies} markW={9} markH={30} gap={6} fontSize={24} />
          ) : (
            <div style={{ display: "flex" }} />
          )}
          <Wordmark cat={cat} size={30} />
        </div>
      </div>
    </div>
  );
}
