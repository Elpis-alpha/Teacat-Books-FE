"use client";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { Button } from "./Button";
import { Callout } from "./Callout";
import { Dialog } from "./Dialog";

export type ConfirmOptions = {
  /** A question naming the action: "Remove this author?" */
  title: React.ReactNode;
  /** The consequence, plainly: "They lose access to the Author desk. Their books stay in the catalogue." */
  description?: React.ReactNode;
  /** Repeats the verb: "Remove author". */
  confirmLabel: string;
  /** Default "Cancel". */
  cancelLabel?: string;
  /** "danger" (stamp) for destructive actions, "primary" otherwise. Default "danger". */
  tone?: "danger" | "primary";
  /** Extra content between description and buttons (e.g. a reason field). */
  children?: React.ReactNode;
};

export type ConfirmDialogProps = ConfirmOptions & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * Runs on confirm. While its promise is pending the button shows a spinner
   * and `loadingLabel`; if it throws, the message is shown in the dialog and
   * it stays open. Resolve to close.
   */
  onConfirm: () => void | Promise<void>;
  loadingLabel?: string;
};

/**
 * Confirmation for destructive or weighty actions.
 *
 *   <ConfirmDialog open={open} onOpenChange={setOpen} title="Withdraw this book?"
 *     description="Readers who bought it keep it. Nobody new can borrow or buy it."
 *     confirmLabel="Withdraw book" loadingLabel="Withdrawing…" onConfirm={withdraw} />
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "danger",
  loadingLabel,
  children,
}: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That did not work. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => !busy && onOpenChange(v)}
      dismissible={!busy}
      title={title}
      description={description}
      onExitComplete={() => setError(null)}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === "danger" ? "danger" : "primary"}
            onClick={run}
            loading={busy}
            loadingText={loadingLabel}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {(children || error) && (
        <div className="flex flex-col gap-4">
          {children}
          {error && (
            <Callout tone="stamp" role="alert">
              {error}
            </Callout>
          )}
        </div>
      )}
    </Dialog>
  );
}

type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };
const ConfirmContext = createContext<((o: ConfirmOptions) => Promise<boolean>) | null>(null);

/** Mounted once in AppProvider. */
export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const [open, setOpen] = useState(false);
  const answered = useRef(false);

  const confirm = useCallback(
    (o: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        answered.current = false;
        setPending({ ...o, resolve });
        setOpen(true);
      }),
    [],
  );

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {pending && (
        <ConfirmDialog
          {...pending}
          open={open}
          onOpenChange={(v) => {
            if (!v && !answered.current) {
              answered.current = true;
              pending.resolve(false);
            }
            setOpen(v);
          }}
          onConfirm={() => {
            answered.current = true;
            pending.resolve(true);
          }}
        />
      )}
    </ConfirmContext.Provider>
  );
}

/**
 * Promise-based confirm (no `window.confirm`).
 *
 *   const confirm = useConfirm();
 *   if (!(await confirm({ title: "Remove this author?", description: "…", confirmLabel: "Remove author" }))) return;
 */
export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error("useConfirm needs <ConfirmProvider> (mounted in AppProvider).");
  return ctx;
}

export default ConfirmDialog;
