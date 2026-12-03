import { host } from "@/source/config";
import { CopyMarks, fonts, ShelfEdge, Wordmark } from "./parts";
import { og } from "./theme";

/** Public domain for the card footer, or null on localhost/preview hosts. */
export function displayHost() {
  try {
    const h = new URL(host).hostname.replace(/^www\./, "");
    return /^(localhost|127\.|0\.0\.0\.0)/.test(h) ? null : h;
  } catch {
    return null;
  }
}

/** Twelve copies, seven on the shelf, spread as they would be on a real shelf. */
const SHELF = [true, true, false, true, false, true, true, false, true, false, false, true];

/** Site default card: also the fallback for a missing book or profile. */
export default function SiteCard({ cat }: { cat: string }) {
  const domain = displayHost();
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: og.paper,
        padding: "64px 80px 0 80px",
        fontFamily: fonts.SANS,
      }}
    >
      <Wordmark cat={cat} size={38} />

      <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 640, marginTop: -8 }}>
          <div
            style={{
              display: "block",
              fontFamily: fonts.DISPLAY,
              fontSize: 86,
              lineHeight: 1.0,
              letterSpacing: "-0.02em",
              color: og.ink,
            }}
          >
            Every copy has a number.
          </div>
          <div
            style={{
              display: "block",
              marginTop: 30,
              fontSize: 29,
              lineHeight: 1.42,
              color: og.ink2,
              width: 600,
            }}
          >
            Borrow a numbered copy for 14 days, or buy the book to keep.
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", width: 340, marginTop: 40 }}>
          <div style={{ display: "flex", paddingLeft: 26 }}>
            <CopyMarks total={12} available={7} pattern={SHELF} markW={14} markH={112} gap={11} showLabel={false} />
          </div>
          <ShelfEdge width={340} />
          <div style={{ display: "flex", marginTop: 16, paddingLeft: 26, fontSize: 26, color: og.ink2 }}>
            <span style={{ fontWeight: 600, color: og.ink }}>7 of 12</span>
            <span>&nbsp;on the shelf</span>
          </div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderTop: `1px solid ${og.line}`,
          height: 76,
          fontSize: 22,
          color: og.ink3,
        }}
      >
        <div style={{ display: "flex" }}>A lending library for independent fiction</div>
        {domain ? <div style={{ display: "flex", fontWeight: 500, color: og.ink2 }}>{domain}</div> : null}
      </div>
    </div>
  );
}
