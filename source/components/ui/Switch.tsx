"use client";
import * as RSw from "@radix-ui/react-switch";
import { useId } from "react";
import { cn } from "@/source/lib/cn";
import { Spinner } from "./Spinner";

export type SwitchProps = {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  label?: React.ReactNode;
  description?: React.ReactNode;
  disabled?: boolean;
  /** Shows a spinner in the thumb while saving. */
  loading?: boolean;
  /** Put the label before the switch (settings rows). Default false. */
  labelFirst?: boolean;
  id?: string;
  name?: string;
  "aria-label"?: string;
  className?: string;
};

/**
 * On/off setting that applies immediately.
 *
 *   <Switch labelFirst label="Featured" checked={featured} onCheckedChange={toggle} loading={saving} />
 */
export function Switch({
  checked,
  defaultChecked,
  onCheckedChange,
  label,
  description,
  disabled,
  loading,
  labelFirst = false,
  id: idProp,
  name,
  className,
  ...aria
}: SwitchProps) {
  const auto = useId();
  const id = idProp ?? `sw${auto.replace(/:/g, "")}`;
  const control = (
    <RSw.Root
      id={id}
      name={name}
      checked={checked}
      defaultChecked={defaultChecked}
      onCheckedChange={onCheckedChange}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      aria-label={aria["aria-label"]}
      aria-describedby={description ? `${id}-d` : undefined}
      className={cn(
        "group relative inline-flex h-6 w-10 shrink-0 items-center rounded-full border border-transparent bg-line-strong p-[3px]",
        "transition-colors duration-(--dur-1) ease-out data-[state=checked]:bg-leaf",
        "disabled:cursor-not-allowed disabled:opacity-55",
        "pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5 pointer-coarse:after:content-['']",
      )}
    >
      <RSw.Thumb
        className={cn(
          "flex size-[18px] items-center justify-center rounded-full bg-raised text-leaf shadow-rest",
          "transition-transform duration-(--dur-2) ease-out data-[state=checked]:translate-x-4",
        )}
      >
        {loading && <Spinner size={11} />}
      </RSw.Thumb>
    </RSw.Root>
  );
  if (!label && !description) return control;
  return (
    <div
      className={cn(
        "flex items-start gap-3",
        labelFirst && "flex-row-reverse justify-between",
        className,
      )}
    >
      <div className="pt-[1px]">{control}</div>
      <div className="min-w-0">
        {label && (
          <label htmlFor={id} className="cursor-pointer text-body text-ink">
            {label}
          </label>
        )}
        {description && (
          <p id={`${id}-d`} className="text-sm text-ink-3">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

export default Switch;
