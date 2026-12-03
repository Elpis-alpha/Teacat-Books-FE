"use client";
import { FunnelSimpleIcon, RowsIcon, SquaresFourIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import {
  Avatar,
  BookCard,
  Button,
  EmptyState,
  ErrorState,
  NoResults,
  PageHeader,
  PageShell,
  Pagination,
  SearchInput,
  SegmentedControl,
  Select,
  Sheet,
} from "@/source/components/ui";
import { useDebouncedValue, useMediaQuery, useMineMap } from "@/source/lib/hooks";
import { cn } from "@/source/lib/cn";
import { pluralize } from "@/source/lib/format";
import { dur, ease, fade, spring } from "@/source/lib/motion";
import { ActiveFilters, type Chip } from "./ActiveFilters";
import { CatalogueCard } from "./CatalogueCard";
import { GRID_CLASSES, ResultsSkeleton } from "./CatalogueSkeleton";
import { FilterPanel } from "./FilterPanel";
import {
  filterCount,
  limitFor,
  MAX_QUERY_LENGTH,
  RATING_OPTIONS,
  serializeFilters,
  slugTitle,
  sortOptionsFor,
  STATUS_OPTIONS,
  type AuthorInfo,
  type Filters,
  type InitialCatalogue,
  type TagInfo,
  type View,
} from "./params";
import { useCatalogueData } from "./useCatalogueData";
import { useCatalogueUrl } from "./useCatalogueUrl";

const CLEARED: Partial<Filters> = { tags: [], status: "", available: false, minRating: 0, author: "" };

function shorten(text: string, max = 48) {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/** Name for the `?author=` strip: from the server, else fetched when the URL changes author. */
function useAuthor(id: string, initial: AuthorInfo | null): AuthorInfo | null {
  const [fetched, setFetched] = useState<AuthorInfo | null>(null);
  useEffect(() => {
    if (!id || initial?.id === id) return;
    let live = true;
    getApiJson<{ user: { id?: string; name?: string; avatar?: string } }>(routes.user.one(id)).then((res) => {
      if (live && !res.error && res.user?.name) setFetched({ id, name: res.user.name, avatar: res.user.avatar });
    });
    return () => {
      live = false;
    };
  }, [id, initial?.id]);
  if (!id) return null;
  if (initial?.id === id) return initial;
  return fetched?.id === id ? fetched : null;
}

/** A 2 px indeterminate line under the toolbar. Appears only after a short wait so quick loads do not flash it. */
function LoadingLine({ active }: { active: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 -bottom-px h-0.5 overflow-hidden">
      <motion.div
        className="h-full w-1/3 rounded-full bg-leaf"
        initial={false}
        animate={active ? { x: ["-100%", "300%"], opacity: 1 } : { x: "-100%", opacity: 0 }}
        transition={
          active
            ? { x: { duration: 1.2, ease: ease.inOut, repeat: Infinity }, opacity: { duration: dur[2], delay: 0.15 } }
            : { duration: dur[2] }
        }
      />
    </div>
  );
}

export default function Catalogue({
  initial,
  tags,
  author: initialAuthor,
  defaultView,
}: {
  initial: InitialCatalogue;
  tags: TagInfo[];
  author: AuthorInfo | null;
  defaultView: View;
}) {
  const { filters, view, update, setView } = useCatalogueUrl(defaultView);
  const data = useCatalogueData(filters, view, initial);
  const { result } = data;
  const mineOf = useMineMap(result);
  const author = useAuthor(filters.author, initialAuthor);
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  const limit = limitFor(view);
  const count = result?.count ?? 0;
  const pageCount = Math.max(1, Math.ceil(count / limit));
  const nFilters = filterCount(filters);
  const unfiltered = nFilters === 0 && !filters.q;

  // ----- document title: mirrors generateMetadata in app/books/page.tsx -------------------
  const authorName = author?.name;
  const onlyTag = filters.tags.length === 1 ? filters.tags[0] : null;
  const onlyTagTitle = onlyTag ? (tags.find((t) => t.slug === onlyTag)?.title ?? slugTitle(onlyTag)) : null;
  useEffect(() => {
    const q = filters.q;
    const head = q
      ? `“${q.length > 60 ? `${q.slice(0, 59)}…` : q}” in the catalogue`
      : filters.author && authorName
        ? `Books by ${authorName}`
        : onlyTagTitle
          ? `${onlyTagTitle} books`
          : "Browse the catalogue";
    document.title = `${head} | Teacat Books`;
  }, [filters.q, filters.author, authorName, onlyTagTitle]);

  // ----- search box -----------------------------------------------------------------
  const [text, setText] = useState(filters.q);
  const written = useRef(filters.q);
  useEffect(() => {
    if (filters.q !== written.current) {
      written.current = filters.q;
      setText(filters.q);
    }
  }, [filters.q]);
  const debounced = useDebouncedValue(text, 400);
  useEffect(() => {
    const next = debounced.trim();
    if (next === written.current) return;
    written.current = next;
    update({ q: next });
  }, [debounced, update]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const next = text.trim();
    if (next !== written.current) {
      written.current = next;
      update({ q: next });
    }
  };
  const clearSearch = () => {
    written.current = "";
    setText("");
    update({ q: "" });
  };

  // ----- filter sheet (below lg) -----------------------------------------------------
  const [sheetOpen, setSheetOpen] = useState(false);
  useEffect(() => {
    if (isDesktop) setSheetOpen(false);
  }, [isDesktop]);

  // ----- a page past the end (an old link, or filters narrowed while on page 3) -------
  useEffect(() => {
    if (result && result.books.length === 0 && result.count > 0 && filters.page > 0 && !data.isRefreshing) {
      update({ page: Math.ceil(result.count / limit) - 1 });
    }
  }, [result, filters.page, limit, data.isRefreshing, update]);

  // ----- results region: scroll and focus on page change ------------------------------
  const resultsRef = useRef<HTMLDivElement>(null);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const goToPage = (page: number) => {
    update({ page }, "push");
    window.setTimeout(() => resultsHeading.current?.focus({ preventScroll: true }), 0);
  };

  // ----- chips ----------------------------------------------------------------------
  const chips = useMemo<Chip[]>(() => {
    const out: Chip[] = [];
    if (filters.author) {
      out.push({ id: "author", label: `By ${author?.name ?? "this author"}`, remove: () => update({ author: "" }) });
    }
    if (filters.q) {
      out.push({ id: "q", label: `“${shorten(filters.q)}”`, remove: clearSearch });
    }
    for (const slug of filters.tags) {
      const title = tags.find((t) => t.slug === slug)?.title ?? slugTitle(slug);
      out.push({ id: `tag:${slug}`, label: title, remove: () => update({ tags: filters.tags.filter((s) => s !== slug) }) });
    }
    if (filters.status) {
      const label = STATUS_OPTIONS.find((o) => o.value === filters.status)?.label ?? filters.status;
      out.push({ id: "status", label: `Status: ${label.toLowerCase()}`, remove: () => update({ status: "" }) });
    }
    if (filters.available) out.push({ id: "available", label: "On the shelf now", remove: () => update({ available: false }) });
    if (filters.minRating) {
      const label = RATING_OPTIONS.find((o) => o.value === filters.minRating)?.label ?? `${filters.minRating} stars and up`;
      out.push({ id: "rating", label, remove: () => update({ minRating: 0 }) });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, tags, author?.name, update]);

  const clearAll = () => {
    written.current = "";
    setText("");
    update({ ...CLEARED, q: "" });
  };

  // ----- copy -----------------------------------------------------------------------
  const summary = !result
    ? " "
    : unfiltered
      ? `${pluralize(count, "book")} on the shelves`
      : count === 1
        ? "1 book matches"
        : `${count.toLocaleString("en")} books match`;
  const first = filters.page * limit + 1;
  const last = Math.min(count, (filters.page + 1) * limit);

  const emptyShown = !!result && result.books.length === 0 && !(count > 0 && filters.page > 0) && !data.error;
  const showingContent = !!result && !emptyShown && !data.error;

  const sortOptions = sortOptionsFor(filters.q);

  return (
    <PageShell>
      <PageHeader
        title="The catalogue"
        description={
          <span aria-live="polite" aria-atomic="true">
            {summary}
          </span>
        }
      />

      <AnimatePresence initial={false}>
        {filters.author && (
          <motion.div
            key="author"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: dur[2], ease: ease.out }}
            className="overflow-hidden"
          >
            <div className="mt-6 flex items-center gap-4 rounded-card border border-line bg-card px-4 py-3">
              <Avatar src={author?.avatar} name={author?.name ?? "Author"} size={40} />
              <p className="min-w-0 flex-1 truncate text-body font-semibold text-ink">
                {author ? `Books by ${author.name}` : "Books by this author"}
              </p>
              <Button asChild variant="secondary" size="sm">
                <Link href={`/profile/${filters.author}`}>View profile</Link>
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <form role="search" onSubmit={submitSearch} className="mt-8">
        <SearchInput
          aria-label="Search titles and authors"
          placeholder="Search titles and authors"
          value={text}
          maxLength={MAX_QUERY_LENGTH}
          onChange={(e) => setText(e.target.value)}
          onClear={clearSearch}
          className="[&::-webkit-search-decoration]:appearance-none"
        />
      </form>

      <div className="mt-8 grid gap-x-12 lg:grid-cols-[15rem_minmax(0,1fr)]">
        {/* Filter rail */}
        <aside aria-label="Filters" className="hidden lg:block">
          <div className="-mx-1 px-1 pb-4 [@media(min-height:56rem)]:sticky [@media(min-height:56rem)]:top-[calc(var(--topbar-h)+1.5rem)]">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-h3 text-ink">Filters</h2>
              {nFilters > 0 && (
                <Button variant="link" size="sm" onClick={() => update(CLEARED)}>
                  Clear filters
                </Button>
              )}
            </div>
            <FilterPanel filters={filters} tags={tags} update={update} />
          </div>
        </aside>

        {/* Results */}
        <section aria-labelledby="results-heading" className="min-w-0">
          <div className="relative border-b border-line pb-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
              <Sheet
                open={sheetOpen}
                onOpenChange={setSheetOpen}
                side="bottom"
                title="Filters"
                trigger={
                  <Button variant="secondary" size="md" leftIcon={<FunnelSimpleIcon />} className="lg:hidden">
                    Filters
                    {nFilters > 0 && (
                      <span className="ml-1 inline-flex min-w-5 items-center justify-center rounded-full bg-leaf px-1.5 text-xs font-semibold leading-5 text-on-leaf tabular-nums">
                        {nFilters}
                        <span className="sr-only"> active</span>
                      </span>
                    )}
                  </Button>
                }
                footer={
                  <>
                    <Button variant="secondary" disabled={nFilters === 0} onClick={() => update(CLEARED)}>
                      Clear all
                    </Button>
                    <Button
                      loading={data.isRefreshing}
                      loadingText="Updating…"
                      onClick={() => setSheetOpen(false)}
                    >
                      {count === 0 && result ? "No books match" : `Show ${pluralize(count, "book")}`}
                    </Button>
                  </>
                }
              >
                <FilterPanel filters={filters} tags={tags} update={update} />
              </Sheet>

              <p className="hidden text-sm tabular-nums text-ink-2 lg:block" aria-hidden>
                {count > 0 && !data.error ? `Showing ${first.toLocaleString("en")} to ${last.toLocaleString("en")} of ${count.toLocaleString("en")}` : ""}
              </p>

              <div className="order-3 w-full sm:order-2 sm:ml-auto sm:w-52">
                <Select
                  aria-label="Sort by"
                  size="sm"
                  value={filters.sort}
                  onValueChange={(sort) => update({ sort })}
                  options={sortOptions}
                  className="w-full"
                />
              </div>
              <SegmentedControl
                className="order-2 ml-auto sm:order-3 sm:ml-0"
                aria-label="View"
                value={view}
                onValueChange={setView}
                options={[
                  { value: "grid", label: <span className="sr-only sm:not-sr-only">Covers</span>, icon: <SquaresFourIcon /> },
                  { value: "list", label: <span className="sr-only sm:not-sr-only">List</span>, icon: <RowsIcon /> },
                ]}
              />
            </div>
            <LoadingLine active={data.isRefreshing} />
          </div>

          <ActiveFilters chips={chips} onClearAll={clearAll} />

          <div ref={resultsRef} className="pt-8">
            <h2 id="results-heading" ref={resultsHeading} tabIndex={-1} className="sr-only focus:outline-none">
              Results
            </h2>

            {data.error ? (
              <ErrorState
                title="We could not load the catalogue."
                description={data.error}
                onRetry={data.retry}
              />
            ) : data.isLoading || !result ? (
              <ResultsSkeleton view={view} />
            ) : emptyShown ? (
              <EmptyResults filters={filters} nFilters={nFilters} author={author} onUpdate={update} onClearAll={clearAll} />
            ) : (
              <div
                aria-busy={data.isRefreshing}
                className={cn("transition-opacity duration-(--dur-2) ease-out", data.isRefreshing && "opacity-60")}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={view} {...fade}>
                    {view === "grid" ? (
                      <Grid result={result} mineOf={mineOf} />
                    ) : (
                      <List result={result} mineOf={mineOf} />
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            )}

            {showingContent && pageCount > 1 && (
              <div className="mt-12 flex justify-center">
                <Pagination
                  page={Math.min(filters.page, pageCount - 1)}
                  pageCount={pageCount}
                  onPageChange={goToPage}
                  hrefFor={(page) => `/books${serializeFilters({ ...filters, page })}`}
                  scrollTarget={resultsRef}
                  disabled={data.isRefreshing}
                  aria-label="Catalogue pages"
                />
              </div>
            )}
          </div>
        </section>
      </div>
    </PageShell>
  );
}

type ListProps = {
  result: NonNullable<ReturnType<typeof useCatalogueData>["result"]>;
  mineOf: ReturnType<typeof useMineMap>;
};

/** Cards that stay between result sets keep their place (layout); new ones rise in, 40 ms apart. */
function useEntrance() {
  const ready = useRef(false);
  useEffect(() => {
    ready.current = true;
  }, []);
  return (i: number) => ({
    layout: "position" as const,
    transition: { layout: spring.snappy, duration: dur[3], ease: ease.out, delay: Math.min(i, 7) * 0.04 },
    initial: ready.current ? { opacity: 0, y: 8 } : (false as const),
    animate: { opacity: 1, y: 0 },
  });
}

function Grid({ result, mineOf }: ListProps) {
  const entrance = useEntrance();
  return (
    <ul className={GRID_CLASSES}>
      {result.books.map((b, i) => (
        <motion.li key={b._id} className="min-w-0" {...entrance(i)}>
          <CatalogueCard book={b} mine={mineOf(b._id)} dueAt={b.myData?.dueDate} priority={i < 4} />
        </motion.li>
      ))}
    </ul>
  );
}

function List({ result, mineOf }: ListProps) {
  const entrance = useEntrance();
  return (
    <ul className="flex flex-col gap-4">
      {result.books.map((b, i) => {
        const mine = mineOf(b._id);
        return (
          <motion.li key={b._id} {...entrance(i)}>
            <BookCard
              variant="row"
              book={b}
              mine={mine}
              dueAt={b.myData?.dueDate}
              priority={i < 3}
              actions={
                <>
                  <Button asChild variant="secondary" size="sm">
                    <Link href={`/book/${b._id}`}>View book</Link>
                  </Button>
                  {mine && (
                    <Button asChild size="sm">
                      <Link href={`/read/${b._id}`}>Read</Link>
                    </Button>
                  )}
                </>
              }
            />
          </motion.li>
        );
      })}
    </ul>
  );
}

function EmptyResults({
  filters,
  nFilters,
  author,
  onUpdate,
  onClearAll,
}: {
  filters: Filters;
  nFilters: number;
  author: AuthorInfo | null;
  onUpdate: (patch: Partial<Filters>) => void;
  onClearAll: () => void;
}) {
  const q = shorten(filters.q, 60);
  const authorOnly = !!filters.author && nFilters === 1 && !filters.q;

  let description = "Try different words, or take a filter off.";
  let action: React.ReactNode = null;
  let secondary: React.ReactNode = null;

  if (authorOnly) {
    description = `${author?.name ?? "This author"} has no books on the shelves right now.`;
    action = (
      <Button onClick={() => onUpdate({ author: "" })}>Show every book</Button>
    );
  } else if (nFilters > 0 && filters.q) {
    description = `Nothing matches “${q}” with those filters.`;
    action = (
      <Button onClick={() => onUpdate(CLEARED)} className="max-w-full">
        <span className="truncate">Search all shelves for “{q}”</span>
      </Button>
    );
    secondary = (
      <Button variant="secondary" onClick={onClearAll}>
        Clear search and filters
      </Button>
    );
  } else if (nFilters > 0) {
    description = "No book fits all of those filters at once. Take one off to see more.";
    action = <Button onClick={() => onUpdate(CLEARED)}>Clear filters</Button>;
  } else if (filters.q) {
    description = `Nothing matches “${q}”. Check the spelling or try fewer words.`;
    action = <Button onClick={onClearAll}>Clear search</Button>;
  } else {
    description = "The shelves are empty right now. Check back soon.";
  }

  return (
    <EmptyState
      illustration={<NoResults />}
      title="No books match that."
      description={<span className="break-words">{description}</span>}
      action={action}
      secondaryAction={secondary}
      size="page"
      className="py-8 md:py-12"
    />
  );
}
