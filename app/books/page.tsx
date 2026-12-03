import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import Catalogue from "@/source/components/books/catalogue/Catalogue";
import { GRID_LIMIT, LIST_LIMIT, parseFilters, slugTitle, VIEW_COOKIE, type View } from "@/source/components/books/catalogue/params";
import { getAuthor, getTags, loadInitial } from "@/source/components/books/catalogue/server";
import { tokenCookieName } from "@/source/config";
import { ResultsSkeleton } from "@/source/components/books/catalogue/CatalogueSkeleton";
import { JsonLd } from "@/source/components/seo/JsonLd";
import { PageShell } from "@/source/components/ui";
import { abs, pageMeta } from "@/source/lib/seo";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Next hands us arrays for repeated params; the catalogue reads the first value. */
function toParams(raw: Awaited<SearchParams>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(raw)) {
    const value = Array.isArray(v) ? v[0] : v;
    if (typeof value === "string") sp.set(k, value);
  }
  return sp;
}

const baseDescription =
  "Browse independent fiction on Teacat Books. Every title has numbered copies: borrow one free for 14 days, or buy the book to keep.";

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const filters = parseFilters(toParams(await searchParams));

  if (filters.q) {
    const q = filters.q.length > 60 ? `${filters.q.slice(0, 59)}…` : filters.q;
    // Search results are thin and endless: keep them out of the index but let crawlers follow the books.
    return pageMeta({
      title: `“${q}” in the catalogue`,
      description: `Books matching “${q}” in the Teacat Books catalogue.`,
      path: "/books",
      robots: { index: false, follow: true },
    });
  }
  if (filters.tags.length === 1) {
    const slug = filters.tags[0];
    const tag = (await getTags()).find((t) => t.slug === slug);
    const name = tag?.title ?? slugTitle(slug);
    return pageMeta({
      title: `${name} books`,
      description: `${name} fiction to borrow for 14 days or buy to keep, from independent authors on Teacat Books.`,
      path: `/books?tags=${encodeURIComponent(slug)}`,
    });
  }
  if (filters.author) {
    const author = await getAuthor(filters.author);
    if (author) {
      return pageMeta({
        title: `Books by ${author.name}`,
        description: `Everything ${author.name} has on the shelf at Teacat Books, to borrow or buy.`,
        path: "/books",
      });
    }
  }
  return pageMeta({ title: "Browse the catalogue", description: baseDescription, path: "/books" });
}

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const filters = parseFilters(toParams(raw));
  const jar = await cookies();
  const token = jar.get(tokenCookieName)?.value;
  const saved = jar.get(VIEW_COOKIE)?.value;
  const defaultView: View = saved === "list" ? "list" : "grid";
  const view: View = filters.view ?? defaultView;

  const [initial, tags, author] = await Promise.all([
    loadInitial(filters, view, token),
    getTags(),
    getAuthor(filters.author),
  ]);

  const books = initial.result?.books ?? [];
  const pageCount = Math.ceil((initial.result?.count ?? 0) / (view === "list" ? LIST_LIMIT : GRID_LIMIT));
  const hrefFor = (page: number) => {
    const sp = toParams(raw);
    sp.delete("page");
    if (page > 0) sp.set("page", String(page + 1));
    const qs = sp.toString();
    return `/books${qs ? `?${qs}` : ""}`;
  };

  return (
    <>
      {books.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            itemListElement: books.map((b, i) => ({
              "@type": "ListItem",
              position: filters.page * (view === "list" ? LIST_LIMIT : GRID_LIMIT) + i + 1,
              url: abs(`/book/${b._id}`),
              name: b.title,
            })),
          }}
        />
      )}
      <Suspense
        fallback={
          <PageShell>
            <ResultsSkeleton view={view} />
          </PageShell>
        }
      >
        <Catalogue initial={initial} tags={tags} author={author} defaultView={defaultView} />
      </Suspense>
      {pageCount > 1 && (
        <nav aria-label="Catalogue pages (links)" className="sr-only">
          {filters.page > 0 && (
            <a rel="prev" href={hrefFor(filters.page - 1)}>
              Previous page
            </a>
          )}
          {filters.page < pageCount - 1 && (
            <a rel="next" href={hrefFor(filters.page + 1)}>
              Next page
            </a>
          )}
        </nav>
      )}
    </>
  );
}
