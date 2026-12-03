"use client";
import { PlusIcon, XIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import { controlClasses, useFieldControl } from "@/source/components/ui";
import { useDebouncedValue } from "@/source/lib/hooks";
import { cn } from "@/source/lib/cn";
import { pop, spring } from "@/source/lib/motion";

export type TagValue = { title: string; slug?: string };

export const MAX_TAGS = 10;
const MAX_TAG_LENGTH = 40;

type Suggestion = { title: string; slug: string };

export type TagInputProps = {
  value: TagValue[];
  onChange: (tags: TagValue[]) => void;
  max?: number;
  disabled?: boolean;
  /** Authors and admins may create new tags; the server derives the slug. */
  placeholder?: string;
  id?: string;
};

const keyOf = (t: TagValue) => t.title.trim().toLowerCase();

/**
 * Tag combobox: type to search existing shelves (`tag.search`), Enter to pick
 * the highlighted one or add what you typed as a new tag. Chips show the
 * choice; backspace on an empty box removes the last chip.
 */
export function TagInput({ value, onChange, max = MAX_TAGS, disabled, placeholder = "Add a shelf", id }: TagInputProps) {
  const field = useFieldControl({ id, disabled });
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<Suggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [active, setActive] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const query = useDebouncedValue(text.trim(), 220);
  const full = value.length >= max;

  useEffect(() => {
    if (!query) {
      setResults([]);
      setSearching(false);
      return;
    }
    let alive = true;
    setSearching(true);
    getApiJson<{ tags: Suggestion[] }>(routes.tag.search(query)).then((res) => {
      if (!alive) return;
      setSearching(false);
      setResults(Array.isArray(res.tags) ? res.tags.slice(0, 8) : []);
      setActive(0);
    });
    return () => {
      alive = false;
    };
  }, [query]);

  const taken = new Set(value.map(keyOf));
  const options: (Suggestion & { isNew?: boolean })[] = results.filter((r) => !taken.has(keyOf(r)));
  const typed = text.trim();
  const canCreate = typed.length > 0 && !taken.has(typed.toLowerCase()) && !results.some((r) => keyOf(r) === typed.toLowerCase());
  if (canCreate) options.push({ title: typed, slug: "", isNew: true });

  const add = (t: TagValue) => {
    const title = t.title.trim();
    if (!title) return;
    if (title.length > MAX_TAG_LENGTH) return setNote(`Shelf names can be up to ${MAX_TAG_LENGTH} characters.`);
    if (taken.has(title.toLowerCase())) return setNote(`"${title}" is already on this book.`);
    if (full) return setNote(`A book can sit on up to ${max} shelves.`);
    setNote(null);
    onChange([...value, { title, slug: t.slug || undefined }]);
    setText("");
    setResults([]);
    setActive(0);
  };

  const remove = (t: TagValue) => {
    setNote(null);
    onChange(value.filter((x) => keyOf(x) !== keyOf(t)));
  };

  return (
    <div className="flex flex-col gap-2">
      <div
        className={cn(
          controlClasses,
          "flex min-h-11 flex-wrap items-center gap-1.5 px-2 py-1.5",
          "focus-within:border-leaf focus-within:ring-3 focus-within:ring-leaf/25",
          disabled && "cursor-not-allowed bg-paper-sunk opacity-60",
        )}
        onClick={() => inputRef.current?.focus()}
      >
        <AnimatePresence initial={false}>
          {value.map((t) => (
            <motion.span
              key={keyOf(t)}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={spring.snappy}
              className="inline-flex h-7 items-center gap-1 rounded-full border border-line-strong bg-leaf-soft/60 pl-3 pr-1 text-sm text-ink"
            >
              {t.title}
              <button
                type="button"
                disabled={disabled}
                aria-label={`Remove ${t.title}`}
                onClick={(e) => {
                  e.stopPropagation();
                  remove(t);
                }}
                className="inline-flex size-5 items-center justify-center rounded-full text-ink-3 transition-colors duration-(--dur-1) hover:bg-ink/10 hover:text-ink"
              >
                <XIcon aria-hidden className="size-3" weight="bold" />
              </button>
            </motion.span>
          ))}
        </AnimatePresence>
        <input
          ref={inputRef}
          id={field.id}
          role="combobox"
          aria-expanded={open && options.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && options[active] ? `${listId}-${active}` : undefined}
          aria-describedby={field["aria-describedby"]}
          disabled={disabled || full}
          value={text}
          maxLength={MAX_TAG_LENGTH + 10}
          placeholder={full ? `Maximum of ${max} reached` : value.length === 0 ? placeholder : "Add another"}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
            setNote(null);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setActive((a) => Math.min(a + 1, Math.max(options.length - 1, 0)));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              if (!typed) return;
              const pick = open ? options[active] : undefined;
              add(pick ?? { title: typed });
            } else if (e.key === ",") {
              e.preventDefault();
              add({ title: typed });
            } else if (e.key === "Escape") {
              setOpen(false);
            } else if (e.key === "Backspace" && !text && value.length > 0) {
              remove(value[value.length - 1]);
            }
          }}
          className="h-8 min-w-32 flex-1 bg-transparent px-1.5 text-body text-ink outline-none placeholder:text-ink-3 disabled:cursor-not-allowed"
        />
        <div className="relative">
          <AnimatePresence>
            {open && typed && (
              <motion.ul
                {...pop}
                id={listId}
                role="listbox"
                aria-label="Matching shelves"
                onMouseDown={(e) => e.preventDefault()}
                className="surface-float absolute left-0 top-[calc(100%+14px)] z-30 w-64 origin-top-left overflow-hidden rounded-control p-1.5"
              >
                {options.map((o, i) => (
                  <li
                    key={o.isNew ? "new" : o.slug}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={i === active}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => add(o)}
                    className={cn(
                      "flex cursor-pointer items-center gap-2 rounded-[8px] px-3 py-2 text-sm text-ink",
                      i === active && "bg-leaf-soft",
                    )}
                  >
                    {o.isNew ? (
                      <>
                        <PlusIcon aria-hidden className="size-4 text-leaf" />
                        <span className="truncate">Add new shelf “{o.title}”</span>
                      </>
                    ) : (
                      o.title
                    )}
                  </li>
                ))}
                {searching && options.length === 0 && <li className="px-3 py-2 text-sm text-ink-3">Searching…</li>}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
      </div>
      <p className={cn("text-xs", note ? "text-stamp" : "text-ink-3")} role={note ? "alert" : undefined}>
        {note ?? `${value.length} of ${max} shelves. Press Enter to add.`}
      </p>
    </div>
  );
}

export default TagInput;
