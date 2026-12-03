"use client";
import { CheckIcon } from "@phosphor-icons/react";
import * as DM from "@radix-ui/react-dropdown-menu";
import { forwardRef } from "react";
import { cn } from "@/source/lib/cn";

/**
 * Menu of actions (Radix). Compose the parts:
 *
 *   <DropdownMenu>
 *     <DropdownMenuTrigger asChild><IconButton label="More" icon={<DotsThreeIcon />} /></DropdownMenuTrigger>
 *     <DropdownMenuContent align="end">
 *       <DropdownMenuItem icon={<PencilSimpleIcon />} onSelect={edit}>Edit</DropdownMenuItem>
 *       <DropdownMenuSeparator />
 *       <DropdownMenuItem tone="danger" onSelect={remove}>Remove</DropdownMenuItem>
 *     </DropdownMenuContent>
 *   </DropdownMenu>
 */
export const DropdownMenu = DM.Root;
export const DropdownMenuTrigger = DM.Trigger;
export const DropdownMenuGroup = DM.Group;
export const DropdownMenuRadioGroup = DM.RadioGroup;

export const DropdownMenuContent = forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof DM.Content>
>(function DropdownMenuContent({ className, sideOffset = 6, ...props }, ref) {
  return (
    <DM.Portal>
      <DM.Content
        ref={ref}
        sideOffset={sideOffset}
        collisionPadding={8}
        className={cn(
          "surface-float z-[70] min-w-52 rounded-[12px] p-1.5 text-ink",
          "origin-(--radix-dropdown-menu-content-transform-origin) animate-pop",
          className,
        )}
        {...props}
      />
    </DM.Portal>
  );
});

const itemClasses = cn(
  "relative flex min-h-10 cursor-pointer select-none items-center gap-2.5 rounded-[8px] px-3 text-sm outline-none",
  "transition-colors duration-(--dur-1) ease-out",
  "data-[highlighted]:bg-ink/[.06] data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45",
  "[&_svg]:size-[18px] [&_svg]:shrink-0",
);

export type DropdownMenuItemProps = React.ComponentPropsWithoutRef<typeof DM.Item> & {
  icon?: React.ReactNode;
  /** "danger" colours the item in `stamp`. */
  tone?: "default" | "danger";
  /** Right-aligned hint (e.g. a shortcut). */
  hint?: React.ReactNode;
};

export const DropdownMenuItem = forwardRef<HTMLDivElement, DropdownMenuItemProps>(
  function DropdownMenuItem({ className, icon, tone = "default", hint, children, ...props }, ref) {
    return (
      <DM.Item
        ref={ref}
        className={cn(
          itemClasses,
          tone === "danger" ? "text-stamp data-[highlighted]:bg-stamp-soft" : "text-ink",
          className,
        )}
        {...props}
      >
        {icon && <span className={cn("inline-flex", tone === "danger" ? "" : "text-ink-3")}>{icon}</span>}
        <span className="flex-1">{children}</span>
        {hint && <span className="text-xs text-ink-3">{hint}</span>}
      </DM.Item>
    );
  },
);

export const DropdownMenuRadioItem = forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof DM.RadioItem> & { icon?: React.ReactNode }
>(function DropdownMenuRadioItem({ className, children, icon, ...props }, ref) {
  return (
    <DM.RadioItem ref={ref} className={cn(itemClasses, "pr-9", className)} {...props}>
      {icon && <span className="inline-flex text-ink-3">{icon}</span>}
      <span className="flex-1">{children}</span>
      <DM.ItemIndicator className="absolute right-3 inline-flex text-leaf">
        <CheckIcon weight="bold" className="size-4" />
      </DM.ItemIndicator>
    </DM.RadioItem>
  );
});

export function DropdownMenuLabel({ className, ...props }: React.ComponentPropsWithoutRef<typeof DM.Label>) {
  return <DM.Label className={cn("px-3 pb-1 pt-2 text-xs text-ink-3", className)} {...props} />;
}

export function DropdownMenuSeparator({ className, ...props }: React.ComponentPropsWithoutRef<typeof DM.Separator>) {
  return <DM.Separator className={cn("-mx-1.5 my-1.5 h-px bg-line", className)} {...props} />;
}

export default DropdownMenu;
