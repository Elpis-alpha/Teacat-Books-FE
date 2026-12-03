"use client";
/**
 * Compatibility layer for old screens. New code uses `PageShell`,
 * `PageSkeleton`, `EmptyState` and `ErrorState` from `@/source/components/ui`.
 */
import Link from "next/link";
import { Button } from "@/source/components/ui/Button";
import { PageSkeleton } from "@/source/components/ui/PageShell";
import { cn } from "@/source/lib/cn";

export const NormalPage = ({
  children,
  className,
  includePadding,
  useStart,
}: {
  children: React.ReactNode | string | number;
  className?: string;
  includePadding?: boolean;
  /** Ignored: the top bar is sticky, no spacer is needed. */
  usePhysicalNavBar?: boolean;
  useStart?: boolean;
}) => {
  return (
    <main
      id="main"
      tabIndex={-1}
      className={cn(
        "flex w-full flex-1 flex-col focus:outline-none",
        includePadding && "p-6",
        useStart ? "items-start justify-start" : "items-center justify-center",
        className,
      )}
    >
      {children}
    </main>
  );
};

/** Page-shaped skeleton. `message` is announced to screen readers only. */
export const LoadingPage = ({
  message,
}: {
  message?: string;
  size?: number;
  onlyMessage?: boolean;
}) => {
  return (
    <>
      {message && (
        <p className="sr-only" role="status">
          {message}
        </p>
      )}
      <PageSkeleton />
    </>
  );
};

export const ErrorPage = ({
  message,
  returnLink,
  returnText,
  returnContent,
  returnClick,
}: {
  message: string;
  returnLink?: string;
  returnText?: string;
  returnClick?: () => void;
  returnContent?: React.ReactNode | string | number;
}) => {
  return (
    <NormalPage includePadding useStart className="container-page gap-5 py-16 md:py-24">
      <h1 className="font-display text-h2 text-ink">{message}</h1>
      <div className="flex flex-wrap gap-3">
        {returnLink && (
          <Button asChild variant="secondary">
            <Link href={returnLink}>{returnText ?? "Go back"}</Link>
          </Button>
        )}
        {returnClick && (
          <Button variant="secondary" onClick={returnClick}>
            {returnText ?? "Try again"}
          </Button>
        )}
      </div>
      {returnContent || null}
    </NormalPage>
  );
};
