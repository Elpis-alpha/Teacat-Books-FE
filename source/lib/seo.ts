import type { Metadata } from "next";
import { host } from "@/source/config";

export const siteName = "Teacat Books";

/** A page-level `openGraph` replaces the root one, so every page spreads this. */
export const ogBase = { siteName, locale: "en_US", type: "website" } as const;

export const siteUrl = host.replace(/\/$/, "");

/** Absolute URL for JSON-LD, which has no `metadataBase`. */
export const abs = (path: string) => `${siteUrl}${path.startsWith("/") ? path : `/${path}`}`;

/** First `max` characters, cut at a word, with an ellipsis when shortened. */
export function excerpt(text: string | undefined | null, max = 155): string {
  const t = (text ?? "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const at = cut.lastIndexOf(" ");
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,;:.\-]+$/, "")}…`;
}

/** Metadata for a public page: title, description, canonical, Open Graph and X card. */
export function pageMeta(opts: {
  title: string;
  description: string;
  path: string;
  absolute?: boolean;
  og?: Record<string, unknown>;
  /** Use the site card. Routes with their own `opengraph-image` file pass `false`. */
  siteImage?: boolean;
  robots?: Metadata["robots"];
}): Metadata {
  const { title, description, path, absolute, og, robots, siteImage = true } = opts;
  // A page-level openGraph drops the root segment's file-based image, so name it.
  const images = siteImage ? { images: [{ url: "/opengraph-image", width: 1200, height: 630 }] } : {};
  return {
    title: absolute ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    robots,
    openGraph: { ...ogBase, title, description, url: path, ...images, ...og } as Metadata["openGraph"],
    twitter: { card: "summary_large_image", title, description, ...(siteImage ? { images: ["/twitter-image"] } : {}) },
  };
}

/** Private routes: out of the index, links not followed. */
export const privateMeta = (title: string): Metadata => ({
  title,
  robots: { index: false, follow: false },
});
