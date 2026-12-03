import Link from "next/link";
import { cn } from "@/source/lib/cn";

export type SectionProps = {
  /** h2 text. */
  title?: React.ReactNode;
  /** One line under the heading. */
  description?: React.ReactNode;
  /** "See all" link target. */
  seeAllHref?: string;
  /** Default "See all". */
  seeAllLabel?: string;
  /** Extra controls on the heading row (e.g. carousel arrows). */
  actions?: React.ReactNode;
  /** Section rhythm: "page" (py-16 md:py-24), "compact" (py-10 md:py-12), "none". */
  spacing?: "page" | "compact" | "none";
  id?: string;
  className?: string;
  /** Classes for the heading row. */
  headerClassName?: string;
  children: React.ReactNode;
  "aria-label"?: string;
};

/**
 * Section with a heading row. Put it inside a container.
 *
 *   <Section title="New on the shelf" seeAllHref="/books?sort=createdAt:desc">…</Section>
 */
export function Section({
  title,
  description,
  seeAllHref,
  seeAllLabel = "See all",
  actions,
  spacing = "page",
  id,
  className,
  headerClassName,
  children,
  ...aria
}: SectionProps) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={title ? headingId : undefined}
      aria-label={!title ? aria["aria-label"] : undefined}
      className={cn(
        spacing === "page" && "py-16 md:py-24",
        spacing === "compact" && "py-10 md:py-12",
        className,
      )}
    >
      {(title || actions || seeAllHref) && (
        <div className={cn("mb-6 flex items-end justify-between gap-6 md:mb-8", headerClassName)}>
          <div className="flex min-w-0 flex-col gap-1.5">
            {title && (
              <h2 id={headingId} className="font-display text-h2 text-ink">
                {title}
              </h2>
            )}
            {description && <p className="measure text-body text-ink-2">{description}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-4">
            {seeAllHref && (
              <Link
                href={seeAllHref}
                className="rounded-sm text-sm font-semibold text-leaf underline decoration-leaf/35 underline-offset-[5px] transition-colors duration-(--dur-1) hover:decoration-leaf"
              >
                {seeAllLabel}
              </Link>
            )}
            {actions}
          </div>
        </div>
      )}
      {children}
    </section>
  );
}

export default Section;
