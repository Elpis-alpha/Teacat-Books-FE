"use client";
import { createContext, useContext } from "react";
import { useAppDispatch, useAppSelector } from "@/source/store/hooks";
import { setModal } from "@/source/store/slice/UIslice";
import { Dialog, type DialogProps } from "./Dialog";

export type ModalType = "borrow-book" | "buy-book" | "author-ticket" | "review-book" | "set-theme";

export type ModalSlot = {
  type: ModalType | undefined;
  /** `ui.modal.data` of this open (kept through the exit animation). */
  data: string | undefined;
  /** True while this modal is the active one. */
  open: boolean;
  /** Dispatches `setModal({ active: false })`. */
  close: () => void;
  /** Tell the container the exit animation finished (ModalShell does this). */
  onExitComplete: () => void;
};

export const ModalSlotContext = createContext<ModalSlot | null>(null);

/**
 * Read the Redux modal slot from inside a modal mounted by `ModalsContainer`.
 *
 *   const { open, data: bookID, close } = useModalSlot();
 */
export function useModalSlot(): ModalSlot {
  const ctx = useContext(ModalSlotContext);
  const modal = useAppSelector((s) => s.ui.modal);
  const dispatch = useAppDispatch();
  if (ctx) return ctx;
  return {
    type: modal.active ? modal.type : undefined,
    data: modal.active ? modal.data : undefined,
    open: modal.active,
    close: () => dispatch(setModal({ active: false })),
    onExitComplete: () => {},
  };
}

export type ModalShellProps = Omit<DialogProps, "open" | "onOpenChange" | "onExitComplete" | "trigger"> & {
  /** Runs before the slot closes (reset local state here if needed). */
  onClose?: () => void;
};

/**
 * A `Dialog` bound to the Redux modal slot. Inside a modal component that
 * `ModalsContainer` mounts for its `type`:
 *
 *   export default function ReviewBookModal() {
 *     const { data: bookID, close } = useModalSlot();
 *     return (
 *       <ModalShell title="Rate this book" footer={<Button onClick={submit}>Send review</Button>}>
 *         …
 *       </ModalShell>
 *     );
 *   }
 */
export function ModalShell({ onClose, ...props }: ModalShellProps) {
  const slot = useModalSlot();
  return (
    <Dialog
      {...props}
      open={slot.open}
      onOpenChange={(v) => {
        if (!v) {
          onClose?.();
          slot.close();
        }
      }}
      onExitComplete={slot.onExitComplete}
    />
  );
}

export default ModalShell;
