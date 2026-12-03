"use client";
import * as RR from "@radix-ui/react-radio-group";
import { useId } from "react";
import { cn } from "@/source/lib/cn";

export type RadioOption = {
  value: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  disabled?: boolean;
};

export type RadioGroupProps = {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  options: RadioOption[];
  /** Group label (rendered as a legend-like heading). */
  label?: React.ReactNode;
  orientation?: "vertical" | "horizontal";
  /** "plain" radios, or "card" bordered tiles for weighty choices. */
  variant?: "plain" | "card";
  disabled?: boolean;
  name?: string;
  "aria-label"?: string;
  className?: string;
};

/**
 * One-of-many choice. Arrow keys move between options.
 *
 *   <RadioGroup label="Decision" value={d} onValueChange={setD} variant="card"
 *     options={[{ value: "approve", label: "Approve" }, { value: "reject", label: "Reject" }]} />
 */
export function RadioGroup({
  value,
  defaultValue,
  onValueChange,
  options,
  label,
  orientation = "vertical",
  variant = "plain",
  disabled,
  name,
  className,
  ...aria
}: RadioGroupProps) {
  const auto = useId();
  const base = `rg${auto.replace(/:/g, "")}`;
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {label && (
        <p id={`${base}-l`} className="text-sm font-semibold text-ink">
          {label}
        </p>
      )}
      <RR.Root
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        orientation={orientation}
        disabled={disabled}
        name={name}
        aria-labelledby={label ? `${base}-l` : undefined}
        aria-label={aria["aria-label"]}
        className={cn(
          "flex gap-2",
          orientation === "vertical" ? "flex-col" : "flex-row flex-wrap",
          variant === "plain" && orientation === "vertical" && "gap-3",
        )}
      >
        {options.map((o, i) => {
          const id = `${base}-${i}`;
          return (
            <label
              key={o.value}
              htmlFor={id}
              className={cn(
                "group flex items-start gap-3",
                variant === "card" &&
                  "cursor-pointer rounded-control border border-line bg-card px-4 py-3 transition-[border-color,background-color] duration-(--dur-1) ease-out hover:border-line-strong has-[[data-state=checked]]:border-leaf has-[[data-state=checked]]:bg-leaf-soft/50",
                variant === "plain" && "cursor-pointer",
                (o.disabled || disabled) && "cursor-not-allowed opacity-55",
              )}
            >
              <RR.Item
                id={id}
                value={o.value}
                disabled={o.disabled}
                className={cn(
                  "relative mt-[3px] inline-flex size-[18px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-line-strong bg-card",
                  "transition-colors duration-(--dur-1) ease-out data-[state=checked]:border-leaf",
                  "pointer-coarse:after:absolute pointer-coarse:after:-inset-3 pointer-coarse:after:content-['']",
                )}
              >
                <RR.Indicator className="size-2 rounded-full bg-leaf" />
              </RR.Item>
              <span className="min-w-0">
                <span className="block text-body text-ink">{o.label}</span>
                {o.description && (
                  <span className="block text-sm text-ink-3">{o.description}</span>
                )}
              </span>
            </label>
          );
        })}
      </RR.Root>
    </div>
  );
}

export default RadioGroup;
