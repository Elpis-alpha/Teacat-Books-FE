"use client";
import { Slot, Slottable } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { forwardRef } from "react";
import { cn } from "@/source/lib/cn";
import { Spinner } from "./Spinner";

export const buttonVariants = cva(
  [
    "relative inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap",
    "rounded-control font-sans font-semibold",
    "transition-[color,background-color,border-color,box-shadow,transform] duration-(--dur-1) ease-out",
    "active:not-disabled:scale-[.98] active:not-disabled:duration-[60ms]",
    "disabled:cursor-not-allowed disabled:opacity-45 aria-disabled:cursor-not-allowed aria-disabled:opacity-45",
    "[&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        primary:
          "bg-leaf text-on-leaf hover:not-disabled:bg-leaf-hover focus-visible:outline-ink",
        buy: "bg-tea text-on-tea hover:not-disabled:bg-[color-mix(in_oklab,var(--tea),var(--ink)_12%)] focus-visible:outline-ink",
        secondary:
          "border border-line bg-card text-ink hover:not-disabled:border-line-strong hover:not-disabled:bg-raised",
        ghost:
          "text-ink-2 hover:not-disabled:bg-ink/[.06] hover:not-disabled:text-ink",
        danger:
          "bg-stamp text-on-stamp hover:not-disabled:bg-[color-mix(in_oklab,var(--stamp),var(--ink)_14%)] focus-visible:outline-ink",
        link: "h-auto rounded-sm px-0 font-medium text-leaf underline decoration-leaf/35 underline-offset-[5px] hover:not-disabled:decoration-leaf active:not-disabled:scale-100",
      },
      size: {
        sm: "h-8 px-3 text-sm [&_svg]:size-4 pointer-coarse:after:absolute pointer-coarse:after:-inset-1.5 pointer-coarse:after:content-['']",
        md: "h-10 px-4 text-sm [&_svg]:size-[18px] pointer-coarse:min-h-11",
        lg: "h-12 px-6 text-body [&_svg]:size-5",
      },
      block: { true: "w-full", false: "" },
    },
    compoundVariants: [
      { variant: "link", size: ["sm", "md", "lg"], className: "h-auto px-0" },
    ],
    defaultVariants: { variant: "primary", size: "md", block: false },
  },
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    /** Shows a spinner, keeps the width, sets aria-busy and disables clicks. */
    loading?: boolean;
    /** Text while loading, e.g. "Borrowing…". Defaults to the children. */
    loadingText?: React.ReactNode;
    leftIcon?: React.ReactNode;
    rightIcon?: React.ReactNode;
    /** Render the child element (e.g. a Link) with button styles. */
    asChild?: boolean;
  };

/**
 * The one button. Variants: primary (leaf), buy (tea), secondary, ghost, danger, link.
 *
 *   <Button onClick={borrow} loading={busy} loadingText="Borrowing…">Borrow copy No. 7</Button>
 *   <Button asChild variant="secondary"><Link href="/books">Browse the catalogue</Link></Button>
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    variant,
    size,
    block,
    loading = false,
    loadingText,
    leftIcon,
    rightIcon,
    asChild = false,
    disabled,
    children,
    type,
    ...props
  },
  ref,
) {
  const classes = cn(buttonVariants({ variant, size, block }), className);

  if (asChild) {
    return (
      <Slot ref={ref} className={classes} data-variant={variant ?? "primary"} {...props}>
        {leftIcon}
        <Slottable>{children}</Slottable>
        {rightIcon}
      </Slot>
    );
  }

  const spin = size === "lg" ? 18 : 16;
  // The loading layer is spinner + gap + label. The idle label is padded by half
  // that extra on each side so the width never jumps, without a second copy of
  // the label in the DOM (it would be read twice and show twice in textContent).
  // Link buttons sit in running text, so they never get the padding.
  const pad = variant === "link" ? 0 : (spin + 8) / 2;
  const sizer = typeof loadingText === "string" && !loading;

  return (
    <button
      ref={ref}
      type={type ?? "button"}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      data-loading={loading || undefined}
      data-variant={variant ?? "primary"}
      {...props}
    >
      {/* Layers share one grid cell. */}
      <span className="grid items-center [grid-template-areas:'stack']">
        <span
          aria-hidden={loading || undefined}
          className={cn(
            "inline-flex items-center justify-center gap-2 [grid-area:stack]",
            loading && "invisible",
          )}
          style={{ paddingInline: pad }}
        >
          {leftIcon}
          {children}
          {rightIcon}
        </span>
        {sizer && (
          // Reserves the width of a longer loading text. CSS-generated, so it is
          // neither in textContent nor announced.
          <span aria-hidden className="invisible inline-flex items-center gap-2 [grid-area:stack]">
            <span style={{ width: spin, height: 1 }} />
            <span data-label={loadingText} className="before:content-[attr(data-label)]" />
          </span>
        )}
        {loading && (
          <span className="inline-flex items-center justify-center gap-2 [grid-area:stack]">
            <Spinner size={spin} />
            {loadingText ?? children}
          </span>
        )}
      </span>
    </button>
  );
});

export default Button;
