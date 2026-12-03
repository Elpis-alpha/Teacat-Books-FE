import { cn } from "@/source/lib/cn";
import { formatPrice } from "@/source/lib/format";

export type PriceProps = {
  amount: number;
  size?: "sm" | "md" | "lg";
  /** Adds the quiet helper "Free to borrow" after the price. */
  freeToBorrow?: boolean;
  /** Colour the amount in `tea-ink` (buying context). Default false: ink. */
  accent?: boolean;
  className?: string;
};

/**
 * "$12.99", tabular.
 *
 *   <Price amount={book.price} freeToBorrow />
 */
export function Price({ amount, size = "md", freeToBorrow, accent, className }: PriceProps) {
  return (
    <span className={cn("inline-flex items-baseline gap-2", className)}>
      <span
        className={cn(
          "font-semibold tabular-nums",
          size === "sm" && "text-sm",
          size === "md" && "text-body",
          size === "lg" && "font-display text-h3 font-normal",
          accent ? "text-tea-ink" : "text-ink",
        )}
      >
        {formatPrice(amount)}
      </span>
      {freeToBorrow && <span className="text-sm text-ink-3">Free to borrow</span>}
    </span>
  );
}

export default Price;
