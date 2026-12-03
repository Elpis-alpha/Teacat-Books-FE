import type { Metadata } from "next";
import Link from "next/link";
import routes from "@/source/api/routes";
import { Book } from "@/source/components/ui/Book";
import { Button } from "@/source/components/ui/Button";
import { PageShell } from "@/source/components/ui/PageShell";
import { authorOf } from "@/source/lib/format";
import type { BookInterface } from "@/source/types/states";

export const metadata: Metadata = { title: "Cover morph test", robots: { index: false, follow: false } };

/** Test bench for the cover morph: a large static-named cover like the book page will have. */
export default async function MorphTest({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let book: BookInterface | null = null;
  try {
    const res = await fetch(routes.book.meta(id), { cache: "no-store" });
    const json = (await res.json()) as { book?: BookInterface };
    book = json.book ?? null;
  } catch {
    book = null;
  }
  return (
    <PageShell>
      <div className="flex flex-col gap-10 md:flex-row md:items-end">
        <Book
          src={book?.mainImage}
          title={book?.title ?? "Unknown book"}
          author={authorOf(book)?.name}
          size="xl"
          vtName={`book-${id}`}
          priority
        />
        <div className="flex flex-col gap-4">
          <h1 className="font-display text-h1 text-ink">{book?.title ?? "Unknown book"}</h1>
          <p className="text-ink-2">Cover morph test page. Use the browser back button, or:</p>
          <div>
            <Button asChild variant="secondary">
              <Link href="/styleguide#cards">Back to the styleguide</Link>
            </Button>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
