import { ArrowRightIcon, FileIcon } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/source/lib/cn";
import { cloudinaryUrl } from "@/source/lib/image";
import { DiffText, diffWords } from "./WordDiff";

type DiffBase = { className?: string; beforeLabel?: string; afterLabel?: string };

export type DiffProps = DiffBase &
  (
    | {
        kind: "text";
        before?: string | null;
        after?: string | null;
        prose?: boolean;
        /** Highlight changed words (see `WordDiff`). Default false: plain text. */
        words?: boolean;
      }
    | { kind: "image"; before?: string | null; after?: string | null; aspect?: string }
    | { kind: "tags"; before?: { title: string; slug: string }[]; after?: { title: string; slug: string }[] }
    | { kind: "file"; before?: { name: string; href?: string } | null; after?: { name: string; href?: string } | null }
  );

function Pane({ label, tone, children }: { label: string; tone: "before" | "after"; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 flex-col gap-2 rounded-[12px] border p-4",
        tone === "before" ? "border-line bg-paper-sunk/60" : "border-leaf/30 bg-leaf-soft/35",
      )}
    >
      <p className={cn("text-xs", tone === "before" ? "text-ink-3" : "text-leaf")}>{label}</p>
      {children}
    </div>
  );
}

/**
 * Before/after comparison for ticket changes.
 *
 *   <Diff kind="text" before={t.updateMeta.oldText} after={t.updateMeta.newText} />
 *   <Diff kind="image" before={old} after={next} aspect="2 / 3" />
 *   <Diff kind="tags" before={oldTags} after={newTags} />
 */
export function Diff(props: DiffProps) {
  const { className, beforeLabel = "Before", afterLabel = "After" } = props;
  let before: React.ReactNode = null;
  let after: React.ReactNode = null;

  if (props.kind === "text") {
    const cls = cn("whitespace-pre-wrap text-sm text-ink", props.prose && "font-reading text-read");
    const d = props.words && props.before && props.after ? diffWords(props.before, props.after) : null;
    before = !props.before ? (
      <p className="text-sm text-ink-3">Empty</p>
    ) : d ? (
      <DiffText segments={d.before} side="before" prose={props.prose} />
    ) : (
      <p className={cn(cls, "text-ink-2")}>{props.before}</p>
    );
    after = !props.after ? (
      <p className="text-sm text-ink-3">Empty</p>
    ) : d ? (
      <DiffText segments={d.after} side="after" prose={props.prose} />
    ) : (
      <p className={cls}>{props.after}</p>
    );
  } else if (props.kind === "image") {
    const img = (src?: string | null) =>
      src ? (
        <img
          src={cloudinaryUrl(src, { w: 480, ar: null, crop: "limit" })}
          alt=""
          loading="lazy"
          className="w-full rounded-[6px] bg-paper-sunk object-cover"
          style={{ aspectRatio: props.aspect ?? "auto" }}
        />
      ) : (
        <p className="text-sm text-ink-3">No image</p>
      );
    before = img(props.before);
    after = img(props.after);
  } else if (props.kind === "tags") {
    const b = new Set((props.before ?? []).map((t) => t.slug));
    const a = new Set((props.after ?? []).map((t) => t.slug));
    const chips = (list: { title: string; slug: string }[] | undefined, other: Set<string>, tone: "before" | "after") =>
      list && list.length ? (
        <ul className="flex flex-wrap gap-1.5">
          {list.map((t) => {
            const changed = !other.has(t.slug);
            return (
              <li
                key={t.slug}
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-xs",
                  changed && tone === "before" && "border-stamp/30 bg-stamp-soft text-stamp line-through",
                  changed && tone === "after" && "border-leaf/30 bg-leaf-soft text-leaf",
                  !changed && "border-line bg-card text-ink-2",
                )}
              >
                {changed && tone === "after" && <span className="sr-only">Added: </span>}
                {changed && tone === "before" && <span className="sr-only">Removed: </span>}
                {t.title}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-ink-3">No tags</p>
      );
    before = chips(props.before, a, "before");
    after = chips(props.after, b, "after");
  } else {
    const file = (f?: { name: string; href?: string } | null) =>
      f ? (
        <p className="flex items-center gap-2 text-sm text-ink">
          <FileIcon aria-hidden className="size-4 text-ink-3" />
          {f.href ? (
            <a href={f.href} target="_blank" rel="noreferrer" className="truncate text-leaf underline underline-offset-4">
              {f.name}
            </a>
          ) : (
            <span className="truncate">{f.name}</span>
          )}
        </p>
      ) : (
        <p className="text-sm text-ink-3">No file</p>
      );
    before = file(props.before);
    after = file(props.after);
  }

  return (
    <div className={cn("flex flex-col items-stretch gap-2 md:flex-row md:items-center", className)}>
      <Pane label={beforeLabel} tone="before">
        {before}
      </Pane>
      <ArrowRightIcon aria-hidden className="mx-auto size-4 shrink-0 rotate-90 text-ink-3 md:rotate-0" />
      <Pane label={afterLabel} tone="after">
        {after}
      </Pane>
    </div>
  );
}

export default Diff;
