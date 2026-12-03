import Link from "next/link";
import { Section } from "@/source/components/ui";
import type { HomeTag } from "./types";

/** "Browse by shelf": the most used tags as large serif links with counts. */
export function ShelfTags({ tags }: { tags: HomeTag[] }) {
  if (tags.length === 0) return null;
  return (
    <Section id="shelves" title="Browse by shelf" className="container-page pt-0 md:pt-0">
      <ul className="flex max-w-5xl flex-wrap items-baseline gap-x-9 gap-y-4 md:gap-x-12 md:gap-y-5">
        {tags.map((t) => (
          <li key={t.slug}>
            <Link
              href={`/books?tags=${encodeURIComponent(t.slug)}`}
              className="group inline-flex items-baseline gap-2 rounded-sm text-ink transition-colors duration-(--dur-2) ease-out hover:text-leaf"
            >
              <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1.5px] bg-[position:0_100%] bg-no-repeat pb-0.5 font-display text-h3 transition-[background-size] duration-(--dur-2) ease-(--ease-out) group-hover:bg-[length:100%_1.5px] group-focus-visible:bg-[length:100%_1.5px]">
                {t.title}
              </span>
              <span className="text-sm tabular-nums text-ink-3">
                {t.bookCount}
                <span className="sr-only">{t.bookCount === 1 ? " book" : " books"}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export default ShelfTags;
