import Link from "next/link";
import { Button, ClosedBook, EmptyState, PageShell } from "@/source/components/ui";

export default function BookNotFound() {
  return (
    <PageShell>
      <EmptyState
        size="page"
        centered
        as="h1"
        illustration={<ClosedBook />}
        title="This book is not on the shelf."
        description="It may have been withdrawn, or the link is mistyped. The catalogue has everything that is on loan or for sale."
        action={
          <Button asChild>
            <Link href="/books">Browse the catalogue</Link>
          </Button>
        }
      />
    </PageShell>
  );
}
