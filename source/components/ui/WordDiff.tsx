import { cn } from "@/source/lib/cn";

/** A run of text on one side of a word diff; `changed` runs are highlighted. */
export type WordDiffSegment = { text: string; changed: boolean };
type Seg = WordDiffSegment;

function tokens(s: string) {
  return s.match(/\s+|\S+/g) ?? [];
}

/**
 * Longest-common-subsequence word diff. Returns the two sides with changed runs
 * flagged. Whitespace is kept, so joining a side's segments gives the input
 * back. Very large inputs (over ~2M word pairs) are marked changed wholesale.
 *
 *   const { before, after } = diffWords(oldText, newText);
 *   <DiffText segments={before} side="before" />
 *   <DiffText segments={after} side="after" />
 */
export function diffWords(a: string, b: string): { before: Seg[]; after: Seg[] } {
  const A = tokens(a);
  const B = tokens(b);
  const aw = A.map((t, i) => [t, i] as const).filter(([t]) => /\S/.test(t));
  const bw = B.map((t, i) => [t, i] as const).filter(([t]) => /\S/.test(t));
  const n = aw.length;
  const m = bw.length;
  const changedA = new Set<number>();
  const changedB = new Set<number>();

  if (n * m > 2_000_000) {
    // Too large to diff word by word: mark everything.
    aw.forEach(([, i]) => changedA.add(i));
    bw.forEach(([, i]) => changedB.add(i));
  } else {
    const w = m + 1;
    const dp = new Uint16Array((n + 1) * w);
    for (let i = n - 1; i >= 0; i--)
      for (let j = m - 1; j >= 0; j--)
        dp[i * w + j] = aw[i][0] === bw[j][0] ? dp[(i + 1) * w + j + 1] + 1 : Math.max(dp[(i + 1) * w + j], dp[i * w + j + 1]);
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (aw[i][0] === bw[j][0]) {
        i++;
        j++;
      } else if (dp[(i + 1) * w + j] >= dp[i * w + j + 1]) changedA.add(aw[i++][1]);
      else changedB.add(bw[j++][1]);
    }
    while (i < n) changedA.add(aw[i++][1]);
    while (j < m) changedB.add(bw[j++][1]);
  }

  const build = (T: string[], changed: Set<number>): Seg[] => {
    const out: Seg[] = [];
    T.forEach((t, idx) => {
      const isSpace = !/\S/.test(t);
      const flag = isSpace ? false : changed.has(idx);
      const last = out[out.length - 1];
      if (isSpace && last?.changed) {
        // Whitespace between two changed words stays inside the highlight.
        const next = T.slice(idx + 1).find((x) => /\S/.test(x));
        const nextIdx = next !== undefined ? T.indexOf(next, idx + 1) : -1;
        if (nextIdx >= 0 && changed.has(nextIdx)) {
          last.text += t;
          return;
        }
      }
      if (last && last.changed === flag) last.text += t;
      else out.push({ text: t, changed: flag });
    });
    return out;
  };
  return { before: build(A, changedA), after: build(B, changedB) };
}

export type DiffTextProps = {
  segments: Seg[];
  side: "before" | "after";
  /** Reading font and leading (book descriptions, chapter text). */
  prose?: boolean;
  className?: string;
};

/** One side of a word diff. `side="before"` marks removals (`<del>`), `"after"` additions (`<ins>`). */
export function DiffText({ segments, side, prose, className }: DiffTextProps) {
  const Mark = side === "before" ? "del" : "ins";
  return (
    <p className={cn("whitespace-pre-wrap break-words text-sm text-ink", prose && "font-reading leading-relaxed", className)}>
      {segments.map((s, i) =>
        s.changed ? (
          <Mark
            key={i}
            className={cn(
              "rounded-[3px] px-0.5 no-underline",
              side === "before" ? "bg-stamp-soft text-stamp line-through decoration-stamp/60" : "bg-leaf-soft text-leaf",
            )}
          >
            {s.text}
          </Mark>
        ) : (
          <span key={i}>{s.text}</span>
        ),
      )}
    </p>
  );
}

/**
 * Both sides of a word diff, stacked (or pass `layout="columns"`).
 *
 *   <WordDiff before={t.updateMeta.oldDescription} after={t.updateMeta.newDescription} prose />
 */
export function WordDiff({
  before,
  after,
  prose,
  layout = "stacked",
  beforeLabel = "Before",
  afterLabel = "After",
  className,
}: {
  before?: string | null;
  after?: string | null;
  prose?: boolean;
  layout?: "stacked" | "columns";
  beforeLabel?: string;
  afterLabel?: string;
  className?: string;
}) {
  const d = diffWords(before ?? "", after ?? "");
  return (
    <div className={cn("grid gap-4", layout === "columns" && "md:grid-cols-2", className)}>
      <div className="min-w-0">
        <p className="mb-1.5 text-xs text-ink-3">{beforeLabel}</p>
        <DiffText segments={d.before} side="before" prose={prose} />
      </div>
      <div className="min-w-0">
        <p className="mb-1.5 text-xs text-leaf">{afterLabel}</p>
        <DiffText segments={d.after} side="after" prose={prose} />
      </div>
    </div>
  );
}

export default WordDiff;
