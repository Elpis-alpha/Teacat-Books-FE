"use client";
import * as RT from "@radix-ui/react-tooltip";
import { cn } from "@/source/lib/cn";

/** Mounted once in AppProvider. */
export const TooltipProvider = ({ children }: { children: React.ReactNode }) => (
  <RT.Provider delayDuration={350} skipDelayDuration={250}>
    {children}
  </RT.Provider>
);

export type TooltipProps = {
  /** The tooltip text. When empty the trigger renders alone. */
  content: React.ReactNode;
  /** One focusable element (it receives `asChild`). */
  children: React.ReactElement;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  /** Show on touch devices too. Default false (tooltips are a desktop aid). */
  touch?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};

/**
 * Small label on hover/focus. Icon-only buttons get one automatically via
 * `IconButton`. For a disabled control, wrap it in a `<span tabIndex={0}>`.
 *
 *   <Tooltip content="Copy link"><IconButton … /></Tooltip>
 */
export function Tooltip({
  content,
  children,
  side = "top",
  align = "center",
  touch = false,
  open,
  onOpenChange,
  className,
}: TooltipProps) {
  if (content === null || content === undefined || content === "") return children;
  return (
    <RT.Root open={open} onOpenChange={onOpenChange}>
      <RT.Trigger asChild>{children}</RT.Trigger>
      <RT.Portal>
        <RT.Content
          side={side}
          align={align}
          sideOffset={6}
          collisionPadding={8}
          className={cn(
            "z-[70] max-w-64 rounded-[8px] bg-ink px-2.5 py-1.5 text-xs text-paper",
            "origin-(--radix-tooltip-content-transform-origin) animate-pop",
            !touch && "pointer-coarse:hidden",
            className,
          )}
        >
          {content}
        </RT.Content>
      </RT.Portal>
    </RT.Root>
  );
}

export default Tooltip;
