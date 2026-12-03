"use client";
import { memo } from "react";
import { ErrorState } from "@/source/components/ui";
import type { ReaderAlign } from "@/source/helpers/read";
import type { ChapterHeading } from "./chapterHtml";
import type { ChapterState, ReaderChapterMeta } from "./types";

const LINE_WIDTHS = ["100%", "96%", "99%", "88%", "100%", "93%", "62%"];

type Props = {
  meta: ReaderChapterMeta;
  heading: ChapterHeading;
  state: ChapterState;
  align: ReaderAlign;
  retrying: boolean;
  onRetry: (n: number) => void;
};

/**
 * One chapter: `<section id="chapter-n">` with its heading and either the
 * sanitised text, a placeholder that reserves the estimated height, or an
 * inline error with a retry that really refetches.
 */
function ChapterSectionImpl({ meta, heading, state, align, retrying, onRetry }: Props) {
  const n = meta.chapterNumber;
  const headAlign = align === "center" || align === "right" ? align : "left";
  return (
    <section
      id={`chapter-${n}`}
      data-chapter={n}
      aria-labelledby={`chapter-${n}-title`}
      aria-busy={state.status === "loading" || undefined}
      className="r-chapter"
    >
      <header className="r-chapter-head r-text-head" data-align={headAlign}>
        {heading.label && <p className="r-chapter-label">{heading.label}</p>}
        <h2 id={`chapter-${n}-title`} tabIndex={-1} className="r-chapter-title outline-none">
          {heading.title}
        </h2>
        <span className="r-chapter-rule" aria-hidden />
      </header>

      {state.status === "loaded" ? (
        <div className="r-text" data-align={align} dangerouslySetInnerHTML={{ __html: state.html ?? "" }} />
      ) : (
        <div
          className="r-placeholder"
          style={{ "--r-words": Math.max(60, meta.wordCount || 0) } as React.CSSProperties}
        >
          {state.status === "error" ? (
            <ErrorState
              compact
              title="This chapter did not load."
              description={state.error}
              onRetry={() => onRetry(n)}
              retrying={retrying}
              className="font-sans"
            />
          ) : (
            <>
            <span className="sr-only">Loading this chapter…</span>
            <div className="r-placeholder-lines" aria-hidden>
              {Array.from({ length: 3 }, (_, p) => (
                <div key={p} className="mb-[1.1em] flex flex-col gap-[0.62em]">
                  {LINE_WIDTHS.slice(p % 2, p % 2 + 5 + (p % 3)).map((w, i, arr) => (
                    <span
                      key={i}
                      className="skeleton block h-[0.62em] rounded-full"
                      style={{ width: i === arr.length - 1 ? "58%" : w }}
                    />
                  ))}
                </div>
              ))}
            </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}

export const ChapterSection = memo(ChapterSectionImpl);
export default ChapterSection;
