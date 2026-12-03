"use client";
import { forwardRef } from "react";
import { cn } from "@/source/lib/cn";
import { useFieldControl } from "./Field";

/** Shared look for text-like controls (inputs, select triggers, textareas). */
export const controlClasses = cn(
  "w-full min-w-0 rounded-control border border-line bg-card text-body text-ink",
  "placeholder:text-ink-3",
  "transition-[border-color,box-shadow,background-color] duration-(--dur-1) ease-out",
  "hover:border-line-strong",
  "focus-visible:border-leaf focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-leaf/25",
  "aria-invalid:border-stamp aria-invalid:focus-visible:ring-stamp/25",
  "disabled:cursor-not-allowed disabled:bg-paper-sunk disabled:text-ink-3 disabled:hover:border-line",
  // :read-only also matches buttons (Select trigger), so scope it to text controls.
  "[&:is(input,textarea):read-only]:bg-paper-sunk [&:is(input,textarea):read-only]:focus-visible:border-line-strong [&:is(input,textarea):read-only]:focus-visible:ring-0",
);

export type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  /** Icon or text inside the left edge (e.g. a currency sign). */
  leftAdornment?: React.ReactNode;
  /** Element inside the right edge (e.g. a clear button). */
  rightAdornment?: React.ReactNode;
  /** Force the invalid style without a Field. */
  invalid?: boolean;
  /** "md" 44 px (default) or "sm" 36 px for dense toolbars. */
  inputSize?: "sm" | "md";
  /** Classes for the wrapper when adornments are used. */
  wrapperClassName?: string;
};

/**
 * Text input, 44 px. Gets id and aria wiring from a surrounding `Field`.
 *
 *   <Field label="Title"><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    className,
    leftAdornment,
    rightAdornment,
    invalid,
    inputSize = "md",
    wrapperClassName,
    id,
    required,
    disabled,
    ...props
  },
  ref,
) {
  const field = useFieldControl({
    id,
    required,
    disabled,
    invalid,
    "aria-describedby": props["aria-describedby"],
    "aria-invalid": props["aria-invalid"] as boolean | undefined,
  });
  const input = (
    <input
      ref={ref}
      {...props}
      id={field.id}
      required={field.required}
      disabled={field.disabled}
      aria-invalid={field["aria-invalid"]}
      aria-describedby={field["aria-describedby"]}
      className={cn(
        controlClasses,
        inputSize === "sm" ? "h-9 px-3 text-sm" : "h-11 px-3.5",
        leftAdornment ? (inputSize === "sm" ? "pl-9" : "pl-10") : undefined,
        rightAdornment ? (inputSize === "sm" ? "pr-9" : "pr-11") : undefined,
        className,
      )}
    />
  );
  if (!leftAdornment && !rightAdornment) return input;
  return (
    <div className={cn("relative w-full", wrapperClassName)}>
      {leftAdornment && (
        <span
          className={cn(
            "pointer-events-none absolute inset-y-0 left-0 flex items-center justify-center text-ink-3 [&_svg]:size-[18px]",
            inputSize === "sm" ? "w-9" : "w-10",
          )}
        >
          {leftAdornment}
        </span>
      )}
      {input}
      {rightAdornment && (
        <span className="absolute inset-y-0 right-0 flex items-center pr-1.5">
          {rightAdornment}
        </span>
      )}
    </div>
  );
});

export default Input;
