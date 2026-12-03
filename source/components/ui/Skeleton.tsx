import { cn } from "@/source/lib/cn";

export type SkeletonProps = React.HTMLAttributes<HTMLDivElement> & {
  /** Shape helpers; or size it with className. */
  shape?: "rect" | "text" | "circle" | "control" | "card";
};

/**
 * Shimmering placeholder. Match the final layout exactly.
 *
 *   <Skeleton className="h-6 w-40" shape="text" />
 */
export function Skeleton({ className, shape = "rect", ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden
      className={cn(
        "skeleton",
        shape === "rect" && "rounded-[6px]",
        shape === "text" && "h-[0.9em] rounded-[4px]",
        shape === "circle" && "rounded-full",
        shape === "control" && "h-11 rounded-control",
        shape === "card" && "rounded-card",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Lines of text. The last line is shorter.
 *
 *   <TextSkeleton lines={3} />
 */
export function TextSkeleton({
  lines = 3,
  className,
  lineClassName,
}: {
  lines?: number;
  className?: string;
  lineClassName?: string;
}) {
  return (
    <div aria-hidden className={cn("flex flex-col gap-2.5", className)}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton
          key={i}
          shape="text"
          className={cn("h-3.5", i === lines - 1 && lines > 1 ? "w-3/5" : "w-full", lineClassName)}
        />
      ))}
    </div>
  );
}

const bookWidths = { xs: 56, sm: 96, md: 148, lg: 220, xl: 320 } as const;

/**
 * Placeholder for a `<Book>` of the same size (with or without the caption lines
 * a `BookCard cover` shows).
 *
 *   <BookSkeleton size="md" withCaption />
 */
export function BookSkeleton({
  size = "md",
  withCaption = false,
  fluid = false,
  className,
}: {
  size?: keyof typeof bookWidths;
  withCaption?: boolean;
  /** Fill the parent width instead of the fixed size width. */
  fluid?: boolean;
  className?: string;
}) {
  return (
    <div aria-hidden className={cn("flex flex-col gap-3", className)} style={fluid ? undefined : { width: bookWidths[size] }}>
      <Skeleton className="aspect-[2/3] w-full rounded-cover" />
      {withCaption && (
        <div className="flex flex-col gap-2 pt-1">
          <Skeleton shape="text" className="h-4 w-11/12" />
          <Skeleton shape="text" className="h-3 w-1/2" />
          <Skeleton shape="text" className="mt-1 h-3 w-2/3" />
        </div>
      )}
    </div>
  );
}

export default Skeleton;
