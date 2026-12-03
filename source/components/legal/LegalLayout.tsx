import { ReactNode } from "react";
import { PageHeader } from "@/source/components/ui/PageHeader";
import { formatDate } from "@/source/lib/format";
import LegalToc from "./LegalToc";

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/**
 * Reading layout for long text: a 46rem column in Literata, and on wide
 * screens a sticky table of contents built from the h2 headings.
 */
const LegalLayout = ({
  title,
  updated,
  description,
  children,
}: {
  title: string;
  updated?: Date;
  description?: ReactNode;
  children: ReactNode;
}) => {
  return (
    <main id="main" tabIndex={-1} className="container-page flex-1 pb-16 pt-8 focus:outline-none md:pb-24 md:pt-12">
      <div className="mx-auto grid max-w-[74rem] gap-12 xl:grid-cols-[minmax(0,46rem)_15rem] xl:justify-center xl:gap-20">
        <div className="min-w-0">
          <PageHeader
            title={title}
            description={description}
            meta={
              updated ? (
                <p className="text-sm text-ink-3">
                  Last updated <time dateTime={updated.toISOString()}>{formatDate(updated)}</time>
                </p>
              ) : undefined
            }
          />
          <article data-legal-body className="mt-8 border-t border-line pt-2 font-reading text-read text-ink md:mt-10">
            {children}
          </article>
        </div>
        <LegalToc />
      </div>
    </main>
  );
};
export default LegalLayout;

export const LegalHeading = ({ children }: { children: ReactNode }) => (
  <h2
    id={typeof children === "string" ? slugify(children) : undefined}
    className="mb-3 mt-12 scroll-mt-[calc(var(--topbar-h)+1.5rem)] font-display text-h2 text-ink first:mt-8"
  >
    {children}
  </h2>
);

export const LegalText = ({ children }: { children: ReactNode }) => (
  <p className="measure-read mt-4 text-pretty text-ink">{children}</p>
);

export const LegalList = ({ items }: { items: ReactNode[] }) => (
  <ul className="measure-read mt-4 list-disc space-y-2 pl-6 marker:text-ink-3">
    {items.map((item, i) => (
      <li key={i} className="text-pretty pl-1">
        {item}
      </li>
    ))}
  </ul>
);
