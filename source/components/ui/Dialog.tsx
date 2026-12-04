"use client";
import { XIcon } from "@phosphor-icons/react";
import * as RD from "@radix-ui/react-dialog";
import { AnimatePresence, motion, useDragControls, type PanInfo } from "motion/react";
import { useCallback, useState } from "react";
import { cn } from "@/source/lib/cn";
import { useIsMobile } from "@/source/lib/hooks/useMediaQuery";
import { useReturnFocus } from "@/source/lib/hooks/useReturnFocus";
import { dialog, sheet } from "@/source/lib/motion";
import { IconButton } from "./IconButton";

export type DialogSize = "sm" | "md" | "lg";

export type DialogProps = {
  /** Controlled open state. Omit (with `trigger`) for uncontrolled. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Element that opens the dialog (uncontrolled use). */
  trigger?: React.ReactElement;
  /** Required: names the dialog for screen readers. */
  title: React.ReactNode;
  /** Visually hide the title (it is still announced). */
  hideTitle?: boolean;
  description?: React.ReactNode;
  children?: React.ReactNode;
  /** Buttons row. Put the primary action last; it is first on mobile. */
  footer?: React.ReactNode;
  /** Max width on desktop: sm 480, md 640, lg 800. Default sm. */
  size?: DialogSize;
  /** When false, Escape, outside click and drag do not close (e.g. while paying). Default true. */
  dismissible?: boolean;
  hideClose?: boolean;
  /** Runs after the exit animation (unmount heavy state here). */
  onExitComplete?: () => void;
  className?: string;
  bodyClassName?: string;
  /** Centre the header (only for success states). */
  centered?: boolean;
};

const FIELD =
  'input:not([type="hidden"]):not(:disabled), textarea:not(:disabled), select:not(:disabled), [role="radio"][tabindex="0"], [role="slider"]';
const ENABLED_BUTTON = 'button:not(:disabled), a[href]';

/**
 * Where focus lands when a dialog opens, never the Close button: an element
 * marked `data-autofocus`, else the first field in the body, else the primary
 * (last) footer action, or the safe one (first) when the primary destroys
 * something. Null: Radix's default (the content itself when nothing else fits).
 */
function initialFocus(root: HTMLElement): HTMLElement | null {
  const visible = (el: HTMLElement) => el.getClientRects().length > 0;
  const first = (sel: string) => [...root.querySelectorAll<HTMLElement>(sel)].find(visible) ?? null;
  const marked = first("[data-autofocus]:not(:disabled)");
  if (marked) return marked;
  const field = first(`[data-dialog-body] :is(${FIELD})`);
  if (field) return field;
  const actions = [...root.querySelectorAll<HTMLElement>(`[data-dialog-footer] :is(${ENABLED_BUTTON})`)].filter(visible);
  if (actions.length > 0) {
    const primary = actions[actions.length - 1];
    return primary.dataset.variant === "danger" ? actions[0] : primary;
  }
  return root;
}

const widths: Record<DialogSize, string> = {
  sm: "md:max-w-[480px]",
  md: "md:max-w-[640px]",
  lg: "md:max-w-[800px]",
};

/**
 * Modal dialog: centred on desktop, bottom sheet on mobile (drag handle,
 * max 92dvh, internal scroll). Focus is trapped, Escape closes, scroll locks.
 *
 *   <Dialog open={open} onOpenChange={setOpen} title="Return this copy?"
 *     description="Copy No. 07 goes back on the shelf for the next reader."
 *     footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Keep reading</Button>
 *               <Button onClick={doReturn}>Return this copy</Button></>}>
 *     …
 *   </Dialog>
 */
export function Dialog({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  trigger,
  title,
  hideTitle = false,
  description,
  children,
  footer,
  size = "sm",
  dismissible = true,
  hideClose = false,
  onExitComplete,
  className,
  bodyClassName,
  centered = false,
}: DialogProps) {
  const [inner, setInner] = useState(defaultOpen);
  const open = openProp ?? inner;
  const setOpen = useCallback(
    (v: boolean) => {
      if (openProp === undefined) setInner(v);
      onOpenChange?.(v);
    },
    [openProp, onOpenChange],
  );
  const isMobile = useIsMobile();
  const drag = useDragControls();
  const variants = isMobile ? sheet("bottom") : dialog;
  const returnFocus = useReturnFocus(open);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (dismissible && (info.offset.y > 120 || info.velocity.y > 600)) setOpen(false);
  };

  return (
    <RD.Root open={open} onOpenChange={(v) => (v || dismissible ? setOpen(v) : undefined)}>
      {trigger && <RD.Trigger asChild>{trigger}</RD.Trigger>}
      <AnimatePresence onExitComplete={onExitComplete}>
        {open && (
          <RD.Portal forceMount key="dialog">
            <RD.Overlay forceMount asChild>
              <motion.div className="fixed inset-0 z-[60] bg-scrim" {...variants.backdrop} />
            </RD.Overlay>
            <div className="pointer-events-none fixed inset-0 z-[60] flex items-end justify-center md:items-center md:p-6">
              <RD.Content
                forceMount
                asChild
                onOpenAutoFocus={(e) => {
                  const target = initialFocus(e.currentTarget as HTMLElement);
                  if (!target) return;
                  e.preventDefault();
                  target.focus({ preventScroll: true });
                }}
                onCloseAutoFocus={trigger ? undefined : returnFocus}
                onEscapeKeyDown={(e) => !dismissible && e.preventDefault()}
                onPointerDownOutside={(e) => !dismissible && e.preventDefault()}
                onInteractOutside={(e) => !dismissible && e.preventDefault()}
              >
                <motion.div
                  {...variants.panel}
                  drag={isMobile ? "y" : false}
                  dragListener={false}
                  dragControls={drag}
                  dragConstraints={{ top: 0, bottom: 0 }}
                  dragElastic={{ top: 0, bottom: 0.6 }}
                  onDragEnd={onDragEnd}
                  className={cn(
                    "surface-float pointer-events-auto relative flex w-full flex-col overflow-hidden text-ink focus:outline-none",
                    "max-h-[92dvh] rounded-t-sheet md:max-h-[min(88dvh,860px)] md:rounded-sheet",
                    widths[size],
                    className,
                  )}
                >
                  {isMobile && (
                    <div
                      className="flex shrink-0 cursor-grab touch-none justify-center pb-1 pt-2.5 active:cursor-grabbing"
                      onPointerDown={(e) => dismissible && drag.start(e)}
                      aria-hidden
                    >
                      <span className="h-1 w-10 rounded-full bg-line-strong" />
                    </div>
                  )}
                  <header
                    className={cn(
                      "flex shrink-0 items-start gap-4 px-5 pb-1 pt-4 md:px-7 md:pt-7",
                      centered && "flex-col items-center text-center",
                      hideTitle && !description && "sr-only",
                    )}
                  >
                    <div className={cn("min-w-0 flex-1", centered && "w-full")}>
                      <RD.Title
                        className={cn(
                          "font-display text-h3 text-ink",
                          hideTitle && "sr-only",
                        )}
                      >
                        {title}
                      </RD.Title>
                      {description ? (
                        <RD.Description className="mt-1.5 text-body text-ink-2">
                          {description}
                        </RD.Description>
                      ) : (
                        <RD.Description className="sr-only">{title}</RD.Description>
                      )}
                    </div>
                  </header>
                  {!hideClose && dismissible && (
                    <RD.Close asChild>
                      <IconButton
                        label="Close"
                        icon={<XIcon />}
                        size="sm"
                        tooltip={false}
                        className="absolute right-3 top-3 md:right-4 md:top-4"
                      />
                    </RD.Close>
                  )}
                  <div
                    data-dialog-body
                    className={cn(
                      "min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 md:px-7 md:py-5",
                      !children && "hidden",
                      bodyClassName,
                    )}
                  >
                    {children}
                  </div>
                  {footer && (
                    <footer
                      data-dialog-footer
                      className={cn(
                        "flex shrink-0 flex-col-reverse gap-2 border-t border-line px-5 pt-4 md:flex-row md:items-center md:justify-end md:px-7 md:pb-6",
                        "pb-[max(1rem,env(safe-area-inset-bottom))]",
                        "[&>*]:w-full md:[&>*]:w-auto",
                        !children && "mt-4 border-t-0 pt-0",
                      )}
                    >
                      {footer}
                    </footer>
                  )}
                  {!footer && (
                    <div className="h-[max(0.75rem,env(safe-area-inset-bottom))] shrink-0 md:h-3" />
                  )}
                </motion.div>
              </RD.Content>
            </div>
          </RD.Portal>
        )}
      </AnimatePresence>
    </RD.Root>
  );
}

/** Closes the nearest Dialog/Sheet when clicked: `<DialogClose asChild><Button>Cancel</Button></DialogClose>`. */
export const DialogClose = RD.Close;

export default Dialog;
