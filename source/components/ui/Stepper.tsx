"use client";
import { MinusIcon, PlusIcon } from "@phosphor-icons/react";
import { cn } from "@/source/lib/cn";
import { IconButton } from "./IconButton";

export type StepperProps = {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  /** Accessible name, e.g. "Font size". */
  label: string;
  /** How the value is shown, e.g. `(v) => `${v}px``. */
  format?: (value: number) => React.ReactNode;
  /** Icons for decrease / increase (default − / +). */
  decreaseIcon?: React.ReactNode;
  increaseIcon?: React.ReactNode;
  disabled?: boolean;
  className?: string;
};

/**
 * − value + control for discrete settings (reader font size, margins).
 *
 *   <Stepper label="Font size" min={14} max={28} value={size} onChange={setSize} format={(v) => `${v}px`} />
 */
export function Stepper({
  value,
  onChange,
  min,
  max,
  step = 1,
  label,
  format = (v) => v,
  decreaseIcon = <MinusIcon />,
  increaseIcon = <PlusIcon />,
  disabled,
  className,
}: StepperProps) {
  const round = (n: number) => Number(n.toFixed(4));
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "inline-flex h-11 w-fit items-center gap-1 rounded-control border border-line bg-card p-1",
        disabled && "opacity-55",
        className,
      )}
    >
      <IconButton
        size="sm"
        label={`Decrease ${label.toLowerCase()}`}
        icon={decreaseIcon}
        disabled={disabled || value <= min}
        onClick={() => onChange(round(Math.max(min, value - step)))}
        tooltip={false}
      />
      <output
        aria-live="polite"
        className="min-w-14 text-center text-sm font-semibold tabular-nums text-ink"
      >
        {format(value)}
      </output>
      <IconButton
        size="sm"
        label={`Increase ${label.toLowerCase()}`}
        icon={increaseIcon}
        disabled={disabled || value >= max}
        onClick={() => onChange(round(Math.min(max, value + step)))}
        tooltip={false}
      />
    </div>
  );
}

export default Stepper;
