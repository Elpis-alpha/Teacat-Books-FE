"use client";
import { BookCard, EmptyShelf, EmptyState, Section } from "@/source/components/ui";
import { useHomeMine } from "./MineProvider";
import type { HomeBook } from "./types";

/** "Just shelved": the twelve newest books as a grid. */
export function JustShelved({ books }: { books: HomeBook[] }) {
  const { mineOf, dueOf } = useHomeMine();
  const shown = books.slice(0, 12);
  const reserve = shown.some((b) => mineOf(b._id));
  return (
    <Section
      id="new"
      title="Just shelved"
      seeAllHref="/books?sort=createdAt:desc"
      seeAllLabel="Browse everything"
      className="container-page"
    >
      {books.length === 0 ? (
        <EmptyState
          illustration={<EmptyShelf />}
          title="Nothing on the shelves yet."
          description="New books appear here as soon as a librarian shelves them."
        />
      ) : (
        <ul className="grid grid-cols-2 gap-x-5 gap-y-12 sm:grid-cols-3 md:grid-cols-4 md:gap-x-7 xl:grid-cols-6">
          {shown.map((b) => (
            <li key={b._id} className="flex">
              <BookCard book={b} className="w-full" mine={mineOf(b._id)} dueAt={dueOf(b._id)} reserveOwnership={reserve} />
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

export default JustShelved;
