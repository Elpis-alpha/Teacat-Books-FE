"use client";
import { WarningCircleIcon } from "@phosphor-icons/react";
import { createContext, useContext, useId } from "react";
import { cn } from "@/source/lib/cn";

type FieldContextValue = {
  id: string;
  describedBy: string | undefined;
  invalid: boolean;
  required: boolean;
  disabled: boolean;
};

const FieldContext = createContext<FieldContextValue | null>(null);

/** Inputs read their id / aria wiring from the surrounding `Field`. */
export function useFieldControl(props: {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  required?: boolean;
  disabled?: boolean;
  invalid?: boolean;
}) {
  const ctx = useContext(FieldContext);
  const invalid =
    props.invalid ??
    (props["aria-invalid"] === true || props["aria-invalid"] === "true" || !!ctx?.invalid);
  return {
    id: props.id ?? ctx?.id,
    "aria-describedby":
      [ctx?.describedBy, props["aria-describedby"]].filter(Boolean).join(" ") || undefined,
    "aria-invalid": invalid || undefined,
    required: props.required ?? ctx?.required,
    disabled: props.disabled ?? ctx?.disabled,
    invalid,
  };
}

export type FieldProps = {
  label: React.ReactNode;
  /** Helper text under the control. */
  hint?: React.ReactNode;
  /** Error message; marks the control invalid and replaces the hint. */
  error?: React.ReactNode;
  required?: boolean;
  /** Shows "Optional" beside the label. */
  optional?: boolean;
  disabled?: boolean;
  /** Visually hide the label (it stays for screen readers). */
  hideLabel?: boolean;
  /** Something on the right of the label row, e.g. a "Forgot password?" link. */
  labelAction?: React.ReactNode;
  /** Character counter, e.g. `{ value: bio.length, max: 500 }`. */
  count?: { value: number; max: number };
  /** Control id. Generated when omitted. */
  id?: string;
  className?: string;
  children: React.ReactNode;
};

/**
 * Label + control + hint/error, wired with aria-describedby and aria-invalid.
 *
 *   <Field label="Email" error={errors.email}>
 *     <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
 *   </Field>
 */
export function Field({
  label,
  hint,
  error,
  required = false,
  optional = false,
  disabled = false,
  hideLabel = false,
  labelAction,
  count,
  id: idProp,
  className,
  children,
}: FieldProps) {
  const auto = useId();
  const id = idProp ?? `f${auto.replace(/:/g, "")}`;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const countId = count ? `${id}-count` : undefined;
  const over = count ? count.value > count.max : false;

  return (
    <FieldContext.Provider
      value={{
        id,
        describedBy: [errorId, hintId, countId].filter(Boolean).join(" ") || undefined,
        invalid: !!error || over,
        required,
        disabled,
      }}
    >
      <div className={cn("flex min-w-0 flex-col gap-1.5", disabled && "opacity-70", className)}>
        <div className={cn("flex items-baseline justify-between gap-3", hideLabel && "sr-only")}>
          <label htmlFor={id} className="text-sm font-semibold text-ink">
            {label}
            {optional && <span className="ml-1.5 font-normal text-ink-3">Optional</span>}
          </label>
          {labelAction && <div className="text-sm">{labelAction}</div>}
        </div>
        {children}
        {(error || hint || count) && (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {error ? (
                <p id={errorId} className="flex items-start gap-1.5 text-sm text-stamp">
                  <WarningCircleIcon aria-hidden className="mt-[2px] size-4 shrink-0" weight="fill" />
                  <span>{error}</span>
                </p>
              ) : hint ? (
                <p id={hintId} className="text-sm text-ink-3">
                  {hint}
                </p>
              ) : null}
            </div>
            {count && (
              <p
                id={countId}
                className={cn(
                  "shrink-0 text-xs tabular-nums",
                  over ? "text-stamp" : "text-ink-3",
                )}
              >
                {count.value} / {count.max}
              </p>
            )}
          </div>
        )}
      </div>
    </FieldContext.Provider>
  );
}

export default Field;
