"use client";
import { CaretDownIcon, CheckIcon } from "@phosphor-icons/react";
import * as RS from "@radix-ui/react-select";
import { useState } from "react";
import { cn } from "@/source/lib/cn";
import { useFieldControl } from "./Field";
import { controlClasses } from "./Input";

export type SelectOption = {
  value: string;
  label: React.ReactNode;
  disabled?: boolean;
};

export type SelectProps = {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  /** "md" 44 px (default), "sm" 36 px. */
  size?: "sm" | "md";
  id?: string;
  name?: string;
  /** Accessible name when not inside a Field. */
  "aria-label"?: string;
  className?: string;
  /** Classes for the popup list. */
  contentClassName?: string;
};

/**
 * Single-choice dropdown (Radix Select). Values are strings.
 *
 *   <Field label="Sort by">
 *     <Select value={sort} onValueChange={setSort} options={[{ value: "createdAt:desc", label: "Newest" }]} />
 *   </Field>
 */
export function Select({
  value,
  defaultValue,
  onValueChange,
  options,
  placeholder = "Choose…",
  disabled,
  invalid,
  size = "md",
  id,
  name,
  className,
  contentClassName,
  ...aria
}: SelectProps) {
  const field = useFieldControl({ id, disabled, invalid });
  // Mirror the uncontrolled value so the trigger label can render on the
  // server: Radix only fills <Value> from the (portalled) item text after mount.
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  const selected = current ? options.find((o) => o.value === current) : undefined;
  return (
    <RS.Root
      value={value}
      defaultValue={defaultValue}
      onValueChange={(v) => {
        setInner(v);
        onValueChange?.(v);
      }}
      disabled={field.disabled}
      name={name}
    >
      <RS.Trigger
        id={field.id}
        aria-label={aria["aria-label"]}
        aria-invalid={field["aria-invalid"]}
        aria-describedby={field["aria-describedby"]}
        className={cn(
          controlClasses,
          "inline-flex items-center justify-between gap-2 text-left",
          size === "sm" ? "h-9 px-3 text-sm" : "h-11 px-3.5",
          "data-[placeholder]:text-ink-3",
          className,
        )}
      >
        <span className="truncate">
          <RS.Value placeholder={placeholder}>{selected?.label}</RS.Value>
        </span>
        <RS.Icon asChild>
          <CaretDownIcon aria-hidden className="size-4 shrink-0 text-ink-3" />
        </RS.Icon>
      </RS.Trigger>
      <RS.Portal>
        <RS.Content
          position="popper"
          sideOffset={6}
          collisionPadding={8}
          className={cn(
            "surface-float z-[70] max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) overflow-hidden rounded-[12px]",
            "origin-(--radix-select-content-transform-origin) animate-pop",
            contentClassName,
          )}
        >
          <RS.Viewport className="p-1.5">
            {options.map((o) => (
              <RS.Item
                key={o.value}
                value={o.value}
                disabled={o.disabled}
                className={cn(
                  "relative flex h-10 cursor-pointer select-none items-center gap-2 rounded-[8px] pl-3 pr-9 text-sm text-ink outline-none",
                  "data-[highlighted]:bg-leaf-soft data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45",
                  "data-[state=checked]:font-semibold",
                )}
              >
                <RS.ItemText>{o.label}</RS.ItemText>
                <RS.ItemIndicator className="absolute right-3 inline-flex text-leaf">
                  <CheckIcon className="size-4" weight="bold" />
                </RS.ItemIndicator>
              </RS.Item>
            ))}
          </RS.Viewport>
        </RS.Content>
      </RS.Portal>
    </RS.Root>
  );
}

export default Select;
