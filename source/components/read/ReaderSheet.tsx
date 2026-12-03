"use client";
import { XIcon } from "@phosphor-icons/react";
import * as RD from "@radix-ui/react-dialog";
import { AnimatePresence, motion, useDragControls, type PanInfo } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { IconButton } from "@/source/components/ui";
import { cn } from "@/source/lib/cn";
import { useIsMobile } from "@/source/lib/hooks";
import { sheet } from "@/source/lib/motion";

/**
 * A side panel in the reading theme (the UI library `Sheet` always has a scrim
 * and the app theme). Portalled into #reader-root so it inherits the reading
 * theme tokens. Left/right on desktop, bottom sheet on phones.
 *
 * `modal={false}` (reading settings) keeps the page interactive and unscrimmed
 * so the text behind previews changes live.
 */
export type ReaderSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side: "left" | "right";
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Shown instead of the plain title (the title stays the accessible name). */
  header?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  modal?: boolean;
  /** Desktop width in px. */
  width?: number;
  /** Max height of the phone bottom sheet (CSS length). */
  mobileMaxHeight?: string;
  onExitComplete?: () => void;
  /** Runs once the panel is open and laid out (e.g. scroll the current row into view). */
  onOpened?: () => void;
  bodyRef?: React.Ref<HTMLDivElement>;
  /** Return focus to the opener on close (default). False when the caller moves focus itself. */
  shouldRestoreFocus?: () => boolean;
  className?: string;
};

export function ReaderSheet({
  open,
  onOpenChange,
  side,
  title,
  description,
  header,
  children,
  footer,
  modal = true,
  width = 380,
  mobileMaxHeight = "92dvh",
  onExitComplete,
  onOpened,
  bodyRef,
  shouldRestoreFocus,
  className,
}: ReaderSheetProps) {
  const isMobile = useIsMobile();
  const edge = isMobile ? "bottom" : side;
  const variants = sheet(edge);
  const drag = useDragControls();
  // Portal into the themed root so the panel wears the reading theme.
  const [container, setContainer] = useState<HTMLElement | null>(() =>
    typeof document === "undefined" ? null : document.getElementById("reader-root"),
  );
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!container) setContainer(document.getElementById("reader-root"));
  }, [container]);

  const onOpenedRef = useRef(onOpened);
  onOpenedRef.current = onOpened;
  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => onOpenedRef.current?.());
    return () => cancelAnimationFrame(raf);
  }, [open]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 600) onOpenChange(false);
  };

  return (
    <RD.Root open={open} onOpenChange={onOpenChange} modal={modal}>
      <AnimatePresence onExitComplete={onExitComplete}>
        {open && (
          <RD.Portal forceMount container={container ?? undefined} key="reader-sheet">
            {modal && (
              <RD.Overlay forceMount asChild>
                <motion.div className="fixed inset-0 z-[60] bg-scrim" {...variants.backdrop} />
              </RD.Overlay>
            )}
            <RD.Content
              forceMount
              asChild
              onOpenAutoFocus={(e) => {
                // Focus the panel itself; the first control is one Tab away.
                e.preventDefault();
                const prev = document.activeElement;
                returnFocus.current = prev instanceof HTMLElement && prev !== document.body ? prev : null;
                (e.currentTarget as HTMLElement | null)?.focus({ preventScroll: true });
              }}
              onCloseAutoFocus={(e) => {
                e.preventDefault();
                if (shouldRestoreFocus && !shouldRestoreFocus()) return;
                const el = returnFocus.current;
                if (el && document.contains(el)) el.focus({ preventScroll: true });
              }}
              onInteractOutside={(e) => {
                // A non-modal panel closes on outside clicks, but not when the
                // click lands on another reader control (they toggle panels).
                const t = e.target as HTMLElement | null;
                if (!modal && t?.closest?.("[data-reader-chrome]")) e.preventDefault();
              }}
            >
              <motion.div
                {...variants.panel}
                drag={isMobile ? "y" : false}
                dragListener={false}
                dragControls={drag}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0, bottom: 0.6 }}
                onDragEnd={onDragEnd}
                tabIndex={-1}
                style={isMobile ? { maxHeight: mobileMaxHeight } : { width: `min(92vw, ${width}px)` }}
                className={cn(
                  "surface-float fixed z-[61] flex flex-col font-sans text-ink focus:outline-none",
                  edge === "left" && "inset-y-0 left-0 rounded-r-sheet",
                  edge === "right" && "inset-y-0 right-0 rounded-l-sheet",
                  edge === "bottom" && "inset-x-0 bottom-0 rounded-t-sheet",
                  className,
                )}
              >
                {isMobile && (
                  <div
                    className="flex shrink-0 cursor-grab touch-none justify-center pb-1 pt-2.5"
                    onPointerDown={(e) => drag.start(e)}
                    aria-hidden
                  >
                    <span className="h-1 w-10 rounded-full bg-line-strong" />
                  </div>
                )}
                <header className="flex shrink-0 items-start gap-3 px-5 pb-3 pt-4 md:px-6 md:pt-6">
                  <div className="min-w-0 flex-1">
                    <RD.Title className={cn("font-display text-h3 text-ink", header && "sr-only")}>{title}</RD.Title>
                    {header}
                    {description ? (
                      <RD.Description className="mt-1 text-sm text-ink-2">{description}</RD.Description>
                    ) : (
                      <RD.Description className="sr-only">{title}</RD.Description>
                    )}
                  </div>
                  <RD.Close asChild>
                    <IconButton label="Close" icon={<XIcon />} size="sm" tooltip={false} className="-mr-1.5" />
                  </RD.Close>
                </header>
                <div
                  ref={bodyRef}
                  className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 md:px-6"
                >
                  {children}
                </div>
                {footer && (
                  <footer className="shrink-0 border-t border-line px-5 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] md:px-6">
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

export default ReaderSheet;
