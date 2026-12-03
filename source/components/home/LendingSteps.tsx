"use client";
import { CopyMarks, LoanMeter, LoanSlip } from "@/source/components/ui";
import { cn } from "@/source/lib/cn";
import { copyNo, formatPrice, toDate } from "@/source/lib/format";
import type { DemoDates } from "./types";

/** A single numbered copy, as a small paper token. */
function CopyToken({ n, out }: { n: number; out?: boolean }) {
  return (
    <li
      className={cn(
        "flex flex-col gap-2 rounded-slip border px-3 pb-2.5 pt-3",
        out ? "border-dashed border-line-strong text-ink-3" : "border-leaf/35 bg-leaf-soft/60 text-leaf",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "block h-5 w-1.5 rounded-[1px] border-[1.5px]",
          out ? "border-line-strong" : "border-leaf bg-leaf",
        )}
      />
      <span className="stamp-text text-sm leading-none">No. {copyNo(n)}</span>
      <span className="text-xs">{out ? "Out" : "On the shelf"}</span>
    </li>
  );
}

function Step({
  n,
  title,
  children,
  demo,
}: {
  n: number;
  title: string;
  children: React.ReactNode;
  demo: React.ReactNode;
}) {
  return (
    <li className="grid gap-y-6 md:grid-cols-2 md:items-center md:gap-x-10 lg:row-span-2 lg:grid-cols-1 lg:grid-rows-subgrid lg:items-stretch">
      <div className="flex flex-col">
        <span aria-hidden className="font-display text-h2 tabular-nums text-ink-3">
          {n}
        </span>
        <h3 className="mt-3 font-display text-h3 text-ink">{title}</h3>
        <p className="measure mt-2 text-body text-ink-2">{children}</p>
      </div>
      <div className="flex min-h-56 flex-col justify-center rounded-card border border-line bg-card p-6">
        {demo}
      </div>
    </li>
  );
}

/** "How lending works": three numbered steps, each shown with the real component. */
export function LendingSteps({ dates, minPrice }: { dates: DemoDates; minPrice?: number | null }) {
  const today = toDate(dates.today) ?? undefined;
  return (
    <section id="lending" aria-labelledby="lending-title" className="scroll-mt-24 border-y border-line bg-paper-sunk/50">
      <div className="container-page py-16 md:py-24">
        <h2 id="lending-title" className="font-display text-h2 text-ink">
          How lending works
        </h2>
        <p className="measure mt-2 text-body text-ink-2">
          Every book on Teacat has a fixed number of copies, and one reader holds each copy at a time.
        </p>

        <ol className="mt-10 grid gap-x-8 gap-y-14 md:mt-14 lg:grid-cols-3 lg:grid-rows-[auto_auto]">
          <Step
            n={1}
            title="Pick a copy."
            demo={
              <div className="flex flex-col gap-6">
                <CopyMarks size="md" total={12} available={8} />
                <ul className="grid grid-cols-3 gap-2.5" aria-label="Three of the copies">
                  <CopyToken n={3} />
                  <CopyToken n={4} out />
                  <CopyToken n={5} />
                </ul>
              </div>
            }
          >
            Each book has a fixed number of copies. If one is on the shelf, it is yours to borrow, free.
          </Step>

          <Step
            n={2}
            title="Read for fourteen days."
            demo={
              <div className="flex flex-col gap-5">
                <LoanMeter borrowedAt={dates.fiveDaysAgo} dueAt={dates.nineDaysFromNow} now={today} />
                <figure className="rounded-[6px] border border-line bg-raised px-5 pb-4 pt-3.5 shadow-rest">
                  <figcaption className="flex justify-between text-xs text-ink-3">
                    <span>Chapter 3</span>
                    <span className="tabular-nums">41%</span>
                  </figcaption>
                  <blockquote className="mt-2 line-clamp-3 font-reading text-sm leading-[1.7] text-ink">
                    The lamps were already lit when she found the copy, third shelf from the
                    window.
                  </blockquote>
                </figure>
              </div>
            }
          >
            Read in the browser on any device. Your place and bookmarks are saved.
          </Step>

          <Step
            n={3}
            title="Return it, or it returns itself."
            demo={
              <div className="flex justify-center py-1">
                <LoanSlip
                  size="sm"
                  tilted
                  copyNumber={5}
                  totalCopies={12}
                  borrowedAt={dates.tenDaysAgo}
                  dueAt={dates.fourDaysFromNow}
                  returnedAt={dates.threeDaysAgo}
                  state="returned"
                />
              </div>
            }
          >
            Finished early? Return the copy so the next reader can have it. On the due date it goes back
            on its own.
          </Step>
        </ol>

        <p className="mt-14 flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line pt-8 text-lead text-ink-2">
          <span>
            Would rather keep it? <strong className="font-semibold text-ink">Buy the book</strong> and it stays in
            your library, with an EPUB download.
          </span>
          {typeof minPrice === "number" && minPrice > 0 && (
            <span className="inline-flex items-baseline gap-1.5 rounded-full bg-tea-soft px-3 py-1 text-sm text-tea-ink">
              From <span className="font-semibold tabular-nums">{formatPrice(minPrice)}</span>
            </span>
          )}
        </p>
      </div>
    </section>
  );
}

export default LendingSteps;
