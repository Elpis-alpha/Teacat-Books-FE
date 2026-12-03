"use client";
import { useEffect, useRef, useState } from "react";
import { useFieldControl } from "@/source/components/ui";
import { cn } from "@/source/lib/cn";

type Props = {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  length?: number;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
  id?: string;
};

/**
 * Six boxes driven by ONE real input laid over them, so typing, paste,
 * autofill (`one-time-code`), Backspace and mobile keyboards all behave.
 */
export function CodeInput({ value, onChange, onComplete, length = 6, disabled, invalid, autoFocus, id }: Props) {
  const field = useFieldControl({ id, disabled, invalid });
  const ref = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const wasDisabled = useRef(false);
  // Give focus back after a failed attempt re-enables the input.
  useEffect(() => {
    if (wasDisabled.current && !disabled) ref.current?.focus();
    wasDisabled.current = !!disabled;
  }, [disabled]);
  const active = Math.min(value.length, length - 1);

  return (
    <div className="relative w-fit">
      <div aria-hidden className="flex gap-2 sm:gap-2.5">
        {Array.from({ length }, (_, i) => {
          const isActive = focused && i === active && !disabled;
          return (
            <div
              key={i}
              className={cn(
                "flex h-13 w-11 items-center justify-center rounded-control border border-line bg-card font-sans text-h3 tabular-nums text-ink sm:h-14 sm:w-12",
                "transition-[border-color,box-shadow] duration-(--dur-1) ease-out",
                value[i] && "border-line-strong",
                isActive && "border-leaf ring-3 ring-leaf/25",
                invalid && "border-stamp",
                disabled && "bg-paper-sunk text-ink-3",
              )}
            >
              {value[i] ?? ""}
              {isActive && !value[i] && <span className="h-6 w-px animate-pulse bg-leaf" />}
            </div>
          );
        })}
      </div>
      <input
        ref={ref}
        id={field.id}
        aria-describedby={field["aria-describedby"]}
        aria-invalid={field["aria-invalid"]}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d*"
        maxLength={length}
        autoFocus={autoFocus}
        disabled={field.disabled}
        value={value}
        onFocus={() => {
          setFocused(true);
          const el = ref.current;
          if (el) requestAnimationFrame(() => el.setSelectionRange(el.value.length, el.value.length));
        }}
        onBlur={() => setFocused(false)}
        onChange={(e) => {
          const clean = e.target.value.replace(/\D/g, "").slice(0, length);
          onChange(clean);
          if (clean.length === length) onComplete?.(clean);
        }}
        className="absolute inset-0 size-full cursor-text bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
      />
    </div>
  );
}

export default CodeInput;
