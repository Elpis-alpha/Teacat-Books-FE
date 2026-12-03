"use client";
import * as RSl from "@radix-ui/react-slider";
import { cn } from "@/source/lib/cn";

export type SliderProps = {
  value: number;
  onValueChange: (value: number) => void;
  /** Fires once when the user lets go (for saving). */
  onValueCommit?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  /** Accessible name. */
  "aria-label": string;
  /** Text for screen readers, e.g. `(v) => `${v} px``. */
  getValueText?: (value: number) => string;
  className?: string;
};

/**
 * Single-thumb slider (reader settings).
 *
 *   <Slider aria-label="Line height" min={1.2} max={2.2} step={0.1} value={lh} onValueChange={setLh} />
 */
export function Slider({
  value,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  disabled,
  getValueText,
  className,
  ...aria
}: SliderProps) {
  return (
    <RSl.Root
      value={[value]}
      onValueChange={(v) => onValueChange(v[0])}
      onValueCommit={(v) => onValueCommit?.(v[0])}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      className={cn(
        "relative flex h-6 w-full touch-none select-none items-center data-[disabled]:opacity-45",
        className,
      )}
    >
      <RSl.Track className="relative h-1 grow overflow-hidden rounded-full bg-line">
        <RSl.Range className="absolute h-full rounded-full bg-leaf" />
      </RSl.Track>
      <RSl.Thumb
        aria-label={aria["aria-label"]}
        aria-valuetext={getValueText?.(value)}
        className={cn(
          "block size-5 rounded-full border-2 border-leaf bg-raised shadow-rest",
          "transition-transform duration-(--dur-1) ease-out hover:scale-110 active:scale-95",
          "pointer-coarse:size-6",
        )}
      />
    </RSl.Root>
  );
}

export default Slider;
