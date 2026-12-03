"use client";
import { AnimatePresence } from "motion/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { getApiJson, unwrap } from "@/source/api";
import routes from "@/source/api/routes";
import { EmptyState, ErrorState, Field, NoResults, Pagination, SearchInput, Skeleton, pageFromSearch } from "@/source/components/ui";
import { useEverLoaded, useHold } from "@/source/components/desk/b/useHold";
import { useDebouncedValue, usePaginated } from "@/source/lib/hooks";
import { cn } from "@/source/lib/cn";
import type { SimpleUser } from "@/source/types/states";
import AuthorToManage, { AUTHOR_ROW } from "./AuthorToManage";

type Res = { users: SimpleUser[]; count: number };
const PAGE = 20;

function Authors() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const q = (params.get("q") ?? "").trim();
  const [term, setTerm] = useState(q);
  const debounced = useDebouncedValue(term.trim(), 350);

  const setUrl = (patch: Record<string, string | null>) => {
    const sp = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(patch)) {
      if (v) sp.set(k, v);
      else sp.delete(k);
    }
    const qs = sp.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  };

  useEffect(() => {
    if (debounced !== q) setUrl({ q: debounced || null, page: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const list = usePaginated<SimpleUser>({
    pageSize: PAGE,
    initialPage: pageFromSearch(params),
    deps: [q],
    fetcher: async ({ limit, skip }) => {
      const res = unwrap(await getApiJson<Res>(routes.user.all(limit, skip, "createdAt:desc", true, q || null)));
      return { items: res.users ?? [], total: res.count ?? 0 };
    },
  });

  const [hold, holdExit] = useHold();
  const everLoaded = useEverLoaded(list.status);
  const removed = (id: string) => {
    holdExit();
    list.setItems((its) => its.filter((a) => a._id !== id));
    setTimeout(list.refetch, 450);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink-2" aria-live="polite">
          {list.status === "loading" ? "Loading authors" : `${list.total} ${list.total === 1 ? "author" : "authors"}${q ? ` matching “${q}”` : ""}`}
        </p>
        <form role="search" onSubmit={(e) => e.preventDefault()} className="w-full sm:w-80">
          <Field label="Search authors by name" hideLabel>
            <SearchInput
              inputSize="sm"
              placeholder="Search by name"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              onClear={() => setTerm("")}
            />
          </Field>
        </form>
      </div>

      <section aria-label="Authors" className="overflow-hidden rounded-card border border-line bg-card">
        <div className={cn(AUTHOR_ROW, "hidden border-b border-line bg-paper-sunk/50 px-4 py-2 text-xs font-semibold text-ink-3 md:grid")}>
          <span>Author</span>
          <span>Bio</span>
          <span className="w-8" />
        </div>
        {list.status === "loading" && !everLoaded ? (
          <div aria-busy="true">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className={cn(AUTHOR_ROW, "border-b border-line px-4 py-3 last:border-b-0")}>
                <div className="flex items-center gap-3">
                  <Skeleton shape="circle" className="size-10" />
                  <Skeleton className="h-4 w-32" />
                </div>
                <Skeleton className="hidden h-4 w-3/4 md:block" />
                <Skeleton className="size-8" />
              </div>
            ))}
          </div>
        ) : list.status === "error" ? (
          <ErrorState compact title="We could not load the authors." description={list.error ?? undefined} onRetry={list.refetch} retrying={list.isRefreshing} />
        ) : list.status === "empty" && !hold ? (
          <div className="p-4">
            <EmptyState illustration={<NoResults />} title={q ? `No author matches “${q}”.` : "There are no authors yet."} description={q ? "Check the spelling, or clear the search." : "Approved authors appear here."} />
          </div>
        ) : (
          <ul className={cn("transition-opacity duration-(--dur-2)", list.isRefreshing && "opacity-70")}>
            <AnimatePresence initial={false}>
              {list.items.map((a) => (
                <AuthorToManage key={a._id} author={a} onRemoved={removed} />
              ))}
            </AnimatePresence>
          </ul>
        )}
      </section>

      <Pagination
        page={list.page}
        pageCount={list.pageCount}
        onPageChange={(p) => {
          list.setPage(p);
          setUrl({ page: p === 0 ? null : String(p + 1) });
        }}
        disabled={list.isRefreshing}
        aria-label="Author pages"
        className="self-center"
      />
    </div>
  );
}

export default function ManageAuthors() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Authors />
    </Suspense>
  );
}
