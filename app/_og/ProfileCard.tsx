import { BookObject, fitDisplay, fonts, ShelfEdge, Wordmark } from "./parts";
import { og } from "./theme";

export type ProfileCardData = {
  name: string;
  /** Avatar as a data URI, or null for initials. */
  avatar: string | null;
  isAuthor: boolean;
  bookCount: number;
  reviews: number;
  averageRating: number;
  /** Up to four books for the shelf, covers as data URIs (null = typeset). */
  shelf: { title: string; cover: string | null }[];
};

const AVATAR = 148;

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase() || "T";
}

/** Author (or reader) share card: portrait and name at left, their shelf at right. */
export default function ProfileCard({ person, cat }: { person: ProfileCardData; cat: string }) {
  const hasShelf = person.isAuthor && person.shelf.length > 0;
  const textW = hasShelf ? 580 : 900;
  // One line when it fits at a generous size, else two.
  const one = fitDisplay(person.name, textW, 1, [80, 72, 64, 58]);
  const size = one.lines === 1 ? one.size : fitDisplay(person.name, textW, 2, [64, 58, 52, 46, 42]).size;
  const role = person.isAuthor ? "Author on Teacat Books" : "Reader on Teacat Books";
  const books = person.bookCount === 1 ? "1 book in the library" : `${person.bookCount} books in the library`;
  const rating =
    person.reviews > 0
      ? `${(Math.round(person.averageRating * 10) / 10).toFixed(1)} average from ${person.reviews} ${person.reviews === 1 ? "review" : "reviews"}`
      : null;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: og.paper,
        fontFamily: fonts.SANS,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "64px 0 60px 80px" }}>
        <Wordmark cat={cat} size={34} />

        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center" }}>
          <div
            style={{
              display: "flex",
              width: AVATAR,
              height: AVATAR,
              borderRadius: 999,
              overflow: "hidden",
              background: og.leafSoft,
              border: `6px solid ${og.card}`,
              boxShadow: "0 2px 4px rgba(20,35,28,0.08), 0 14px 30px -10px rgba(20,35,28,0.30)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {person.avatar ? (
              <img src={person.avatar} width={AVATAR - 12} height={AVATAR - 12} alt="" style={{ objectFit: "cover" }} />
            ) : (
              <div style={{ display: "flex", fontFamily: fonts.DISPLAY, fontSize: 56, color: og.leaf }}>
                {initials(person.name)}
              </div>
            )}
          </div>

          <div
            style={{
              display: "block",
              marginTop: 28,
              width: textW,
              fontFamily: fonts.DISPLAY,
              fontSize: size,
              lineHeight: 1.04,
              letterSpacing: "-0.015em",
              color: og.ink,
              lineClamp: 2,
            }}
          >
            {person.name}
          </div>
          <div style={{ display: "flex", marginTop: 12, fontSize: 30, color: og.ink2 }}>{role}</div>
        </div>

        {person.isAuthor ? (
          <div style={{ display: "flex", gap: 28, fontSize: 24, color: og.ink3 }}>
            <span style={{ display: "flex" }}>
              <span style={{ fontWeight: 600, color: og.ink }}>{books.split(" ")[0]}</span>
              <span>&nbsp;{books.split(" ").slice(1).join(" ")}</span>
            </span>
            {rating ? <span style={{ display: "flex" }}>{rating}</span> : null}
          </div>
        ) : null}
      </div>

      {hasShelf ? (
        <div
          style={{
            width: 500,
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-end",
            alignItems: "center",
            background: og.paperSunk,
            borderLeft: `1px solid ${og.line}`,
            paddingBottom: 120,
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-end", gap: 16 }}>
            {person.shelf.slice(0, 3).map((b, i) => (
              <BookObject
                key={i}
                src={b.cover}
                title={b.title}
                width={i === 1 ? 142 : 126}
              />
            ))}
          </div>
          <ShelfEdge width={500} />
        </div>
      ) : null}
    </div>
  );
}
