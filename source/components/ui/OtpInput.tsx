"use client";
import { useRef } from "react";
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
 * Six boxes for a sign-in or reset code. Paste fills all boxes, typing
 * advances, Backspace goes back, arrows move.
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
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const chars = Array.from({ length }, (_, i) => value[i] ?? "");

  const set = (next: string) => {
    const clean = next.replace(/\D/g, "").slice(0, length);
    onChange(clean);
    if (clean.length === length) onComplete?.(clean);
  };

  const focus = (i: number) => {
    const el = refs.current[Math.max(0, Math.min(length - 1, i))];
    el?.focus();
    el?.select();
  };

  return (
    <div
      role="group"
      aria-label={aria["aria-label"]}
      aria-describedby={field["aria-describedby"]}
      className={cn("flex gap-2 sm:gap-2.5", className)}
    >
      {chars.map((c, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          id={i === 0 ? field.id : undefined}
          aria-label={i === 0 ? undefined : `Digit ${i + 1} of ${length}`}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          pattern="\d*"
          maxLength={length}
          autoFocus={autoFocus && i === 0}
          disabled={field.disabled}
          aria-invalid={field["aria-invalid"]}
          value={c}
          onFocus={(e) => {
            // Boxes fill left to right: jump to the first empty one.
            if (i > value.length) focus(value.length);
            else e.target.select();
          }}
          onChange={(e) => {
            const typed = e.target.value.replace(/\D/g, "");
            if (!typed) return;
            if (typed.length > 1) {
              // Paste or autofill into one box.
              set(value.slice(0, i) + typed);
              focus(i + typed.length);
              return;
            }
            const arr = chars.slice();
            arr[i] = typed;
            set(arr.join("").slice(0, length));
            if (i < length - 1) focus(i + 1);
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace") {
              e.preventDefault();
              if (chars[i]) {
                onChange(value.slice(0, i) + value.slice(i + 1));
              } else if (i > 0) {
                onChange(value.slice(0, i - 1) + value.slice(i));
                focus(i - 1);
              }
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              focus(i - 1);
            } else if (e.key === "ArrowRight") {
              e.preventDefault();
              focus(i + 1);
            }
          }}
          onPaste={(e) => {
            e.preventDefault();
            const text = e.clipboardData.getData("text").replace(/\D/g, "");
            if (!text) return;
            set(text);
            focus(Math.min(text.length, length - 1));
          }}
          className={cn(
            "h-13 w-11 min-w-0 rounded-control border border-line bg-card text-center font-sans text-h3 tabular-nums text-ink sm:h-14 sm:w-12",
            "transition-[border-color,box-shadow] duration-(--dur-1) ease-out",
            "hover:border-line-strong focus-visible:border-leaf focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-leaf/25",
            "aria-invalid:border-stamp disabled:cursor-not-allowed disabled:bg-paper-sunk disabled:text-ink-3",
            c && "border-line-strong",
          )}
        />
      ))}
    </div>
  );
}

export default OtpInput;
