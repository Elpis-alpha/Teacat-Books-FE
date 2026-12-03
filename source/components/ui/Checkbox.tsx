"use client";
import { CheckIcon, MinusIcon } from "@phosphor-icons/react";
import * as RC from "@radix-ui/react-checkbox";
import { useId } from "react";
import { cn } from "@/source/lib/cn";

export type CheckboxProps = {
  checked?: boolean | "indeterminate";
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Visible label. Omit only if you pass `aria-label`. */
  label?: React.ReactNode;
  /** Secondary line under the label. */
  description?: React.ReactNode;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  id?: string;
  "aria-label"?: string;
  className?: string;
};

/**
 * Checkbox with a clickable label.
 *
 *   <Checkbox label="Keep my borrowing history private" checked={priv} onCheckedChange={setPriv} />
 */
export function Checkbox({
  checked,
  defaultChecked,
  onCheckedChange,
  label,
  description,
  disabled,
  required,
  name,
  id: idProp,
  className,
  ...aria
}: CheckboxProps) {
  const auto = useId();
  const id = idProp ?? `cb${auto.replace(/:/g, "")}`;
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <RC.Root
        id={id}
        checked={checked}
        defaultChecked={defaultChecked}
        onCheckedChange={(v) => onCheckedChange?.(v === true)}
        disabled={disabled}
        required={required}
        name={name}
        aria-label={aria["aria-label"]}
        aria-describedby={description ? `${id}-d` : undefined}
        className={cn(
          "peer relative mt-[3px] inline-flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border-[1.5px] border-line-strong bg-card text-on-leaf",
          "transition-[background-color,border-color] duration-(--dur-1) ease-out",
          "hover:not-disabled:border-leaf data-[state=checked]:border-leaf data-[state=checked]:bg-leaf",
          "data-[state=indeterminate]:border-leaf data-[state=indeterminate]:bg-leaf",
          "disabled:cursor-not-allowed disabled:opacity-55",
          "pointer-coarse:after:absolute pointer-coarse:after:-inset-3 pointer-coarse:after:content-['']",
        )}
      >
        <RC.Indicator>
          {checked === "indeterminate" ? (
            <MinusIcon weight="bold" className="size-3" />
          ) : (
            <CheckIcon weight="bold" className="size-3" />
          )}
        </RC.Indicator>
      </RC.Root>
      {(label || description) && (
        <div className="min-w-0">
          {label && (
            <label
              htmlFor={id}
              className={cn("text-body text-ink", disabled ? "opacity-55" : "cursor-pointer")}
            >
              {label}
            </label>
          )}
          {/* The description often explains why the box is disabled, so it stays at full contrast. */}
          {description && (
            <p id={`${id}-d`} className="text-sm text-ink-3">
              {description}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default Checkbox;
