"use client";
import * as RSA from "@radix-ui/react-scroll-area";
import { cn } from "@/source/lib/cn";

export type ScrollAreaProps = {
  children: React.ReactNode;
  className?: string;
  viewportClassName?: string;
  /** Which scrollbars to draw. Default "vertical". */
  orientation?: "vertical" | "horizontal" | "both";
};

/**
 * Scroll container with thin themed scrollbars (long lists inside panels).
 *
 *   <ScrollArea className="h-80">…</ScrollArea>
 */
export function ScrollArea({ children, className, viewportClassName, orientation = "vertical" }: ScrollAreaProps) {
  const bar = (o: "vertical" | "horizontal") => (
    <RSA.Scrollbar
      orientation={o}
      className={cn(
        "flex touch-none select-none p-0.5 transition-colors duration-(--dur-1)",
        o === "vertical" ? "h-full w-2" : "h-2 flex-col",
      )}
    >
      <RSA.Thumb className="relative flex-1 rounded-full bg-line-strong" />
    </RSA.Scrollbar>
  );
  return (
    <RSA.Root type="hover" className={cn("relative overflow-hidden", className)}>
      <RSA.Viewport className={cn("size-full rounded-[inherit]", viewportClassName)}>{children}</RSA.Viewport>
      {(orientation === "vertical" || orientation === "both") && bar("vertical")}
      {(orientation === "horizontal" || orientation === "both") && bar("horizontal")}
      <RSA.Corner />
    </RSA.Root>
  );
}

export default ScrollArea;
