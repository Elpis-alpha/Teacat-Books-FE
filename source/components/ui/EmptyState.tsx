import { cn } from "@/source/lib/cn";

export type EmptyStateProps = {
  /** An illustration from `ui/illustrations` (sized by this component). */
  illustration?: React.ReactNode;
  title: React.ReactNode;
  /** One sentence that says what to do next. */
  description?: React.ReactNode;
  /** Primary action (a Button). */
  action?: React.ReactNode;
  /** Secondary action. */
  secondaryAction?: React.ReactNode;
  /** "page" is roomier and can be centred; "inline" sits in a section. */
  size?: "inline" | "page";
  /** Centre the block (404/error pages only). */
  centered?: boolean;
  /** Heading level. Default h2 (h1 for page-level empty pages). */
  as?: "h1" | "h2" | "h3";
  className?: string;
};

/**
 * Inviting empty state.
 *
 *   <EmptyState illustration={<EmptyShelf />} title="Your shelf is empty."
 *     description="Books you buy live here."
 *     action={<Button asChild><Link href="/books">Browse the catalogue</Link></Button>} />
 */
export function EmptyState({
  illustration,
  title,
  description,
  action,
  secondaryAction,
  size = "inline",
  centered = false,
  as: H = "h2",
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4",
        size === "page" ? "py-16 md:py-24" : "rounded-card border border-dashed border-line px-6 py-10 md:px-10",
        centered ? "items-center text-center" : "items-start",
        className,
      )}
    >
      {illustration && (
        <div className={cn("text-ink-3 [&_svg]:h-auto", size === "page" ? "[&_svg]:w-44" : "[&_svg]:w-32")}>
          {illustration}
        </div>
      )}
      <div className={cn("flex flex-col gap-1.5", centered && "items-center")}>
        <H className={cn("font-display text-ink", size === "page" ? "text-h2" : "text-h3")}>{title}</H>
        {description && <p className="measure text-body text-ink-2">{description}</p>}
      </div>
      {(action || secondaryAction) && (
        <div className={cn("flex flex-wrap gap-3 pt-1", centered && "justify-center")}>
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}

export default EmptyState;
