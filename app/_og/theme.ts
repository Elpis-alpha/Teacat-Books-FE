/**
 * Daylight tokens for the Open Graph cards. `next/og` renders outside the CSS
 * pipeline, so the values from `01-design-system.md` are repeated here once.
 */
export const og = {
  paper: "#EDF1E7",
  paperSunk: "#E2E9DA",
  card: "#F8FAF4",
  ink: "#14231C",
  ink2: "#43554A",
  ink3: "#56675C",
  line: "#CCD5C4",
  lineStrong: "#A8B6A1",
  leaf: "#1E5C46",
  leafSoft: "#D6E6D7",
  tea: "#C2812A",
  teaInk: "#7E4B0C",
  stamp: "#A62646",
} as const;

export const OG_SIZE = { width: 1200, height: 630 } as const;

/** Typeset cover colours, same order and hash as `<Book>` (globals.css). */
export const TYPESET_COVERS = [
  { bg: "#1e5c46", ink: "#eef4e6" },
  { bg: "#1b2a23", ink: "#e6c88f" },
  { bg: "#b9782a", ink: "#1f1409" },
  { bg: "#7b2438", ink: "#f6e6e8" },
  { bg: "#284f72", ink: "#eaf2f8" },
  { bg: "#e4dcc3", ink: "#1d2b24" },
] as const;

/** Stable index 0–5 from a title (same as `coverIndex` in `ui/Book.tsx`). */
export function coverIndex(title: string) {
  let h = 0;
  for (let i = 0; i < title.length; i++) h = (h * 31 + title.charCodeAt(i)) | 0;
  return Math.abs(h) % 6;
}

/** Shared cache header: availability changes, so a day at most at the edge. */
export const OG_HEADERS = {
  "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
};

/** For a card drawn without data it should have had (API or cover down): retry soon. */
export const OG_HEADERS_DEGRADED = {
  "Cache-Control": "public, max-age=300, s-maxage=300",
};
