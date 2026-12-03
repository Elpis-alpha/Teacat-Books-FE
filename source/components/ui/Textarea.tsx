"use client";
import { forwardRef } from "react";
import { cn } from "@/source/lib/cn";
import { useFieldControl } from "./Field";
import { controlClasses } from "./Input";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  invalid?: boolean;
  /** Grow with the content (CSS field-sizing where supported). Default true. */
  autoGrow?: boolean;
  /** Use the reading face (Literata) for long prose such as reviews. */
  prose?: boolean;
};

/**
 * Multi-line text. Pair with `Field count={{ value, max }}` for a counter.
 *
 *   <Field label="Your review" count={{ value: text.length, max: 2000 }}>
 *     <Textarea prose rows={5} value={text} onChange={(e) => setText(e.target.value)} />
 *   </Field>
 */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, invalid, autoGrow = true, prose = false, id, required, disabled, rows = 4, ...props },
  ref,
) {
  const field = useFieldControl({
    id,
    required,
    disabled,
    invalid,
    "aria-describedby": props["aria-describedby"],
  });
  return (
    <textarea
      ref={ref}
      rows={rows}
      {...props}
      id={field.id}
      required={field.required}
      disabled={field.disabled}
      aria-invalid={field["aria-invalid"]}
      aria-describedby={field["aria-describedby"]}
      className={cn(
        controlClasses,
        "min-h-24 resize-y px-3.5 py-2.5",
        autoGrow && "[field-sizing:content] max-h-[60vh]",
        prose && "font-reading text-read",
        className,
      )}
    />
  );
});

export default Textarea;
