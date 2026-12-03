"use client";
import { BookCard, EmptyShelf, EmptyState, Section, Shelf, ShelfControls, useShelf } from "@/source/components/ui";
import { useHomeMine } from "./MineProvider";
import type { HomeBook } from "./types";

/** "Featured this month": a scrolling shelf of up to eight featured books. */
export function FeaturedShelf({ books }: { books: HomeBook[] }) {
  const shelf = useShelf();
  const { mineOf, dueOf } = useHomeMine();
  const shown = books.slice(0, 8);
  const reserve = shown.some((b) => mineOf(b._id));
  return (
    <Section
      id="featured"
      title="Featured this month"
      seeAllHref="/books"
      actions={books.length > 0 ? <ShelfControls controller={shelf} /> : undefined}
      className="container-page pt-4 md:pt-4"
    >
      {books.length === 0 ? (
        <EmptyState
          illustration={<EmptyShelf />}
          title="Nothing on the shelves yet."
          description="New books appear here as soon as a librarian shelves them."
        />
      ) : (
        <Shelf controller={shelf} label="Featured this month">
          {shown.map((b) => (
            <BookCard
              key={b._id}
              book={b}
              onShelf
              mine={mineOf(b._id)}
              dueAt={dueOf(b._id)}
              reserveOwnership={reserve}
            />
          ))}
        </Shelf>
      )}
    </Section>
  );
}

export default FeaturedShelf;
