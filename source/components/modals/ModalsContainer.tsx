"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { ModalSlotContext, type ModalType } from "@/source/components/ui/ModalShell";
import { useAppDispatch, useAppSelector } from "@/source/store/hooks";
import { setModal } from "@/source/store/slice/UIslice";

/**
 * Each modal is code-split and mounted only while its `ui.modal.type` is
 * active, plus the length of its exit animation. Modals built on `ModalShell`
 * report when their exit finished; older ones are unmounted after a short
 * grace period.
 */
const registry: Record<ModalType, React.ComponentType> = {
  "borrow-book": dynamic(() => import("./BorrowBookModal"), { ssr: false }),
  "buy-book": dynamic(() => import("./BuyBookModal"), { ssr: false }),
  "author-ticket": dynamic(() => import("./AuthorTicketModal"), { ssr: false }),
  "review-book": dynamic(() => import("./ReviewBookModal"), { ssr: false }),
  "set-theme": dynamic(() => import("./ReadThemeModal"), { ssr: false }),
};

type Mounted = { type: ModalType; data: string | undefined; key: number };

const EXIT_GRACE_MS = 700;

const ModalsContainer = () => {
  const modal = useAppSelector((s) => s.ui.modal);
  const dispatch = useAppDispatch();
  const [mounted, setMounted] = useState<Mounted | null>(null);
  const counter = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (modal.active && modal.type && registry[modal.type]) {
      clearTimeout(timer.current);
      // A fresh key per open: no state leaks between opens.
      counter.current += 1;
      setMounted({ type: modal.type, data: modal.data, key: counter.current });
    } else if (!modal.active) {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setMounted(null), EXIT_GRACE_MS);
    }
  }, [modal]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const close = useCallback(() => dispatch(setModal({ active: false })), [dispatch]);
  const onExitComplete = useCallback(() => {
    clearTimeout(timer.current);
    setMounted((m) => (modal.active ? m : null));
  }, [modal.active]);

  if (!mounted) return null;
  const Component = registry[mounted.type];
  const open = modal.active && modal.type === mounted.type;

  return (
    <ModalSlotContext.Provider
      value={{ type: mounted.type, data: mounted.data, open, close, onExitComplete }}
    >
      <Component key={mounted.key} />
    </ModalSlotContext.Provider>
  );
};
export default ModalsContainer;
