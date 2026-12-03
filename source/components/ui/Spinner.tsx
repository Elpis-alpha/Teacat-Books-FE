import { cn } from "@/source/lib/cn";

export type SpinnerProps = {
  /** Diameter in px. Default 16. */
  size?: number;
  className?: string;
  /** Accessible label. Omit when the surrounding text already says what is happening. */
  label?: string;
};

/** 1.5 px ring in `currentColor`. Prefer a skeleton wherever content has a shape. */
export function Spinner({ size = 16, className, label }: SpinnerProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      role={label ? "status" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("shrink-0 animate-spin", className)}
    >
      <circle cx="8" cy="8" r="6.75" stroke="currentColor" strokeOpacity=".22" strokeWidth="1.5" />
      <path
        d="M14.75 8A6.75 6.75 0 0 0 8 1.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default Spinner;
