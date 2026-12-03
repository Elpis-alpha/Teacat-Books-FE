"use client";
import { XIcon } from "@phosphor-icons/react";
import * as RD from "@radix-ui/react-dialog";
import { AnimatePresence, motion, useDragControls, type PanInfo } from "motion/react";
import { useCallback, useState } from "react";
import { cn } from "@/source/lib/cn";
import { useReturnFocus } from "@/source/lib/hooks/useReturnFocus";
import { sheet } from "@/source/lib/motion";
import { IconButton } from "./IconButton";

export type SheetProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactElement;
  /** Which edge it slides from. Default "right". */
  side?: "left" | "right" | "bottom";
  title: React.ReactNode;
  hideTitle?: boolean;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  /** Width for side sheets (CSS length). Default "min(88vw, 400px)". */
  width?: string;
  onExitComplete?: () => void;
  /**
   * Modal (default true): traps focus, blocks the page, closes on outside click.
   * Non-modal: the page stays interactive (e.g. live-preview settings) and
   * there is never a scrim.
   */
  modal?: boolean;
  /** Draw the dimming scrim behind a modal sheet. Default true. */
  scrim?: boolean;
  /**
   * Portal target, e.g. a themed root so the panel inherits its tokens.
   * Default document.body.
   */
  container?: HTMLElement | null;
  /** Radix content hooks: keep focus where you want it, or ignore some outside clicks. */
  onOpenAutoFocus?: (e: Event) => void;
  onCloseAutoFocus?: (e: Event) => void;
  onInteractOutside?: (e: CustomEvent<{ originalEvent: PointerEvent | FocusEvent }>) => void;
  className?: string;
  bodyClassName?: string;
};

/**
 * Drawer from an edge (filters on mobile, the reader's contents, the account sheet).
 *
 *   <Sheet side="left" title="Filters" open={open} onOpenChange={setOpen}
 *     footer={<Button block onClick={() => setOpen(false)}>Show 24 books</Button>}>
 *     …
 *   </Sheet>
 */
export function Sheet({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  trigger,
  side = "right",
  title,
  hideTitle = false,
  description,
  children,
  footer,
  width = "min(88vw, 400px)",
  onExitComplete,
  modal = true,
  scrim = true,
  container,
  onOpenAutoFocus,
  onCloseAutoFocus,
  onInteractOutside,
  className,
  bodyClassName,
}: SheetProps) {
  const [inner, setInner] = useState(defaultOpen);
  const open = openProp ?? inner;
  const setOpen = useCallback(
    (v: boolean) => {
      if (openProp === undefined) setInner(v);
      onOpenChange?.(v);
    },
    [openProp, onOpenChange],
  );
  const variants = sheet(side);
  const drag = useDragControls();
  const bottom = side === "bottom";
  const returnFocus = useReturnFocus(open);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 600) setOpen(false);
  };

  return (
    <RD.Root open={open} onOpenChange={setOpen} modal={modal}>
      {trigger && <RD.Trigger asChild>{trigger}</RD.Trigger>}
      <AnimatePresence onExitComplete={onExitComplete}>
        {open && (
          <RD.Portal forceMount key="sheet" container={container ?? undefined}>
            {modal && scrim && (
              <RD.Overlay forceMount asChild>
                <motion.div className="fixed inset-0 z-[60] bg-scrim" {...variants.backdrop} />
              </RD.Overlay>
            )}
            <RD.Content
              forceMount
              asChild
              onOpenAutoFocus={onOpenAutoFocus}
              onCloseAutoFocus={onCloseAutoFocus ?? (trigger ? undefined : returnFocus)}
              onInteractOutside={onInteractOutside}
            >
              <motion.div
                {...variants.panel}
                drag={bottom ? "y" : false}
                dragListener={false}
                dragControls={drag}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0, bottom: 0.6 }}
                onDragEnd={onDragEnd}
                style={bottom ? undefined : { width }}
                className={cn(
                  "surface-float fixed z-[60] flex flex-col text-ink focus:outline-none",
                  side === "left" && "inset-y-0 left-0 rounded-r-sheet",
                  side === "right" && "inset-y-0 right-0 rounded-l-sheet",
                  bottom && "inset-x-0 bottom-0 max-h-[92dvh] rounded-t-sheet",
                  className,
                )}
              >
                {bottom && (
                  <div
                    className="flex shrink-0 cursor-grab touch-none justify-center pb-1 pt-2.5"
                    onPointerDown={(e) => drag.start(e)}
                    aria-hidden
                  >
                    <span className="h-1 w-10 rounded-full bg-line-strong" />
                  </div>
                )}
                <header className="flex shrink-0 items-start gap-4 px-5 pb-2 pt-5 md:px-6">
                  <div className="min-w-0 flex-1">
                    <RD.Title className={cn("font-display text-h3 text-ink", hideTitle && "sr-only")}>
                      {title}
                    </RD.Title>
                    {description ? (
                      <RD.Description className="mt-1 text-sm text-ink-2">{description}</RD.Description>
                    ) : (
                      <RD.Description className="sr-only">{title}</RD.Description>
                    )}
                  </div>
                  <RD.Close asChild>
                    <IconButton label="Close" icon={<XIcon />} size="sm" tooltip={false} className="-mr-1.5 -mt-1" />
                  </RD.Close>
                </header>
                <div
                  className={cn(
                    "min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-3 md:px-6",
                    bodyClassName,
                  )}
                >
                  {children}
                </div>
                {footer && (
                  <footer className="flex shrink-0 flex-col-reverse gap-2 border-t border-line px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-6 sm:flex-row sm:justify-end">
                    {footer}
                  </footer>
                )}
              </motion.div>
            </RD.Content>
          </RD.Portal>
        )}
      </AnimatePresence>
    </RD.Root>
  );
}

export default Sheet;
