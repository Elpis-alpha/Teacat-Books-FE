"use client";
import { AnimatePresence } from "motion/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import { getApiJson, unwrap } from "@/source/api";
import routes from "@/source/api/routes";
import { EmptyState, ErrorState, Pagination, Skeleton, Ticket, pageFromSearch } from "@/source/components/ui";
import { useEverLoaded, useHold } from "@/source/components/desk/b/useHold";
import { usePaginated } from "@/source/lib/hooks";
import { cn } from "@/source/lib/cn";
import type { BookReviewInterface } from "@/source/types/states";
import ReviewToManage from "./ReviewToManage";

type Res = { reviews: BookReviewInterface[]; count: number };
const PAGE = 10;

function Kbd({ children }: { children: string }) {
  return <kbd className="rounded-[4px] border border-line bg-card px-1.5 py-0.5 font-sans text-xs font-semibold text-ink-2">{children}</kbd>;
}

function Reviews() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const refs = useRef(new Map<string, HTMLLIElement>());
  const focusNext = useRef<string | null>(null);

  const list = usePaginated<BookReviewInterface>({
    pageSize: PAGE,
    initialPage: pageFromSearch(params),
    fetcher: async ({ limit, skip }) => {
      const res = unwrap(await getApiJson<Res>(routes.book.review.all(limit, skip, "createdAt:desc", "pending", true, null, null)));
      return { items: res.reviews ?? [], total: res.count ?? 0 };
    },
  });

  const [hold, holdExit] = useHold();
  const everLoaded = useEverLoaded(list.status);
  const decided = (id: string) => {
    holdExit();
    const i = list.items.findIndex((r) => r._id === id);
    const next = list.items[i + 1] ?? list.items[i - 1];
    focusNext.current = next?._id ?? null;
    list.setItems((its) => its.filter((r) => r._id !== id));
    setTimeout(list.refetch, 500);
  };

  // the next card takes focus once the decided one has left
  useEffect(() => {
    const id = focusNext.current;
    if (!id) return;
    focusNext.current = null;
    requestAnimationFrame(() => refs.current.get(id)?.querySelector<HTMLElement>("[data-review-card]")?.focus());
  }, [list.items]);

  useEffect(() => {
    if (list.status === "empty" && list.total > 0 && !list.isRefreshing) {
      if (list.page > 0) list.setPage(list.page - 1);
      else list.refetch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list.status, list.total]);

  if (list.status === "loading" && !everLoaded)
    return (
      <div aria-busy="true" className="flex flex-col gap-4">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="flex gap-6 rounded-card border border-line bg-card p-5">
            <div className="flex w-52 flex-col gap-3">
              <Skeleton className="h-21 w-14" />
              <Skeleton className="h-4 w-36" />
            </div>
            <div className="flex flex-1 flex-col gap-3">
              <Skeleton className="h-5 w-64" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          </div>
        ))}
      </div>
    );
  if (list.status === "error")
    return <ErrorState title="We could not load the reviews." description={list.error ?? undefined} onRetry={list.refetch} retrying={list.isRefreshing} />;
  if (list.status === "empty" && !hold)
    return <EmptyState illustration={<Ticket />} title="No reviews are waiting for moderation." description="New reviews from readers appear here before they go on a book page." />;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <p className="text-sm text-ink-2" aria-live="polite">
          {list.total} {list.total === 1 ? "review" : "reviews"} waiting
        </p>
        <p className="hidden text-xs text-ink-3 sm:block">
          With a review focused, press <Kbd>A</Kbd> to approve or <Kbd>R</Kbd> to reject.
        </p>
      </div>
      <ul className={cn("flex flex-col gap-4 transition-opacity duration-(--dur-2)", list.isRefreshing && "opacity-70")}>
        <AnimatePresence initial={false}>
          {list.items.map((r) => (
            <ReviewToManage
              key={r._id}
              review={r}
              onDecided={decided}
              ref={(el) => {
                if (el) refs.current.set(r._id, el);
                else refs.current.delete(r._id);
              }}
            />
          ))}
        </AnimatePresence>
      </ul>
      <Pagination
        page={list.page}
        pageCount={list.pageCount}
        onPageChange={(p) => {
          list.setPage(p);
          const sp = new URLSearchParams(window.location.search);
          if (p === 0) sp.delete("page");
          else sp.set("page", String(p + 1));
          const qs = sp.toString();
          router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
        }}
        disabled={list.isRefreshing}
        aria-label="Review pages"
        className="self-center"
      />
    </div>
  );
}

export default function ManageReviews() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Reviews />
    </Suspense>
  );
}
