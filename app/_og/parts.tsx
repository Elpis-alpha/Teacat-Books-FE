import type { CSSProperties, ReactNode } from "react";
import { coverIndex, og, TYPESET_COVERS } from "./theme";

const DISPLAY = "Young Serif";
const SANS = "Instrument Sans";

/** The cat mark beside "Teacat" in Young Serif. */
export function Wordmark({ cat, size = 36 }: { cat: string; size?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: Math.round(size * 0.36) }}>
      <img src={cat} width={Math.round(size * 1.13)} height={Math.round(size * 1.3)} alt="" />
      <div
        style={{
          display: "flex",
          fontFamily: DISPLAY,
          fontSize: size,
          color: og.ink,
          letterSpacing: "-0.01em",
          lineHeight: 1,
        }}
      >
        Teacat
      </div>
    </div>
  );
}

/** One copy mark: filled leaf on the shelf, hollow `line-strong` when out. */
function Mark({ filled, w, h }: { filled: boolean; w: number; h: number }) {
  return (
    <div
      style={{
        display: "flex",
        width: w,
        height: h,
        borderRadius: 2,
        background: filled ? og.leaf : "transparent",
        border: filled ? "none" : `${Math.max(2, Math.round(w / 4))}px solid ${og.lineStrong}`,
      }}
    />
  );
}

/**
 * The `<CopyMarks>` row with its sentence. `pattern` overrides which marks are
 * filled (for the decorative site card); otherwise the first `available` are.
 */
export function CopyMarks({
  total,
  available,
  markW = 9,
  markH = 32,
  gap = 6,
  fontSize = 26,
  pattern,
  showLabel = true,
}: {
  total: number;
  available: number;
  markW?: number;
  markH?: number;
  gap?: number;
  fontSize?: number;
  pattern?: boolean[];
  showLabel?: boolean;
}) {
  const drawn = Math.min(total, 20);
  const filledDrawn = total > 20 ? Math.round((available / total) * 20) : available;
  const marks = pattern ?? Array.from({ length: drawn }, (_, i) => i < filledDrawn);

  let label: ReactNode;
  if (available > 1) {
    label = (
      <>
        <span style={{ fontWeight: 600, color: og.ink }}>{`${available} of ${total}`}</span>
        <span>&nbsp;on the shelf</span>
      </>
    );
  } else if (available === 1) {
    label = (
      <>
        <span style={{ fontWeight: 600, color: og.teaInk }}>Last copy</span>
        <span>&nbsp;on the shelf</span>
      </>
    );
  } else {
    label = <span style={{ fontWeight: 600, color: og.stamp }}>{`All ${total} out`}</span>;
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: Math.round(fontSize * 0.75) }}>
      <div style={{ display: "flex", alignItems: "center", gap }}>
        {marks.map((filled, i) => (
          <Mark key={i} filled={filled} w={markW} h={markH} />
        ))}
        {total > 20 ? (
          <div style={{ display: "flex", fontFamily: SANS, fontSize: fontSize * 0.8, color: og.ink3, marginLeft: 4 }}>
            {`+${total - 20}`}
          </div>
        ) : null}
      </div>
      {showLabel ? <div style={{ display: "flex", fontFamily: SANS, fontSize, color: og.ink2 }}>{label}</div> : null}
    </div>
  );
}

/** Five stars in tea, filled to `rating` (halves and fractions). */
export function Stars({ rating, size = 26 }: { rating: number; size?: number }) {
  const gap = Math.round(size * 0.18);
  const width = size * 5 + gap * 4;
  const fill = Math.max(0, Math.min(5, rating)) / 5;
  const star = (x: number) => {
    const cx = x + size / 2;
    const cy = size / 2;
    const R = size / 2;
    const r = R * 0.48;
    const pts: string[] = [];
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI / 5) * i - Math.PI / 2;
      const rad = i % 2 === 0 ? R : r;
      pts.push(`${(cx + rad * Math.cos(a)).toFixed(2)},${(cy + rad * Math.sin(a) + size * 0.04).toFixed(2)}`);
    }
    return pts.join(" ");
  };
  const xs = [0, 1, 2, 3, 4].map((i) => i * (size + gap));
  return (
    <svg width={width} height={size} viewBox={`0 0 ${width} ${size}`}>
      <defs>
        <clipPath id="fill">
          <rect x="0" y="0" width={width * fill} height={size} />
        </clipPath>
      </defs>
      {xs.map((x) => (
        <polygon key={`e${x}`} points={star(x)} fill={og.line} />
      ))}
      <g clipPath="url(#fill)">
        {xs.map((x) => (
          <polygon key={`f${x}`} points={star(x)} fill={og.tea} />
        ))}
      </g>
    </svg>
  );
}

/** `#rrggbb` plus alpha as `rgba()`. */
function alpha(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

/** The typeset cover `<Book>` falls back to: hashed colour, inset frame, title, author. */
function TypesetCover({ title, author, width }: { title: string; author?: string; width: number }) {
  const c = TYPESET_COVERS[coverIndex(title)];
  const inner = width * 0.72; // inside the padding, clear of the frame
  const titleSize = fitDisplay(title, inner, 6, [0.15, 0.14, 0.13, 0.12, 0.11, 0.1, 0.09, 0.08].map((k) => Math.round(width * k))).size;
  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width,
        height: width * 1.5,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: c.bg,
        color: c.ink,
        padding: `${width * 0.16}px ${width * 0.12}px ${width * 0.14}px ${width * 0.16}px`,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: width * 0.075,
          bottom: width * 0.075,
          left: width * 0.1,
          right: width * 0.075,
          border: `1.5px solid ${alpha(c.ink, 0.38)}`,
          borderRadius: 1,
          display: "flex",
        }}
      />
      <div
        style={{
          display: "block",
          fontFamily: DISPLAY,
          fontSize: titleSize,
          lineHeight: 1.1,
          letterSpacing: "-0.01em",
          lineClamp: 6,
        }}
      >
        {title}
      </div>
      {author ? (
        <div
          style={{
            display: "flex",
            fontFamily: SANS,
            fontWeight: 500,
            fontSize: Math.round(width * 0.064),
            opacity: 0.85,
          }}
        >
          {author}
        </div>
      ) : null}
    </div>
  );
}

/**
 * The book as an object: cover (or typeset fallback), spine crease and sheen,
 * a hairline page edge and a green-tinted cast shadow.
 */
export function BookObject({
  src,
  title,
  author,
  width,
  style,
}: {
  src: string | null;
  title: string;
  author?: string;
  width: number;
  style?: CSSProperties;
}) {
  const height = Math.round(width * 1.5);
  const radius = width > 160 ? "3px 8px 8px 3px" : "2px 5px 5px 2px";
  return (
    <div style={{ display: "flex", position: "relative", width, height, ...style }}>
      {/* page block peeking past the fore-edge, so the cover reads as a book with depth */}
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: Math.round(height * 0.012),
          left: width - 4,
          width: Math.max(4, Math.round(width * 0.03)),
          height: height - Math.round(height * 0.024),
          borderRadius: "0 3px 3px 0",
          backgroundImage: "repeating-linear-gradient(90deg, #f3efe2 0px, #f3efe2 1px, #d9d3c0 1px, #d9d3c0 2px)",
          boxShadow: `${Math.round(width * 0.05)}px ${Math.round(width * 0.08)}px ${Math.round(width * 0.14)}px -${Math.round(width * 0.03)}px rgba(20, 35, 28, 0.40)`,
        }}
      />
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: 0,
          left: 0,
          width,
          height,
          borderRadius: radius,
          overflow: "hidden",
          background: og.paperSunk,
          // contact shadow plus a soft cast shadow falling down and right
          boxShadow: `0 1px 2px rgba(20, 35, 28, 0.24), ${Math.round(width * 0.04)}px ${Math.round(width * 0.06)}px ${Math.round(width * 0.16)}px 0px rgba(20, 35, 28, 0.38)`,
        }}
      >
        {src ? (
          <img src={src} width={width} height={height} alt="" style={{ objectFit: "cover" }} />
        ) : (
          <TypesetCover title={title} author={author} width={width} />
        )}
        {/* spine crease and sheen, as in .book__body::before */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width,
            height,
            display: "flex",
            backgroundImage:
              "linear-gradient(90deg, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0.10) 1.4%, rgba(255,255,255,0.28) 2.4%, rgba(0,0,0,0.16) 4%, rgba(255,255,255,0.12) 5.6%, rgba(255,255,255,0) 10%, rgba(255,255,255,0) 95%, rgba(0,0,0,0.14) 100%)",
          }}
        />
        {/* a faint top light so the cover reads as a printed surface */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width,
            height,
            display: "flex",
            backgroundImage: "linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 30%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.10) 100%)",
          }}
        />
      </div>
    </div>
  );
}

/** A shelf edge: the 2 px `line-strong` lip and a sunk band beneath. */
export function ShelfEdge({ width, style }: { width: number | string; style?: CSSProperties }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", width, ...style }}>
      <div style={{ display: "flex", height: 3, background: og.lineStrong }} />
      <div
        style={{
          display: "flex",
          height: 14,
          backgroundImage: `linear-gradient(180deg, rgba(20,35,28,0.10) 0%, rgba(20,35,28,0) 100%)`,
          backgroundColor: og.paperSunk,
        }}
      />
    </div>
  );
}

export const fonts = { DISPLAY, SANS };

/**
 * Largest display size (from `sizes`) at which `text` wraps into at most
 * `maxLines` lines of `width` px. Young Serif averages ~0.56 em per glyph.
 */
export function fitDisplay(text: string, width: number, maxLines: number, sizes: number[], em = 0.56) {
  const words = text.split(/\s+/).filter(Boolean);
  for (const size of sizes) {
    const perLine = width / (size * em);
    let lines = 1;
    let used = 0;
    if (words.some((w) => w.length > perLine)) continue; // a word would overflow the measure
    for (const w of words) {
      const len = w.length + (used > 0 ? 1 : 0);
      if (used + len > perLine && used > 0) {
        lines++;
        used = w.length;
      } else {
        used += len;
      }
    }
    if (lines <= maxLines) return { size, lines };
  }
  return { size: sizes[sizes.length - 1], lines: maxLines + 1 };
}
