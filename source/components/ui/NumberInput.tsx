"use client";
import { MinusIcon, PlusIcon } from "@phosphor-icons/react";
import { forwardRef, useEffect, useState } from "react";
import { cn } from "@/source/lib/cn";
import { IconButton } from "./IconButton";
import { Input, type InputProps } from "./Input";

export type NumberInputProps = Omit<
  InputProps,
  "type" | "value" | "defaultValue" | "onChange" | "min" | "max" | "step"
> & {
  /** `null` when empty. */
  value: number | null;
  onChange: (value: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Decimal places allowed (0 for whole numbers). Default 0. */
  precision?: number;
  /** Text inside the left edge, e.g. "$". */
  prefix?: string;
  /** Show − and + buttons. Default true. */
  steppers?: boolean;
};

const clamp = (n: number, min?: number, max?: number) =>
  Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n));

/**
 * Numeric field with optional steppers; clamps on blur.
 *
 *   <Field label="Price"><NumberInput prefix="$" precision={2} min={0} value={price} onChange={setPrice} /></Field>
 */
export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(function NumberInput(
  { value, onChange, min, max, step = 1, precision = 0, prefix, steppers = true, disabled, className, ...props },
  ref,
) {
  const [text, setText] = useState(value === null ? "" : String(value));
  useEffect(() => {
    setText((t) => (Number(t) === value && t !== "" ? t : value === null ? "" : String(value)));
  }, [value]);

  const commit = (raw: string) => {
    if (raw.trim() === "") return onChange(null);
    const n = Number(raw);
    if (Number.isNaN(n)) return;
    const fixed = Number(clamp(n, min, max).toFixed(precision));
    setText(String(fixed));
    onChange(fixed);
  };

  const bump = (dir: 1 | -1) => {
    const base = value ?? min ?? 0;
    const next = Number(clamp(base + dir * step, min, max).toFixed(precision));
    setText(String(next));
    onChange(next);
  };

  return (
    <div className={cn("flex w-full items-stretch gap-2", className)}>
      <Input
        ref={ref}
        {...props}
        disabled={disabled}
        type="text"
        inputMode={precision > 0 ? "decimal" : "numeric"}
        value={text}
        onChange={(e) => {
          const t = e.target.value;
          const ok = precision > 0 ? /^-?\d*[.,]?\d*$/ : /^-?\d*$/;
          if (!ok.test(t)) return;
          setText(t.replace(",", "."));
          const n = Number(t.replace(",", "."));
          if (t !== "" && !Number.isNaN(n)) onChange(n);
          if (t === "") onChange(null);
        }}
        onBlur={(e) => {
          commit(text);
          props.onBlur?.(e);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp") {
            e.preventDefault();
            bump(1);
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            bump(-1);
          }
          props.onKeyDown?.(e);
        }}
        leftAdornment={prefix ? <span className="text-body text-ink-3">{prefix}</span> : undefined}
        className="tabular-nums"
      />
      {steppers && (
        <div className="flex shrink-0 gap-1">
          <IconButton
            variant="secondary"
            size="md"
            className="h-11 w-11"
            label="Decrease"
            icon={<MinusIcon />}
            onClick={() => bump(-1)}
            disabled={disabled || (min !== undefined && (value ?? min) <= min)}
            tooltip={false}
          />
          <IconButton
            variant="secondary"
            size="md"
            className="h-11 w-11"
            label="Increase"
            icon={<PlusIcon />}
            onClick={() => bump(1)}
            disabled={disabled || (max !== undefined && (value ?? 0) >= max)}
            tooltip={false}
          />
        </div>
      )}
    </div>
  );
});

export default NumberInput;
