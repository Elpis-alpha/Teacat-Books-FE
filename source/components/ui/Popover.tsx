"use client";
import * as RP from "@radix-ui/react-popover";
import { forwardRef } from "react";
import { cn } from "@/source/lib/cn";

/**
 * Non-modal floating panel anchored to a trigger.
 *
 *   <Popover>
 *     <PopoverTrigger asChild><Button variant="secondary">Price</Button></PopoverTrigger>
 *     <PopoverContent className="w-72">…</PopoverContent>
 *   </Popover>
 */
export const Popover = RP.Root;
export const PopoverTrigger = RP.Trigger;
export const PopoverAnchor = RP.Anchor;
export const PopoverClose = RP.Close;

export const PopoverContent = forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof RP.Content>
>(function PopoverContent({ className, sideOffset = 8, align = "start", ...props }, ref) {
  return (
    <RP.Portal>
      <RP.Content
        ref={ref}
        sideOffset={sideOffset}
        align={align}
        collisionPadding={8}
        className={cn(
          "surface-float z-[70] w-80 max-w-[calc(100vw-16px)] rounded-card p-4 text-ink focus:outline-none",
          "origin-(--radix-popover-content-transform-origin) animate-pop",
          className,
        )}
        {...props}
      />
    </RP.Portal>
  );
});

export default Popover;
