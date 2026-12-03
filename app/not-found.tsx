import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/source/components/ui/Button";
import { EmptyState } from "@/source/components/ui/EmptyState";
import { EmptyShelf } from "@/source/components/ui/illustrations";
import { PageShell } from "@/source/components/ui/PageShell";

export const metadata: Metadata = {
  title: "Not on the shelf",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <PageShell className="justify-center">
      <EmptyState
        as="h1"
        size="page"
        centered
        illustration={<EmptyShelf />}
        title="This page is not on the shelf."
        description="The link may be old, or the book may have been withdrawn."
        action={
          <Button asChild size="lg">
            <Link href="/books">Browse the catalogue</Link>
          </Button>
        }
        secondaryAction={
          <Button asChild size="lg" variant="secondary">
            <Link href="/">Go home</Link>
          </Button>
        }
      />
    </PageShell>
  );
}
