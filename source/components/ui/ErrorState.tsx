"use client";
import { ArrowClockwiseIcon } from "@phosphor-icons/react";
import { cn } from "@/source/lib/cn";
import { Button } from "./Button";

export type ErrorStateProps = {
  /** What failed, e.g. "We could not load your books." */
  title?: React.ReactNode;
  /** Detail or the API's errorMessage. */
  description?: React.ReactNode;
  /** Shows a "Try again" button. */
  onRetry?: () => void;
  retrying?: boolean;
  retryLabel?: string;
  /** Optional secondary link/button. */
  secondaryAction?: React.ReactNode;
  /** Tighter variant for inside cards and lists. */
  compact?: boolean;
  className?: string;
};

/**
 * What failed plus "Try again".
 *
 *   {status === "error" && <ErrorState title="We could not load the catalogue." description={error} onRetry={refetch} />}
 */
export function ErrorState({
  title = "Something went wrong.",
  description = "We could not reach the library. Check your connection and try again.",
  onRetry,
  retrying,
  retryLabel = "Try again",
  secondaryAction,
  compact = false,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-start gap-3 rounded-card border border-stamp/25 bg-stamp-soft/40",
        compact ? "px-4 py-4" : "px-6 py-8 md:px-8",
        className,
      )}
    >
      <div className="flex flex-col gap-1">
        <p className={cn("text-ink", compact ? "font-semibold" : "font-display text-h3")}>{title}</p>
        {description && <p className="measure text-sm text-ink-2">{description}</p>}
      </div>
      {(onRetry || secondaryAction) && (
        <div className="flex flex-wrap gap-3">
          {onRetry && (
            <Button
              variant="secondary"
              size={compact ? "sm" : "md"}
              onClick={onRetry}
              loading={retrying}
              loadingText="Trying again…"
              leftIcon={<ArrowClockwiseIcon />}
            >
              {retryLabel}
            </Button>
          )}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}

export default ErrorState;
