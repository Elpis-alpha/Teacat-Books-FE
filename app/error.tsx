"use client";
import { ArrowClockwiseIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/source/components/ui/Button";
import { EmptyState } from "@/source/components/ui/EmptyState";
import { EmptyShelf } from "@/source/components/ui/illustrations";
import { PageShell } from "@/source/components/ui/PageShell";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <PageShell className="justify-center">
      <EmptyState
        as="h1"
        size="page"
        centered
        illustration={<EmptyShelf />}
        title="Something went wrong on our side."
        description="The page could not be shown. Trying again usually helps; if it does not, come back in a little while."
        action={
          <Button size="lg" onClick={() => reset()} leftIcon={<ArrowClockwiseIcon />}>
            Try again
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
