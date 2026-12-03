"use client";
import { StarIcon } from "@phosphor-icons/react";
import { useId, useState } from "react";
import { cn } from "@/source/lib/cn";

export type RatingProps = {
  /** 0–5, halves are drawn. */
  value: number;
  /** Number of ratings; shown as "(128)". */
  count?: number;
  /** Show the numeric value "4.6". Default true when `count` is given. */
  showValue?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const px = { sm: 14, md: 16, lg: 20 } as const;

/**
 * Read-only stars in `tea` with half-star support.
 *
 *   <Rating value={book.averageRating} count={book.numberOfReviews} />
 */
export function Rating({ value, count, showValue, size = "md", className }: RatingProps) {
  const v = Math.max(0, Math.min(5, Number(value) || 0));
  const rounded = Math.round(v * 2) / 2;
  const s = px[size];
  const label =
    count === 0
      ? "No ratings yet"
      : `Rated ${v.toFixed(1)} out of 5${typeof count === "number" ? ` from ${count} ${count === 1 ? "rating" : "ratings"}` : ""}`;
  const withValue = showValue ?? typeof count === "number";

  return (
    <span role="img" aria-label={label} className={cn("inline-flex items-center gap-1.5", className)}>
      <span className="inline-flex" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => {
          const fill = Math.max(0, Math.min(1, rounded - i));
          return (
            <span key={i} className="relative inline-block" style={{ width: s, height: s }}>
              <StarIcon weight="fill" className="absolute inset-0 text-line-strong/70" style={{ width: s, height: s }} />
              {fill > 0 && (
                <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                  <StarIcon weight="fill" className="text-tea" style={{ width: s, height: s }} />
                </span>
              )}
            </span>
          );
        })}
      </span>
      {withValue && count !== 0 && (
        <span aria-hidden className={cn("font-semibold tabular-nums text-ink", size === "sm" ? "text-xs" : "text-sm")}>
          {v.toFixed(1)}
        </span>
      )}
      {typeof count === "number" && (
        <span aria-hidden className={cn("tabular-nums text-ink-3", size === "sm" ? "text-xs" : "text-sm")}>
          {count === 0 ? "No ratings yet" : `(${count})`}
        </span>
      )}
    </span>
  );
}

const words = ["", "Did not like it", "It was all right", "Liked it", "Really liked it", "Loved it"];

export type RatingInputProps = {
  value: number;
  onChange: (value: number) => void;
  /** Group label. Default "Your rating". */
  label?: string;
  disabled?: boolean;
  /** Show the word for the chosen value. Default true. */
  showWord?: boolean;
  className?: string;
};

/**
 * Star picker: a radio group (arrow keys, number keys 1–5).
 *
 *   <RatingInput value={stars} onChange={setStars} />
 */
export function RatingInput({ value, onChange, label = "Your rating", disabled, showWord = true, className }: RatingInputProps) {
  const [hover, setHover] = useState(0);
  const name = useId();
  const shown = hover || value;
  return (
    <fieldset className={cn("flex flex-col gap-2", className)} disabled={disabled}>
      <legend className="mb-2 text-sm font-semibold text-ink">{label}</legend>
      <div className="flex items-center gap-3">
        <div
          className="inline-flex"
          onMouseLeave={() => setHover(0)}
          onKeyDown={(e) => {
            const n = Number(e.key);
            if (n >= 1 && n <= 5) onChange(n);
          }}
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <label
              key={n}
              onMouseEnter={() => setHover(n)}
              className={cn(
                "group relative flex size-11 cursor-pointer items-center justify-center",
                disabled && "cursor-not-allowed",
              )}
            >
              <input
                type="radio"
                name={name}
                value={n}
                checked={value === n}
                onChange={() => onChange(n)}
                className="peer sr-only"
                aria-label={`${n} ${n === 1 ? "star" : "stars"}: ${words[n]}`}
              />
              <span className="rounded-full p-1 peer-focus-visible:outline-2 peer-focus-visible:outline-leaf">
                <StarIcon
                  weight="fill"
                  className={cn(
                    "size-8 transition-[color,transform] duration-(--dur-1) ease-out group-active:scale-90",
                    n <= shown ? "text-tea" : "text-line-strong/70",
                  )}
                />
              </span>
            </label>
          ))}
        </div>
        {showWord && (
          <span aria-live="polite" className="text-sm text-ink-2">
            {words[shown] || "Choose a rating"}
          </span>
        )}
      </div>
    </fieldset>
  );
}

export default Rating;
