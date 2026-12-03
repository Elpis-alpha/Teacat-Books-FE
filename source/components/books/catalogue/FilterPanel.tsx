"use client";
import { CaretDownIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useMemo, useState } from "react";
import { Checkbox, RadioGroup, SearchInput } from "@/source/components/ui";
import { cn } from "@/source/lib/cn";
import { dur, ease } from "@/source/lib/motion";
import {
  RATING_OPTIONS,
  STATUS_OPTIONS,
  slugTitle,
  type Filters,
  type StatusParam,
  type TagInfo,
} from "./params";

const TOP_TAGS = 10;

function Group({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <fieldset className={cn("flex min-w-0 flex-col border-0 p-0", className)}>
      <legend className="float-left mb-3 w-full text-sm font-semibold text-ink">{title}</legend>
      {children}
    </fieldset>
  );
}

function Shelves({ tags, selected, onChange }: { tags: TagInfo[]; selected: string[]; onChange: (slugs: string[]) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [needle, setNeedle] = useState("");
  const listId = useId();

  // Tags in the URL that the tag list does not know (or that sit below the top ten) stay visible.
  const known = useMemo(() => new Map(tags.map((t) => [t.slug, t])), [tags]);
  const top = tags.slice(0, TOP_TAGS);
  const extra = selected
    .filter((s) => !top.some((t) => t.slug === s))
    .map((s) => known.get(s) ?? { title: slugTitle(s), slug: s, bookCount: 0 });

  const query = needle.trim().toLowerCase();
  const rest = tags.slice(TOP_TAGS).filter((t) => !selected.includes(t.slug) && (!query || t.title.toLowerCase().includes(query)));
  const hiddenCount = tags.length - TOP_TAGS;

  const toggle = (slug: string, on: boolean) =>
    onChange(on ? [...selected.filter((s) => s !== slug), slug] : selected.filter((s) => s !== slug));

  const row = (t: TagInfo) => (
    <li key={t.slug} className="flex items-center gap-3">
      <Checkbox
        className="min-w-0 flex-1 py-1 pointer-coarse:py-2 [&>div:last-child]:min-w-0 [&_label]:block [&_label]:truncate"
        label={t.title}
        checked={selected.includes(t.slug)}
        onCheckedChange={(on) => toggle(t.slug, on)}
      />
      {t.bookCount > 0 && (
        <span aria-hidden className="text-sm tabular-nums text-ink-3">
          {t.bookCount}
        </span>
      )}
    </li>
  );

  if (tags.length === 0 && selected.length === 0) {
    return <p className="text-sm text-ink-3">No shelves to filter by yet.</p>;
  }

  return (
    <div className="flex flex-col">
      <ul className="flex flex-col">
        {top.map(row)}
        {extra.map(row)}
      </ul>
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="more"
            id={listId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1, transition: { duration: dur[3], ease: ease.out } }}
            exit={{ height: 0, opacity: 0, transition: { duration: dur[2], ease: ease.in } }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-2 pt-2">
              <SearchInput
                inputSize="sm"
                aria-label="Find a shelf"
                placeholder="Find a shelf"
                value={needle}
                onChange={(e) => setNeedle(e.target.value)}
                onClear={() => setNeedle("")}
              />
              {rest.length > 0 ? (
                <ul className="flex flex-col">{rest.map(row)}</ul>
              ) : (
                <p className="py-1 text-sm text-ink-3">{query ? `No shelf called “${needle.trim()}”.` : "That is every shelf."}</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {hiddenCount > 0 && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={() => {
            setExpanded((v) => !v);
            setNeedle("");
          }}
          className="mt-2 inline-flex min-h-8 items-center gap-1.5 self-start rounded-sm text-sm font-semibold text-leaf transition-colors duration-(--dur-1) hover:text-leaf-hover pointer-coarse:min-h-11"
        >
          {expanded ? "Show fewer" : `Show all ${tags.length} shelves`}
          <CaretDownIcon aria-hidden className={cn("size-3.5 transition-transform duration-(--dur-2) ease-out", expanded && "rotate-180")} />
        </button>
      )}
    </div>
  );
}

/** The controls shared by the desktop rail and the mobile sheet. */
export function FilterPanel({
  filters,
  tags,
  update,
}: {
  filters: Filters;
  tags: TagInfo[];
  update: (patch: Partial<Filters>) => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <Group title="Shelves">
        <Shelves tags={tags} selected={filters.tags} onChange={(slugs) => update({ tags: slugs })} />
      </Group>
      <Group title="Availability" className="border-t border-line pt-5">
        <RadioGroup
          aria-label="Availability"
          value={filters.available ? "1" : "0"}
          onValueChange={(v) => update({ available: v === "1" })}
          options={[
            { value: "0", label: "Any" },
            { value: "1", label: "On the shelf now" },
          ]}
          className="[&_label]:py-0.5 pointer-coarse:[&_label]:py-2"
        />
      </Group>
      <Group title="Status" className="border-t border-line pt-5">
        <RadioGroup
          aria-label="Status"
          value={filters.status || "all"}
          onValueChange={(v) => update({ status: (v === "all" ? "" : v) as StatusParam })}
          options={STATUS_OPTIONS.map((o) => ({ value: o.value || "all", label: o.label }))}
          className="[&_label]:py-0.5 pointer-coarse:[&_label]:py-2"
        />
      </Group>
      <Group title="Rating" className="border-t border-line pt-5">
        <RadioGroup
          aria-label="Rating"
          value={String(filters.minRating)}
          onValueChange={(v) => update({ minRating: Number(v) })}
          options={RATING_OPTIONS.map((o) => ({ value: String(o.value), label: o.label }))}
          className="[&_label]:py-0.5 pointer-coarse:[&_label]:py-2"
        />
      </Group>
    </div>
  );
}

export default FilterPanel;
