"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ErrorState } from "@/source/components/ui";

/** Shown in place of the book sections when the catalogue could not be loaded. */
export function CatalogueError() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [tried, setTried] = useState(false);
  // The hero above already ends with generous padding; like the featured
  // shelf, this adds only a small top gap.
  return (
    <div className="container-page pb-16 pt-4 md:pb-24 md:pt-4">
      <ErrorState
        title="We could not load the catalogue."
        description={
          tried
            ? "The library is still not answering. Check your connection, or try again in a minute."
            : "We could not reach the library. Check your connection and try again."
        }
        retrying={pending}
        onRetry={() => {
          setTried(true);
          start(() => router.refresh());
        }}
      />
    </div>
  );
}

export default CatalogueError;
