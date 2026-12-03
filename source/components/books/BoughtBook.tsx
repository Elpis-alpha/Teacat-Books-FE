"use client";
import { BookOpenIcon, DotsThreeIcon, DownloadSimpleIcon, InfoIcon } from "@phosphor-icons/react";
import Link from "next/link";
import {
  Badge,
  Book,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  IconButton,
  ShelfItem,
  Skeleton,
} from "@/source/components/ui";
import { hasStarted, ReadProgress } from "@/source/components/mybooks/ReadProgress";
import type { OwnedItem } from "@/source/components/mybooks/types";
import { authorOf, formatDate } from "@/source/lib/format";

export const SHELF_ITEM_WIDTH = 148;

/** One owned book standing on the shelf: cover, title, progress and actions. */
const BoughtBook = ({ item }: { item: OwnedItem }) => {
  const { book, progress, epubURL, bought } = item;
  const author = authorOf(book);
  return (
    <ShelfItem
      width={SHELF_ITEM_WIDTH}
      caption={
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-col gap-0.5">
            <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-ink">
              <Link
                href={`/book/${book._id}`}
                className="rounded-sm transition-colors duration-(--dur-1) hover:text-leaf"
                title={book.title}
              >
                {book.title}
              </Link>
            </h3>
            {author?.name && <p className="truncate text-xs text-ink-3">{author.name}</p>}
          </div>
          {book.withdrawn && (
            <div>
              <Badge tone="neutral" size="sm">
                Withdrawn
              </Badge>
            </div>
          )}
          <ReadProgress progress={progress} short />
          <div className="flex items-center gap-1.5">
            <Button asChild size="sm" variant="secondary" leftIcon={<BookOpenIcon />} className="flex-1">
              <Link href={`/read/${book._id}`}>{hasStarted(progress) ? "Continue" : "Read"}</Link>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <IconButton
                  size="sm"
                  variant="ghost"
                  label={`More for ${book.title}`}
                  icon={<DotsThreeIcon weight="bold" />}
                />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild icon={<InfoIcon />}>
                  <Link href={`/book/${book._id}`}>View book</Link>
                </DropdownMenuItem>
                {epubURL && (
                  <DropdownMenuItem asChild icon={<DownloadSimpleIcon />}>
                    <a href={epubURL} download={`${book.title}.epub`} target="_blank" rel="noopener noreferrer">
                      Download EPUB
                    </a>
                  </DropdownMenuItem>
                )}
                {bought.createdAt && (
                  <p className="px-3 pb-2 pt-1 text-xs text-ink-3">Bought {formatDate(bought.createdAt)}</p>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      }
    >
      <Book
        fluid
        src={book.mainImage}
        title={book.title}
        author={author?.name}
        size="md"
        href={`/book/${book._id}`}
        ribbon={null}
      />
    </ShelfItem>
  );
};

export const BoughtBookSkeleton = () => (
  <div style={{ width: SHELF_ITEM_WIDTH }} className="flex shrink-0 flex-col gap-3">
    <Skeleton className="aspect-[2/3] w-full rounded-cover" />
    <div className="h-0.5 bg-line-strong/50" />
    <Skeleton shape="text" className="h-4 w-full" />
    <Skeleton shape="text" className="h-3 w-2/3" />
    <Skeleton className="h-1.5 w-full rounded-full" />
    <Skeleton shape="control" className="h-8 w-full" />
  </div>
);

export default BoughtBook;
