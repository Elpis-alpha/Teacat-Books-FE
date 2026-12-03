"use client";
import { PlusIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { getApiJson, postApiJson, unwrap } from "@/source/api";
import routes from "@/source/api/routes";
import type { Viewer } from "@/source/components/desk/a/changes";
import type { DeskBook, TicketLite } from "@/source/components/desk/a/types";
import {
  Button,
  EmptyShelf,
  EmptyState,
  ErrorState,
  NoResults,
  PageHeader,
  Pagination,
  SearchInput,
  Skeleton,
} from "@/source/components/ui";
import { useUser } from "@/source/lib/auth";
import { cn } from "@/source/lib/cn";
import { useDebouncedValue, usePaginated } from "@/source/lib/hooks";
import { notify } from "@/source/lib/notify";
import { pageFromSearch } from "@/source/components/ui";
import BookToManage from "./BookToManage";

const PAGE_SIZE = 10;

function RowsSkeleton() {
  return (
    <ul aria-busy="true" className="m-0 list-none border-y border-line p-0">
      {Array.from({ length: 5 }, (_, i) => (
        <li key={i} className="flex items-center gap-4 border-b border-line px-4 py-3.5 last:border-b-0">
          <Skeleton className="h-21 w-14 shrink-0" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-5 w-2/5" />
            <Skeleton className="h-4 w-1/4" />
          </div>
          <Skeleton className="hidden h-4 w-40 lg:block" />
        </li>
      ))}
    </ul>
  );
}

export default function ManageBooks({ viewer }: { viewer: Viewer }) {
  const { user } = useUser();
  const userID = user?._id ?? "";
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();

  const [q, setQ] = useState(search.get("q") ?? "");
  const query = useDebouncedValue(q.trim(), 300);
  const [openId, setOpenId] = useState<string | null>(null);
  const [flashId, setFlashId] = useState<string | null>(null);
  const [featuredBusy, setFeaturedBusy] = useState<string | null>(null);
  const [pendingMap, setPendingMap] = useState<Record<string, number>>({});
  const listRef = useRef<HTMLDivElement>(null);

  // Keep ?q= in the URL (page is handled by Pagination).
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    if ((sp.get("q") ?? "") === query) return;
    if (query) sp.set("q", query);
    else sp.delete("q");
    sp.delete("page");
    const qs = sp.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  }, [query, pathname, router]);

  const list = usePaginated<DeskBook, { count: number }>({
    pageSize: PAGE_SIZE,
    initialPage: pageFromSearch(search),
    deps: [query, viewer === "admin" ? "all" : userID],
    enabled: viewer === "admin" || !!userID,
    fetcher: async ({ limit, skip }) => {
      const res = unwrap(
        await getApiJson<{ books: DeskBook[]; count: number }>(
          routes.book.list({
            limit,
            skip,
            sort: "createdAt:desc",
            author: viewer === "admin" ? null : userID,
            text: query || null,
          }),
        ),
      );
      return { items: res.books ?? [], total: res.count ?? 0 };
    },
  });

  const loadPending = useCallback(async () => {
    const res = await getApiJson<{ tickets: TicketLite[] }>(routes.ticket.book.get(20, 0, "createdAt:desc", false, viewer === "admin"));
    if (res.error) return;
    const map: Record<string, number> = {};
    for (const t of res.tickets ?? []) if (t.bookID) map[t.bookID] = (map[t.bookID] ?? 0) + 1;
    setPendingMap(map);
  }, [viewer]);

  useEffect(() => {
    loadPending();
  }, [loadPending]);

  const applied = (id: string) => {
    list.refetch();
    loadPending();
    setFlashId(id);
    window.setTimeout(() => setFlashId((cur) => (cur === id ? null : cur)), 1300);
  };

  const toggleFeatured = async (book: DeskBook) => {
    if (featuredBusy) return;
    const next = !book.featured;
    setFeaturedBusy(book._id);
    list.setItems((items) => items.map((b) => (b._id === book._id ? { ...b, featured: next } : b)));
    const res = await postApiJson<{ featured: boolean }>(routes.ticket.admin.changeFeatured, { bookID: book._id, featured: next });
    setFeaturedBusy(null);
    if (res.error) {
      list.setItems((items) => items.map((b) => (b._id === book._id ? { ...b, featured: !next } : b)));
      return notify.error(res.errorMessage ?? "We could not change the featured status.");
    }
    // Trust the server's value, not the one we guessed.
    const actual = typeof res.featured === "boolean" ? res.featured : next;
    list.setItems((items) => items.map((b) => (b._id === book._id ? { ...b, featured: actual } : b)));
    notify.success(actual ? `“${book.title}” is featured on the home page.` : `“${book.title}” is no longer featured.`);
  };

  const upload = viewer === "author" && (
    <Button asChild leftIcon={<PlusIcon weight="bold" />}>
      <Link href="/author/upload">Upload a book</Link>
    </Button>
  );

  return (
    <div className="flex flex-col gap-6 pb-16">
      <PageHeader
        size="desk"
        title={viewer === "admin" ? "Books" : "My books"}
        description={
          viewer === "admin"
            ? "Every book in the library. Changes you save here go live at once."
            : "Open a book to request a change. A reviewer checks each one before it goes live."
        }
        actions={upload}
      />

      <div className="max-w-md">
        <SearchInput
          aria-label="Search titles"
          placeholder="Search titles"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onClear={() => setQ("")}
        />
      </div>

      <div ref={listRef} className="flex flex-col gap-6">
        {list.status === "loading" && <RowsSkeleton />}
        {list.status === "error" && <ErrorState title="We could not load the books." description={list.error} onRetry={list.refetch} />}
        {list.status === "empty" &&
          (query ? (
            <EmptyState
              illustration={<NoResults />}
              title="No books match that search."
              description="Check the spelling or try a shorter title."
              action={<Button variant="secondary" onClick={() => setQ("")}>Clear search</Button>}
            />
          ) : (
            <EmptyState
              illustration={<EmptyShelf />}
              title={viewer === "admin" ? "The library has no books yet." : "You have no books yet."}
              description={viewer === "admin" ? "Books appear here once a new-book ticket is approved." : "Upload your first book and a reviewer will look at it."}
              action={upload || undefined}
            />
          ))}
        {list.status === "ready" && (
          <ul className={cn("m-0 list-none border-y border-line p-0 transition-opacity duration-(--dur-2)", list.isRefreshing && "opacity-60")}>
            {list.items.map((b) => (
              <BookToManage
                key={b._id}
                book={b}
                viewer={viewer}
                open={openId === b._id}
                onToggle={() => setOpenId((cur) => (cur === b._id ? null : b._id))}
                pending={pendingMap[b._id] ?? 0}
                flash={flashId === b._id}
                featuredBusy={featuredBusy === b._id}
                onToggleFeatured={() => toggleFeatured(b)}
                onApplied={() => applied(b._id)}
              />
            ))}
          </ul>
        )}
        <Pagination page={list.page} pageCount={list.pageCount} onPageChange={list.setPage} syncParam="page" scrollTarget={listRef} disabled={list.isRefreshing} />
      </div>
    </div>
  );
}
