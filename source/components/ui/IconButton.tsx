"use client";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { forwardRef } from "react";
import { cn } from "@/source/lib/cn";
import { Spinner } from "./Spinner";
import { Tooltip } from "./Tooltip";

export const iconButtonVariants = cva(
  [
    "relative inline-flex shrink-0 select-none items-center justify-center rounded-control",
    "transition-[color,background-color,border-color,transform] duration-(--dur-1) ease-out",
    "active:not-disabled:scale-[.96] active:not-disabled:duration-[60ms]",
    "disabled:cursor-not-allowed disabled:opacity-45",
    "pointer-coarse:after:absolute pointer-coarse:after:-inset-1 pointer-coarse:after:content-['']",
  ],
  {
    variants: {
      variant: {
        primary: "bg-leaf text-on-leaf hover:not-disabled:bg-leaf-hover focus-visible:outline-ink",
        buy: "bg-tea text-on-tea hover:not-disabled:bg-[color-mix(in_oklab,var(--tea),var(--ink)_12%)] focus-visible:outline-ink",
        secondary:
          "border border-line bg-card text-ink hover:not-disabled:border-line-strong hover:not-disabled:bg-raised",
        ghost: "text-ink-2 hover:not-disabled:bg-ink/[.06] hover:not-disabled:text-ink",
        danger:
          "bg-stamp text-on-stamp hover:not-disabled:bg-[color-mix(in_oklab,var(--stamp),var(--ink)_14%)] focus-visible:outline-ink",
        link: "text-leaf hover:not-disabled:text-leaf-hover",
      },
      size: {
        sm: "size-8 [&_svg]:size-4",
        md: "size-10 [&_svg]:size-5",
        lg: "size-12 [&_svg]:size-6",
      },
      round: { true: "rounded-full", false: "" },
    },
    defaultVariants: { variant: "ghost", size: "md", round: false },
  },
);

export type IconButtonProps = Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "children"
> &
  VariantProps<typeof iconButtonVariants> & {
    /** Required accessible name; also the tooltip text. */
    label: string;
    /** The icon (Phosphor, sized by the button). */
    icon: React.ReactNode;
    loading?: boolean;
    /** Tooltip override; `false` disables it. Default: `label`. */
    tooltip?: React.ReactNode | false;
    tooltipSide?: "top" | "right" | "bottom" | "left";
    asChild?: boolean;
    children?: React.ReactElement;
  };

/**
 * Square icon-only button with an aria-label and a desktop tooltip.
 *
 *   <IconButton label="Close" icon={<XIcon />} onClick={close} />
 */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton(
    {
      label,
      icon,
      variant,
      size,
      round,
      loading,
      tooltip,
      tooltipSide,
      asChild,
      children,
      className,
      disabled,
      type,
      ...props
    },
    ref,
  ) {
    const classes = cn(iconButtonVariants({ variant, size, round }), className);
    const inner = loading ? <Spinner size={size === "sm" ? 14 : 18} /> : icon;
    const el = asChild ? (
      <Slot ref={ref} aria-label={label} className={classes} {...props}>
        {children}
      </Slot>
    ) : (
      <button
        ref={ref}
        type={type ?? "button"}
        aria-label={label}
        aria-busy={loading || undefined}
        disabled={disabled || loading}
        className={classes}
        {...props}
      >
        {inner}
      </button>
    );
    if (tooltip === false) return el;
    return (
      <Tooltip content={tooltip ?? label} side={tooltipSide}>
        {el}
      </Tooltip>
    );
  },
);

export default IconButton;
