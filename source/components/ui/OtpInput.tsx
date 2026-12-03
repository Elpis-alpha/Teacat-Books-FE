"use client";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/source/lib/cn";
import { useFieldControl } from "./Field";

export type OtpInputProps = {
  value: string;
  onChange: (value: string) => void;
  /** Called once all boxes are filled. */
  onComplete?: (value: string) => void;
  length?: number;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
  id?: string;
  /** Accessible name when not inside a Field. */
  "aria-label"?: string;
  className?: string;
};

/**
 * Six boxes for a sign-in or reset code, driven by ONE real input laid over
 * them, so fast typing, paste, autofill (`one-time-code`), Backspace and mobile
 * keyboards all behave like a normal text field. Focus returns to the input
 * when it is re-enabled (e.g. after a failed attempt).
 *
 *   <Field label="Sign-in code" hint="We sent it to ada@example.com">
 *     <OtpInput value={code} onChange={setCode} onComplete={submit} autoFocus />
 *   </Field>
 */
export function OtpInput({
  value,
  onChange,
  onComplete,
  length = 6,
  disabled,
  invalid,
  autoFocus,
  id,
  className,
  ...aria
}: OtpInputProps) {
  const field = useFieldControl({ id, disabled, invalid });
  const ref = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const wasDisabled = useRef(false);
  useEffect(() => {
    if (wasDisabled.current && !disabled) ref.current?.focus();
    wasDisabled.current = !!disabled;
  }, [disabled]);
  const active = Math.min(value.length, length - 1);
  const isInvalid = !!field["aria-invalid"];
  const isDisabled = !!field.disabled;

  return (
    <div className={cn("relative w-fit", className)}>
      <div aria-hidden className="flex gap-2 sm:gap-2.5">
        {Array.from({ length }, (_, i) => {
          const isActive = focused && i === active && !isDisabled;
          return (
            <div
              key={i}
              className={cn(
                "flex h-13 w-11 items-center justify-center rounded-control border border-line bg-card font-sans text-h3 tabular-nums text-ink sm:h-14 sm:w-12",
                "transition-[border-color,box-shadow] duration-(--dur-1) ease-out",
                value[i] && "border-line-strong",
                isActive && "border-leaf ring-3 ring-leaf/25",
                isInvalid && "border-stamp",
                isDisabled && "bg-paper-sunk text-ink-3",
              )}
            >
              {value[i] ?? ""}
              {isActive && !value[i] && <span className="h-6 w-px animate-pulse bg-leaf motion-reduce:animate-none" />}
            </div>
          );
        })}
      </div>
      <input
        ref={ref}
        id={field.id}
        aria-label={aria["aria-label"]}
        aria-describedby={field["aria-describedby"]}
        aria-invalid={field["aria-invalid"]}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d*"
        autoFocus={autoFocus}
        disabled={isDisabled}
        value={value}
        onFocus={() => {
          setFocused(true);
          const el = ref.current;
          if (el) requestAnimationFrame(() => el.setSelectionRange(el.value.length, el.value.length));
        }}
        onBlur={() => setFocused(false)}
        // No maxLength: a pasted "123 456" must be cleaned before it is cut.
        onChange={(e) => {
          const clean = e.target.value.replace(/\D/g, "").slice(0, length);
          onChange(clean);
          if (clean.length === length) onComplete?.(clean);
        }}
        className="absolute inset-0 size-full cursor-text bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent disabled:cursor-not-allowed"
      />
    </div>
  );
}

export default OtpInput;
