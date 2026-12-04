"use client";
import { CaretDownIcon, DotsThreeIcon, DownloadSimpleIcon, EyeIcon, StarIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useId, useState } from "react";
import { BookEditor } from "@/source/components/desk/a/BookEditor";
import type { Viewer } from "@/source/components/desk/a/changes";
import type { DeskBook } from "@/source/components/desk/a/types";
import {
  Badge,
  Book,
  CopyMarks,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  IconButton,
  Price,
  Rating,
  Switch,
} from "@/source/components/ui";
import { cn } from "@/source/lib/cn";
import { authorOf, formatDate } from "@/source/lib/format";
import { dur, ease } from "@/source/lib/motion";

export type BookToManageProps = {
  book: DeskBook;
  viewer: Viewer;
  open: boolean;
  onToggle: () => void;
  /** Tickets still waiting for this book. */
  pending: number;
  /** True for ~1.2 s after a change, to draw the eye to the row. */
  flash: boolean;
  featuredBusy: boolean;
  onToggleFeatured: () => void;
  onApplied: () => void;
};

export default function BookToManage({ book, viewer, open, onToggle, pending, flash, featuredBusy, onToggleFeatured, onApplied }: BookToManageProps) {
  const panelId = useId();
  const [settled, setSettled] = useState(false);
  const author = authorOf(book);

  return (
    <li className="relative border-b border-line last:border-b-0">
      <AnimatePresence>
        {flash && (
          <motion.span
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-leaf-soft"
            initial={{ opacity: 0.9 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2, ease: ease.out }}
          />
        )}
      </AnimatePresence>

      <div className={cn("relative flex items-center gap-1 transition-colors duration-(--dur-1) hover:bg-ink/[.025]", open && "bg-paper-sunk/50 hover:bg-paper-sunk/50")}>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="flex min-w-0 flex-1 items-center gap-4 px-3 py-3.5 text-left focus-visible:-outline-offset-2 sm:px-4"
        >
          {/* Decorative: the title is the text of this same button. */}
          <Book src={book.mainImage} title={book.title} alt="" size="xs" tilt={false} className="shrink-0" />
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="line-clamp-2 font-semibold text-ink">{book.title}</span>
              {book.featured && (
                <Badge tone="tea" size="sm" icon={<StarIcon weight="fill" />}>
                  Featured
                </Badge>
              )}
              {pending > 0 && (
                <Badge tone="sky" size="sm">
                  {pending} {pending === 1 ? "change" : "changes"} pending
                </Badge>
              )}
            </span>
            <span className="truncate text-xs text-ink-3">
              {viewer === "admin" && author
                ? `by ${author.name}, updated ${formatDate(book.updatedAt)}`
                : `Updated ${formatDate(book.updatedAt)}`}
            </span>
            <span className="flex items-center gap-3 text-sm text-ink-2 lg:hidden">
              <Price amount={book.price} />
              <span className="text-ink-3">{book.availableCopies} of {book.totalCopies} on the shelf</span>
            </span>
          </span>
          <span className="hidden w-60 shrink-0 lg:block">
            <CopyMarks total={book.totalCopies} available={book.availableCopies} size="sm" />
          </span>
          <span className="hidden w-16 shrink-0 text-right text-sm tabular-nums text-ink lg:block">
            <Price amount={book.price} />
          </span>
          <span className="hidden w-28 shrink-0 text-sm text-ink-2 xl:block">
            {book.numberOfReviews > 0 ? <Rating value={book.averageRating} count={book.numberOfReviews} size="sm" /> : <span className="text-ink-3">No reviews</span>}
          </span>
          <CaretDownIcon aria-hidden className={cn("size-4 shrink-0 text-ink-3 transition-transform duration-(--dur-2) ease-out", open && "rotate-180")} />
        </button>

        <div className="pr-2 sm:pr-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <IconButton label={`Actions for ${book.title}`} icon={<DotsThreeIcon weight="bold" />} size="sm" tooltip={false} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild icon={<EyeIcon />}>
                <Link href={`/book/${book._id}`}>View book</Link>
              </DropdownMenuItem>
              {book.epubURL && (
                <DropdownMenuItem icon={<DownloadSimpleIcon />} onSelect={() => window.open(book.epubURL, "_blank", "noopener")}>
                  Download EPUB
                </DropdownMenuItem>
              )}
              {viewer === "admin" && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem icon={<StarIcon />} disabled={featuredBusy} onSelect={onToggleFeatured}>
                    {book.featured ? "Remove from featured" : "Feature on home"}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <AnimatePresence initial={false} onExitComplete={() => setSettled(false)}>
        {open && (
          <motion.div
            id={panelId}
            key="panel"
            role="region"
            aria-label={`Edit ${book.title}`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: dur[3], ease: ease.out }}
            style={{ overflow: settled ? "visible" : "hidden" }}
            onAnimationComplete={(def) => {
              if (typeof def === "object" && "height" in def && def.height === "auto") setSettled(true);
            }}
          >
            <div className="flex flex-col gap-6 border-t border-line bg-paper-sunk/50 px-4 pb-8 pt-5 sm:px-6">
              {viewer === "admin" && (
                <Switch
                  labelFirst
                  label="Featured on the home page"
                  checked={!!book.featured}
                  loading={featuredBusy}
                  onCheckedChange={onToggleFeatured}
                  className="gap-4 self-start"
                />
              )}
              <BookEditor book={book} viewer={viewer} onApplied={onApplied} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}
