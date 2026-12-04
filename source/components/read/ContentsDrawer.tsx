"use client";
import { BookmarkSimpleIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useDeferredValue, useRef, useState } from "react";
import { Book, Input, Tabs, TabsContent, TabsList, TabsTrigger } from "@/source/components/ui";
import { cn } from "@/source/lib/cn";
import { pluralize } from "@/source/lib/format";
import type { ChapterHeading } from "./chapterHtml";
import { usePosition, type PositionStore } from "./positionStore";
import ReaderSheet from "./ReaderSheet";
import type { ReaderBook, ReaderChapterMeta } from "./types";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  book: ReaderBook;
  author: string | null;
  chapters: ReaderChapterMeta[];
  headings: Map<number, ChapterHeading>;
  bookmarks: number[];
  /** Chapters before this one count as read. */
  furthest: number;
  position: PositionStore;
  minutesOf: (n: number) => number;
  onChoose: (n: number) => void;
  shouldRestoreFocus?: () => boolean;
};

/** Left drawer (bottom sheet on phones): every chapter, or just the bookmarked ones. */
export function ContentsDrawer({
  open,
  onOpenChange,
  book,
  author,
  chapters,
  headings,
  bookmarks,
  furthest,
  position,
  minutesOf,
  onChoose,
  shouldRestoreFocus,
}: Props) {
  const [tab, setTab] = useState<"all" | "bookmarks">("all");
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const bodyRef = useRef<HTMLDivElement>(null);
  const active = usePosition(position, (p) => p.active);
  const bookPercent = usePosition(position, (p) => Math.round(p.bookPercent));

  const marked = new Set(bookmarks);
  const q = deferredQuery.trim().toLowerCase();
  const filtered = q
    ? chapters.filter((c) => c.title.toLowerCase().includes(q) || String(c.chapterNumber) === q)
    : chapters;

  const scrollCurrentIntoView = () => {
    const row = bodyRef.current?.querySelector<HTMLElement>('[aria-current="true"]');
    row?.scrollIntoView({ block: "center", behavior: "instant" });
  };

  const row = (c: ReaderChapterMeta) => {
    const n = c.chapterNumber;
    const h = headings.get(n);
    const current = n === active;
    const read = n < furthest && !current;
    return (
      <li key={n} className="r-toc-row">
        <button
          type="button"
          aria-current={current || undefined}
          onClick={() => onChoose(n)}
          className={cn(
            "group relative flex min-h-12 w-full items-baseline gap-3 rounded-control py-2.5 pl-4 pr-3 text-left",
            "transition-colors duration-(--dur-1) ease-out hover:bg-ink/[.05]",
            current && "bg-leaf-soft/70 hover:bg-leaf-soft",
          )}
        >
          {current && <span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-leaf" aria-hidden />}
          <span className={cn("min-w-0 flex-1 text-sm", read ? "text-ink-3" : "text-ink", current && "font-semibold text-ink")}>
            {h?.label ? <span className="text-ink-3">{h.label}: </span> : null}
            {h?.title ?? c.title}
          </span>
          {marked.has(n) && (
            <BookmarkSimpleIcon weight="fill" className="size-4 shrink-0 self-center text-tea" aria-label="Bookmarked" />
          )}
          <span className="shrink-0 text-xs text-ink-3 tabular-nums">{minutesOf(n)} min</span>
        </button>
      </li>
    );
  };

  const bookmarked = chapters.filter((c) => marked.has(c.chapterNumber));

  return (
    <ReaderSheet
      open={open}
      onOpenChange={onOpenChange}
      side="left"
      width={360}
      title="Contents"
      bodyRef={bodyRef}
      onOpened={scrollCurrentIntoView}
      shouldRestoreFocus={shouldRestoreFocus}
      header={
        <div className="flex items-center gap-4">
          <Book src={book.mainImage} title={book.title} author={author} size="xs" priority />
          <div className="min-w-0">
            <p className="line-clamp-2 font-display text-[1.25rem] leading-tight text-ink">{book.title}</p>
            <p className="mt-1 text-xs text-ink-3 tabular-nums">
              {pluralize(chapters.length, "chapter")}, {bookPercent}% read
            </p>
          </div>
        </div>
      }
    >
      <Tabs value={tab} onValueChange={(v) => setTab(v as "all" | "bookmarks")} className="-mt-1">
        <TabsList aria-label="Contents" className="sticky top-0 z-10 bg-raised">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="bookmarks" count={bookmarks.length}>
            Bookmarks
          </TabsTrigger>
        </TabsList>
        <TabsContent value="all" className="pt-3">
          {chapters.length > 20 && (
            <div className="mb-3">
              <Input
                type="search"
                inputSize="sm"
                aria-label="Find a chapter"
                placeholder="Find a chapter"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                leftAdornment={<MagnifyingGlassIcon />}
              />
            </div>
          )}
          {filtered.length ? (
            <ol className="-mx-2 flex flex-col">{filtered.map(row)}</ol>
          ) : (
            <p className="px-2 py-6 text-sm text-ink-2">No chapter matches “{query.trim()}”.</p>
          )}
        </TabsContent>
        <TabsContent value="bookmarks" className="pt-3">
          {bookmarked.length ? (
            <ol className="-mx-2 flex flex-col">{bookmarked.map(row)}</ol>
          ) : (
            <p className="px-2 py-6 text-sm text-ink-2">
              No bookmarks yet. Tap the bookmark icon while reading to add one.
            </p>
          )}
        </TabsContent>
      </Tabs>
    </ReaderSheet>
  );
}

export default ContentsDrawer;
