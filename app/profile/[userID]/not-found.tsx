import Link from "next/link";
import { Button, EmptyState, EmptyShelf, PageShell } from "@/source/components/ui";

export default function NotFound() {
  return (
    <PageShell className="justify-center">
      <EmptyState
        as="h1"
        size="page"
        centered
        illustration={<EmptyShelf />}
        title="We could not find that reader."
        description="The link may be old, or the profile may have been removed."
        action={
          <Button asChild size="lg">
            <Link href="/books">Browse the catalogue</Link>
          </Button>
        }
      />
    </PageShell>
  );
}
