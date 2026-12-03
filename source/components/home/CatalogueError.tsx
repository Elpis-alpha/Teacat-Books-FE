"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ErrorState } from "@/source/components/ui";

/** Shown in place of the book sections when the catalogue could not be loaded. */
export function CatalogueError() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [tried, setTried] = useState(false);
  return (
    <div className="container-page py-16 md:py-24">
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
