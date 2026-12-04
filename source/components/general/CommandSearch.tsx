"use client";
import {
  ArrowElbowDownLeftIcon,
  BookmarksIcon,
  BooksIcon,
  MagnifyingGlassIcon,
  UserCircleIcon,
  XIcon,
} from "@phosphor-icons/react";
import * as RD from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import { Book } from "@/source/components/ui/Book";
import { copySentence } from "@/source/components/ui/CopyMarks";
import { IconButton } from "@/source/components/ui/IconButton";
import { Skeleton } from "@/source/components/ui/Skeleton";
import { Spinner } from "@/source/components/ui/Spinner";
import { cn } from "@/source/lib/cn";
import { authorOf } from "@/source/lib/format";
import { useDebouncedValue } from "@/source/lib/hooks/useDebouncedValue";
import { useHotkey } from "@/source/lib/hooks/useHotkey";
import { dialog } from "@/source/lib/motion";
import type { BookInterface } from "@/source/types/states";

// --- open state shared with the triggers ----------------------------------
let isOpen = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
/** Open the command search from anywhere (top bar button, empty states…). */
export function openCommandSearch() {
  isOpen = true;
  emit();
}
function setOpen(v: boolean) {
  isOpen = v;
  emit();
}
function useOpen() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => isOpen,
    () => false,
  );
}

type Result =
  | { kind: "book"; book: BookInterface }
  | { kind: "jump"; label: string; href: string; icon: React.ReactNode }
  | { kind: "all"; label: string; href: string };

const JUMPS: Result[] = [
  { kind: "jump", label: "Browse the catalogue", href: "/books", icon: <BooksIcon /> },
  { kind: "jump", label: "My books", href: "/my-books", icon: <BookmarksIcon /> },
  { kind: "jump", label: "Profile", href: "/profile", icon: <UserCircleIcon /> },
];

/**
 * ⌘K / Ctrl+K / "/" search dialog. Mounted once in AppProvider.
 */
export function CommandSearch() {
  const open = useOpen();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const q = useDebouncedValue(query.trim(), 220);
  const [state, setState] = useState<{ status: "idle" | "loading" | "ready" | "error"; books: BookInterface[]; count: number }>({
    status: "idle",
    books: [],
    count: 0,
  });
  const [active, setActive] = useState(0);
  const listId = useId();
  const req = useRef(0);

  useHotkey("k", () => setOpen(!isOpen), { mod: true });
  useHotkey("/", () => setOpen(true));

  useEffect(() => {
    if (!q) {
      setState({ status: "idle", books: [], count: 0 });
      return;
    }
    const id = ++req.current;
    setState((s) => ({ ...s, status: "loading" }));
    getApiJson<{ books: BookInterface[]; count?: number }>(
      routes.book.list({ limit: 6, skip: 0, text: q, sort: "averageRating:desc" }),
    ).then((res) => {
      if (id !== req.current) return;
      if (res.error || !Array.isArray(res.books)) setState({ status: "error", books: [], count: 0 });
      else setState({ status: "ready", books: res.books, count: Number(res.count) || res.books.length });
    });
  }, [q]);

  useEffect(() => setActive(0), [q, state.books.length]);

  const results: Result[] = !query.trim()
    ? JUMPS
    : [
        ...state.books.map((book) => ({ kind: "book" as const, book })),
        ...(q ? [{ kind: "all" as const, label: `See all results for “${q}”`, href: `/books?q=${encodeURIComponent(q)}` }] : []),
      ];

  const go = (r: Result | undefined) => {
    if (!r) return;
    const href = r.kind === "book" ? `/book/${r.book._id}` : r.href;
    setOpen(false);
    router.push(href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(results.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (query.trim() && state.status !== "ready" && q !== query.trim()) {
        router.push(`/books?q=${encodeURIComponent(query.trim())}`);
        setOpen(false);
        return;
      }
      go(results[active]);
    }
  };

  useEffect(() => {
    document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, listId]);

  return (
    <RD.Root
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) setQuery("");
      }}
    >
      <AnimatePresence>
        {open && (
          <RD.Portal forceMount key="cmd">
            <RD.Overlay forceMount asChild>
              <motion.div className="fixed inset-0 z-[60] bg-scrim" {...dialog.backdrop} />
            </RD.Overlay>
            <div className="pointer-events-none fixed inset-0 z-[60] flex items-start justify-center p-3 pt-[max(12px,env(safe-area-inset-top))] md:p-6 md:pt-[12vh]">
              <RD.Content forceMount asChild aria-describedby={undefined}>
                <motion.div
                  {...dialog.panel}
                  className="surface-float pointer-events-auto flex max-h-[min(80dvh,640px)] w-full max-w-[620px] flex-col overflow-hidden rounded-sheet focus:outline-none"
                >
                  <RD.Title className="sr-only">Search the catalogue</RD.Title>
                  <div className="flex items-center gap-3 border-b border-line px-4 md:px-5">
                    <MagnifyingGlassIcon aria-hidden className="size-5 shrink-0 text-ink-3" />
                    <input
                      autoFocus
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onKeyDown={onKeyDown}
                      placeholder="Search titles and authors"
                      aria-label="Search titles and authors"
                      role="combobox"
                      aria-expanded="true"
                      aria-controls={listId}
                      aria-activedescendant={results.length ? `${listId}-${active}` : undefined}
                      aria-autocomplete="list"
                      enterKeyHint="search"
                      autoComplete="off"
                      spellCheck={false}
                      className="h-14 min-w-0 flex-1 bg-transparent text-lead text-ink placeholder:text-ink-3 focus:outline-none"
                    />
                    {state.status === "loading" && <Spinner size={16} className="text-ink-3" label="Searching" />}
                    <RD.Close asChild>
                      <IconButton label="Close search" icon={<XIcon />} size="sm" tooltip={false} className="-mr-1.5" />
                    </RD.Close>
                  </div>

                  <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
                    {!query.trim() && <p className="px-3 pb-1.5 pt-2 text-xs text-ink-3">Jump to</p>}
                    {query.trim() && state.status === "loading" && state.books.length === 0 && (
                      <div aria-hidden className="flex flex-col gap-1 p-1">
                        {[0, 1, 2].map((i) => (
                          <div key={i} className="flex items-center gap-3 px-2 py-2">
                            <Skeleton className="h-[54px] w-9 rounded-cover" />
                            <div className="flex flex-1 flex-col gap-2">
                              <Skeleton shape="text" className="h-3.5 w-1/2" />
                              <Skeleton shape="text" className="h-3 w-1/3" />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {query.trim() && state.status === "ready" && state.books.length === 0 && (
                      <p className="px-3 py-6 text-sm text-ink-2">
                        No books match “{q}”. Try a shorter word or an author’s name.
                      </p>
                    )}
                    {query.trim() && state.status === "error" && (
                      <p className="px-3 py-6 text-sm text-stamp">
                        We could not reach the library. Check your connection and try again.
                      </p>
                    )}
                    <ul id={listId} role="listbox" aria-label="Results" className="flex flex-col gap-0.5">
                      {results.map((r, i) => {
                        const selected = i === active;
                        const base = cn(
                          "flex w-full cursor-pointer items-center gap-3 rounded-[12px] px-3 text-left",
                          selected ? "bg-leaf-soft/70" : "hover:bg-ink/[.04]",
                        );
                        if (r.kind === "book") {
                          const a = authorOf(r.book);
                          const s = copySentence(r.book.totalCopies, r.book.availableCopies);
                          return (
                            <li
                              key={r.book._id}
                              id={`${listId}-${i}`}
                              role="option"
                              aria-selected={selected}
                              onMouseMove={() => setActive(i)}
                              onClick={() => go(r)}
                              className={cn(base, "py-2")}
                            >
                              {/* Decorative: the option already reads the title right beside it. */}
                              <Book src={r.book.mainImage} title={r.book.title} author={a?.name} alt="" size="xs" className="!w-9" />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-body font-semibold text-ink">{r.book.title}</span>
                                {a?.name && (
                                  <span className="block truncate text-sm text-ink-2">
                                    <span className="sr-only">, by </span>
                                    {a.name}
                                  </span>
                                )}
                                <span
                                  className={cn(
                                    "block truncate text-xs text-ink-3",
                                    s.tone === "stamp" && "text-stamp",
                                    s.tone === "tea" && "text-tea-ink",
                                  )}
                                >
                                  <span className="sr-only">, </span>
                                  {s.strong}
                                  {s.rest}
                                </span>
                              </span>
                              {selected && <ArrowElbowDownLeftIcon aria-hidden className="size-4 shrink-0 text-ink-3" />}
                            </li>
                          );
                        }
                        return (
                          <li
                            key={r.href}
                            id={`${listId}-${i}`}
                            role="option"
                            aria-selected={selected}
                            onMouseMove={() => setActive(i)}
                            onClick={() => go(r)}
                            className={cn(base, "h-11 text-sm font-semibold", r.kind === "all" ? "text-leaf" : "text-ink")}
                          >
                            {r.kind === "jump" && <span className="text-ink-3 [&_svg]:size-[18px]">{r.icon}</span>}
                            {r.kind === "all" && <MagnifyingGlassIcon aria-hidden className="size-[18px]" />}
                            <span className="flex-1 truncate">{r.label}</span>
                            {selected && <ArrowElbowDownLeftIcon aria-hidden className="size-4 shrink-0 text-ink-3" />}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                  <div className="hidden items-center gap-4 border-t border-line px-5 py-2.5 text-xs text-ink-3 md:flex">
                    <span><Kbd>↑</Kbd> <Kbd>↓</Kbd> to move</span>
                    <span><Kbd>Enter</Kbd> to open</span>
                    <span><Kbd>Esc</Kbd> to close</span>
                  </div>
                </motion.div>
              </RD.Content>
            </div>
          </RD.Portal>
        )}
      </AnimatePresence>
    </RD.Root>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded-[5px] border border-line bg-paper px-1.5 py-px font-sans text-[0.6875rem] text-ink-2">
      {children}
    </kbd>
  );
}

export default CommandSearch;
