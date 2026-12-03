import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { cn } from "@/source/lib/cn";

export type Crumb = { label: string; href?: string };

export type PageHeaderProps = {
  /** The page's only h1. */
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Buttons on the right (below on mobile). */
  actions?: React.ReactNode;
  breadcrumb?: Crumb[];
  /** Something above the title row but below the breadcrumb (e.g. a back link). */
  meta?: React.ReactNode;
  /** "page" (h1 size) or "desk" (smaller, for author/admin screens). */
  size?: "page" | "desk";
  className?: string;
};

/**
 * Page title block.
 *
 *   <PageHeader title="My books" description="Your loan and your library."
 *     actions={<Button asChild variant="secondary"><Link href="/books">Browse</Link></Button>} />
 */
export function PageHeader({ title, description, actions, breadcrumb, meta, size = "page", className }: PageHeaderProps) {
  return (
    <header className={cn("flex flex-col gap-4", className)}>
      {breadcrumb && breadcrumb.length > 0 && (
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-ink-3">
            {breadcrumb.map((c, i) => (
              <li key={i} className="inline-flex items-center gap-1">
                {i > 0 && <CaretRightIcon aria-hidden className="size-3.5" />}
                {c.href ? (
                  <Link href={c.href} className="rounded-sm transition-colors duration-(--dur-1) hover:text-ink">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current="page" className="text-ink-2">
                    {c.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}
      {meta}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-8">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className={cn("font-display text-ink", size === "page" ? "text-h1" : "text-h2")}>{title}</h1>
          {description && <p className="measure text-lead text-ink-2">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
      </div>
    </header>
  );
}

export default PageHeader;
