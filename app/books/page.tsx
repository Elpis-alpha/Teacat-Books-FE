import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import Catalogue from "@/source/components/books/catalogue/Catalogue";
import { parseFilters, slugTitle, VIEW_COOKIE, type View } from "@/source/components/books/catalogue/params";
import { getAuthor, getTags, loadInitial } from "@/source/components/books/catalogue/server";
import { tokenCookieName } from "@/source/config";
import { ResultsSkeleton } from "@/source/components/books/catalogue/CatalogueSkeleton";
import { PageShell } from "@/source/components/ui";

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

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const filters = parseFilters(toParams(await searchParams));

  if (filters.q) return { title: `“${filters.q.length > 60 ? `${filters.q.slice(0, 59)}…` : filters.q}” in the catalogue` };
  if (filters.author) {
    const author = await getAuthor(filters.author);
    if (author) return { title: `Books by ${author.name}` };
  }
  if (filters.tags.length === 1) {
    const slug = filters.tags[0];
    const tag = (await getTags()).find((t) => t.slug === slug);
    return { title: `${tag?.title ?? slugTitle(slug)} books` };
  }
  return { title: "Browse the catalogue" };
}

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const filters = parseFilters(toParams(await searchParams));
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

  return (
    <Suspense
      fallback={
        <PageShell>
          <ResultsSkeleton view={view} />
        </PageShell>
      }
    >
      <Catalogue initial={initial} tags={tags} author={author} defaultView={defaultView} />
    </Suspense>
  );
}
