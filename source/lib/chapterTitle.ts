/**
 * Chapter titles outside the reader (book page, My books, home desk). The spine
 * index often disagrees with an EPUB's own numbering ("Chapter 8 of 16" for a
 * chapter titled "Chapter 7: …"), so these places show the chapter's own title
 * and how much of the book is read, never the index.
 */

/** "Chapter 7: The Bandits’ Boss" → "Chapter 7" + "The Bandits’ Boss". Shared with the reader. */
export const CHAPTER_PREFIX =
  /^\s*((?:chapter|ch\.|part|volume|vol\.|book|episode|act)\s*[0-9ivxlcdm]+)\s*[:.\-–—]\s*(.+)$/i;

/** The chapter's own title without its number prefix, or null when it has none. */
export function chapterOwnTitle(title: string | null | undefined): string | null {
  const t = (title || "").trim();
  if (!t || t.toLowerCase() === "untitled") return null;
  const m = t.match(CHAPTER_PREFIX);
  return m ? m[2].trim() : t;
}

/** "The Bandits’ Boss, 42% read", or "42% read" when the title is unknown. */
export function chapterProgress(title: string | null | undefined, percent: number): string {
  const own = chapterOwnTitle(title);
  const pct = `${Math.max(1, Math.round(percent))}% read`;
  return own ? `${own}, ${pct}` : pct;
}
