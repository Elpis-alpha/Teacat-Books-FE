"use client";
import { motion } from "motion/react";
import { useId, useRef } from "react";
import { cn } from "@/source/lib/cn";
import { spring } from "@/source/lib/motion";

export type SegmentOption<V extends string> = {
  value: V;
  label: React.ReactNode;
  /** Optional leading icon. */
  icon?: React.ReactNode;
  disabled?: boolean;
};

export type SegmentedControlProps<V extends string> = {
  value: V;
  onValueChange: (value: V) => void;
  options: SegmentOption<V>[];
  /** Accessible name for the group. */
  "aria-label": string;
  size?: "sm" | "md";
  /** Stretch segments to fill the width. */
  block?: boolean;
  className?: string;
};

/**
 * 2–3 way view switch with a sliding pill (radiogroup semantics, arrow keys).
 *
 *   <SegmentedControl aria-label="View" value={view} onValueChange={setView}
 *     options={[{ value: "grid", label: "Covers" }, { value: "list", label: "List" }]} />
 */
export function SegmentedControl<V extends string>({
  value,
  onValueChange,
  options,
  size = "md",
  block = false,
  className,
  ...aria
}: SegmentedControlProps<V>) {
  const layoutId = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const enabled = options.filter((o) => !o.disabled);

  const move = (dir: 1 | -1) => {
    const idx = enabled.findIndex((o) => o.value === value);
    const next = enabled[(idx + dir + enabled.length) % enabled.length];
    if (!next) return;
    onValueChange(next.value);
    refs.current[options.indexOf(next)]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={aria["aria-label"]}
      className={cn(
        "inline-flex rounded-control border border-line bg-paper-sunk p-[3px]",
        block ? "flex w-full" : "w-fit",
        className,
      )}
    >
      {options.map((o, i) => {
        const selected = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            disabled={o.disabled}
            onClick={() => onValueChange(o.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowDown") {
                e.preventDefault();
                move(1);
              } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
                e.preventDefault();
                move(-1);
              }
            }}
            className={cn(
              "relative inline-flex items-center justify-center gap-1.5 rounded-[7px] font-semibold",
              "transition-colors duration-(--dur-1) ease-out disabled:cursor-not-allowed disabled:opacity-45",
              "[&_svg]:size-4",
              size === "sm" ? "h-7 px-2.5 text-xs" : "h-[34px] px-3.5 text-sm pointer-coarse:h-[38px]",
              block && "flex-1",
              selected ? "text-ink" : "text-ink-3 hover:not-disabled:text-ink",
            )}
          >
            {selected && (
              <motion.span
                layoutId={layoutId}
                transition={spring.snappy}
                className="absolute inset-0 rounded-[7px] bg-raised shadow-rest dark:bg-card dark:outline dark:outline-line"
              />
            )}
            <span className="relative inline-flex items-center gap-1.5">
              {o.icon}
              {o.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default SegmentedControl;
