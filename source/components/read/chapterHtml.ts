/**
 * Chapter text to safe HTML.
 *
 * The API serves chapter text as HTML-escaped plain text (paragraphs separated
 * by blank lines) with server-written `<img>` tags; legacy chapters are
 * sanitised when served. We still sanitise here, on the server for pre-loaded
 * chapters (SSR) and in the browser for lazy ones, with a strict allow-list:
 * text formatting, headings, lists, `img[src|alt|width|height]` (Cloudinary
 * https only) and `a[href]` (http/https only, opened in a new tab).
 */
import DOMPurify from "isomorphic-dompurify";
import { cloudinaryUrl, isCloudinary } from "@/source/lib/image";
import { CHAPTER_PREFIX } from "@/source/lib/chapterTitle";

const ALLOWED_TAGS = [
  "p", "br", "em", "i", "strong", "b", "u", "s", "sup", "sub", "blockquote",
  "h1", "h2", "h3", "h4", "h5", "h6", "hr", "ul", "ol", "li", "img", "a",
];
const ALLOWED_ATTR = ["src", "alt", "width", "height", "href"];

const CLOUDINARY_SRC = /^https:\/\/res\.cloudinary\.com\//i;
const HTTP_HREF = /^https?:\/\//i;
/** Ingestion writes alt text such as "Image 1b231b16889fe793". */
const MACHINE_ALT = /^image\s+[0-9a-f]{6,}$/i;

/** Our hook only acts while one of our calls is running. */
let active = false;
let hooked = false;

function ensureHook() {
  if (hooked) return;
  hooked = true;
  DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (!active) return;
    const el = node as Element;
    const tag = el.tagName?.toLowerCase();
    if (tag === "img") {
      const src = el.getAttribute("src") ?? "";
      if (!CLOUDINARY_SRC.test(src) || !isCloudinary(src)) {
        el.removeAttribute("src");
      } else {
        el.setAttribute("src", cloudinaryUrl(src, { w: 1400, ar: null, crop: "limit" }));
        el.setAttribute("data-full", cloudinaryUrl(src, { w: 2400, ar: null, crop: "limit" }));
      }
      const alt = (el.getAttribute("alt") ?? "").trim();
      el.setAttribute("alt", !alt || MACHINE_ALT.test(alt) ? "Illustration" : alt);
      el.setAttribute("loading", "lazy");
      el.setAttribute("decoding", "async");
    } else if (tag === "a") {
      const href = el.getAttribute("href") ?? "";
      if (!HTTP_HREF.test(href)) el.removeAttribute("href");
      else {
        el.setAttribute("rel", "noopener noreferrer nofollow");
        el.setAttribute("target", "_blank");
      }
    }
  });
}

function purify(html: string, rewrite: boolean) {
  ensureHook();
  active = rewrite;
  try {
    return DOMPurify.sanitize(html, {
      ALLOWED_TAGS,
      ALLOWED_ATTR,
      ALLOW_DATA_ATTR: false,
      ALLOW_ARIA_ATTR: false,
      KEEP_CONTENT: true,
    }) as unknown as string;
  } finally {
    active = false;
  }
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Typographic and HTML-escaped forms of the same title compare equal. */
function looseTitlePattern(title: string) {
  return escapeRegExp(title.trim())
    .replace(/['’‘]/g, "['’‘]")
    .replace(/["“”]/g, "[\"“”]")
    .replace(/&/g, "(?:&|&amp;)")
    .replace(/\s+/g, "\\s+");
}

const BLOCK_START = /^<(p|h[1-6]|ul|ol|blockquote|hr)[\s>/]/i;

/**
 * Plain-text chapter (escaped, blank-line paragraphs) to sanitised HTML.
 * Removes a leading copy of the chapter title (the EPUB repeats it).
 */
export function chapterToHtml(text: string, title: string): string {
  let src = typeof text === "string" ? text.replace(/\r\n?/g, "\n") : "";
  if (title && title.toLowerCase() !== "untitled") {
    const re = new RegExp(`^\\s*${looseTitlePattern(title)}[ \\t]*(\\n|$)`, "i");
    src = src.replace(re, "");
  }

  // First pass only strips; the final pass also rewrites images and links.
  const clean = purify(src, false);

  const blocks = clean.split(/\n[ \t]*\n+/);
  const out: string[] = [];
  for (const raw of blocks) {
    const block = raw.trim();
    if (!block) continue;
    const lines = block.split("\n").map((l) => l.trim());

    // "&gt; quoted" lines (Markdown-style quotes in some EPUB conversions).
    if (lines.every((l) => l.startsWith("&gt;"))) {
      const inner = lines.map((l) => l.replace(/^&gt;\s?/, "").trim()).filter(Boolean);
      if (inner.length) out.push(`<blockquote>${inner.map((l) => `<p>${l}</p>`).join("")}</blockquote>`);
      continue;
    }
    // Scene breaks ("*", "* * *", "◇◇◇") become a quiet rule.
    if (/^[*◇◆~#•·=_\-–—\s]{1,16}$/.test(block)) {
      out.push("<hr>");
      continue;
    }
    if (BLOCK_START.test(block)) {
      out.push(block);
      continue;
    }
    out.push(`<p>${lines.filter(Boolean).join("<br>")}</p>`);
  }
  // Second pass: splitting on blank lines must never leave unsafe markup.
  return purify(out.join("\n"), true);
}

/** Words in a chapter (fallback when the TOC has no word count). */
export function countWords(text: string) {
  const m = text.replace(/<[^>]*>/g, " ").match(/\S+/g);
  return m ? m.length : 0;
}

export type ChapterHeading = { label: string | null; title: string };

const PREFIX = CHAPTER_PREFIX;
const PREFIX_ONLY = /^\s*((?:chapter|ch\.|part|episode)\s*[0-9ivxlcdm]+)\s*$/i;

/**
 * "Chapter 7: The Bandits’ Boss" → label "Chapter 7", title "The Bandits’ Boss".
 * Titles without their own number get "Chapter n" only when the book does not
 * number its chapters itself (otherwise two numbering schemes would clash).
 */
export function chapterHeading(title: string, n: number, bookNumbersItself: boolean): ChapterHeading {
  const t = (title || "").trim();
  if (!t || t.toLowerCase() === "untitled") {
    return { label: bookNumbersItself ? null : `Chapter ${n}`, title: "New chapter" };
  }
  const m = t.match(PREFIX);
  if (m) return { label: capitalise(m[1]), title: m[2].trim() };
  if (PREFIX_ONLY.test(t)) return { label: null, title: capitalise(t) };
  // A title that names itself ("Prologue", "Extra: …", "1. Arrival") gets no
  // spine-index label: the two numbers would disagree.
  return { label: bookNumbersItself || NAMES_ITSELF.test(t) ? null : `Chapter ${n}`, title: t };
}

const NAMES_ITSELF = /^\s*(?:chapter|prologue|epilogue|extra|\d)/i;

function capitalise(s: string) {
  const lower = s.trim();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

export function bookNumbersItself(titles: string[]) {
  return titles.filter((t) => PREFIX.test(t) || PREFIX_ONLY.test(t)).length >= Math.min(2, titles.length);
}
