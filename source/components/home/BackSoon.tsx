"use client";
import { BookCard, Section } from "@/source/components/ui";
import { useHomeMine } from "./MineProvider";
import type { HomeBook } from "./types";

/** "All copies out": books with no free copy, soonest back first. Proof the scarcity is real. */
export function BackSoon({ books }: { books: HomeBook[] }) {
  const { mineOf, dueOf } = useHomeMine();
  if (books.length === 0) return null;
  return (
    <Section
      id="back-soon"
      title="All copies out"
      description="Every copy of these is with a reader right now. Each one comes back on its due date."
      className="container-page pt-0 md:pt-0"
    >
      <ul className="grid gap-4 lg:grid-cols-2">
        {books.slice(0, 6).map((b) => (
          <li key={b._id} className="flex">
            <BookCard
              variant="row"
              size="xs"
              className="w-full"
              // A compact row: no description or tags, the availability sentence carries it.
              book={{ ...b, description: undefined }}
              hide={{ tags: true, price: true }}
              nextDueBack={b.nextDueBack}
              mine={mineOf(b._id)}
              dueAt={dueOf(b._id)}
            />
          </li>
        ))}
      </ul>
    </Section>
  );
}

export default BackSoon;
