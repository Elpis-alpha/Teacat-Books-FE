import Link from "next/link";
import { cn } from "@/source/lib/cn";

/** Compact desk section: an h2 at card-title size, an optional link on the right. */
export function DeskSection({
  title,
  description,
  href,
  hrefLabel = "See all",
  actions,
  className,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  href?: string;
  hrefLabel?: string;
  actions?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-label={title} className={cn("flex flex-col gap-3", className)}>
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-h3 text-ink">{title}</h2>
          {description && <p className="text-sm text-ink-2">{description}</p>}
        </div>
        {actions}
        {href && (
          <Link
            href={href}
            className="shrink-0 rounded-sm text-sm font-semibold text-leaf underline decoration-leaf/35 underline-offset-4 hover:decoration-leaf"
          >
            {hrefLabel}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
