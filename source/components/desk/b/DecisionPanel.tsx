"use client";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Button, Callout, Field, Textarea } from "@/source/components/ui";
import { cn } from "@/source/lib/cn";

export type DecisionDraft = {
  feedback: string;
  walletID: string;
  rejectForever: boolean;
};
export const EMPTY_DRAFT: DecisionDraft = {
  feedback: "",
  walletID: "",
  rejectForever: false,
};

export type BusyAction = "approve" | "reject" | "cancel";
export type BusyOp = { action: BusyAction; since: number };

const STAGES = [
  { at: 0, label: "Reading the manuscript" },
  { at: 22, label: "Splitting it into chapters" },
  { at: 48, label: "Uploading chapter images" },
  { at: 70, label: "Creating the numbered copies" },
  { at: 86, label: "Opening the book to readers" },
];

/** Looks determinate, never reaches the end until the call returns. */
function useStagedProgress(active: boolean, since: number) {
  const [pct, setPct] = useState(0);
  useEffect(() => {
    if (!active) return;
    const tick = () =>
      setPct(92 * (1 - Math.exp(-(Date.now() - since) / 24000)));
    tick();
    const id = setInterval(tick, 300);
    return () => clearInterval(id);
  }, [active, since]);
  const stage = [...STAGES].reverse().find((s) => pct >= s.at) ?? STAGES[0];
  return { pct, label: stage.label };
}

export function ProcessingProgress({ since }: { since: number }) {
  const { pct, label } = useStagedProgress(true, since);
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col gap-3 rounded-[12px] border border-sky/30 bg-sky-soft/60 p-4"
    >
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-sm font-semibold text-ink">
          Processing the manuscript
        </p>
        <p className="text-xs tabular-nums text-ink-2">{label}</p>
      </div>
      <div
        role="progressbar"
        aria-label="Processing the manuscript"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={label}
        className="h-1.5 overflow-hidden rounded-full bg-sky/20"
      >
        <motion.div
          className="h-full origin-left rounded-full bg-sky"
          style={{ width: "100%" }}
          animate={{ scaleX: pct / 100 }}
          transition={{ duration: 0.3, ease: "linear" }}
        />
      </div>
      <p className="text-xs text-ink-2">
        This can take a minute. You can keep working: pick another ticket and
        come back.
      </p>
    </div>
  );
}

export type DecisionPanelProps = {
  draft: DecisionDraft;
  setDraft: (patch: Partial<DecisionDraft>) => void;
  busy: BusyOp | null;
  /** Another approval is running on the server for this ticket (status "processing"). */
  serverProcessing?: boolean;
  /** Approving this ticket takes long (new book): show staged progress. */
  longApproval?: boolean;
  /** Fields above the feedback (wallet ID). */
  before?: React.ReactNode;
  /** Fields between feedback and buttons (reject permanently). */
  after?: React.ReactNode;
  approveLabel?: string;
  rejectLabel?: string;
  /** Return false to stop (the caller shows its own field errors). */
  onApprove: () => void;
  onReject: () => void;
  error?: string | null;
  /** Extra note under the buttons. */
  note?: React.ReactNode;
};

/** The admin's decision: feedback, Reject, Approve. Pending tickets only. */
export function DecisionPanel({
  draft,
  setDraft,
  busy,
  serverProcessing,
  longApproval,
  before,
  after,
  approveLabel = "Approve",
  rejectLabel = "Reject",
  onApprove,
  onReject,
  error,
  note,
}: DecisionPanelProps) {
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const working = !!busy;

  useEffect(() => {
    if (draft.feedback.trim()) setFeedbackError(null);
  }, [draft.feedback]);

  if (serverProcessing && !working) {
    return (
      <Callout tone="info" title="This ticket is being processed" role="status">
        An approval is running. The ticket moves to Reviewed when it finishes.
      </Callout>
    );
  }

  const reject = () => {
    if (!draft.feedback.trim()) {
      setFeedbackError("Say why you are rejecting, so the author can fix it.");
      area.current?.focus();
      return;
    }
    onReject();
  };

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        onApprove();
      }}
      noValidate
    >
      {working && busy.action === "approve" && longApproval && (
        <ProcessingProgress since={busy.since} />
      )}
      {before}
      <Field
        label="Feedback for the author" 
        labelAction={
          <span className="text-xs text-ink-3">
            Required to reject.
          </span>
        }
        error={feedbackError ?? undefined}
      >
        <Textarea
          ref={area}
          rows={2}
          className="max-h-28 min-h-[3.5rem]"
          value={draft.feedback}
          readOnly={working}
          onChange={(e) => setDraft({ feedback: e.target.value })}
          placeholder="What you decided, and why"
          maxLength={1000}
        />
      </Field>
      {error && (
        <Callout tone="stamp" role="alert">
          {error}
        </Callout>
      )}
      <div
        className={cn(
          "flex flex-col gap-3",
          after ? "sm:flex-row sm:items-center sm:justify-between" : "",
        )}
      >
        {after}
        <div className="flex flex-col-reverse gap-2 sm:ml-auto sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="danger"
            onClick={reject}
            loading={working && busy.action === "reject"}
            loadingText="Rejecting…"
            disabled={working && busy.action !== "reject"}
          >
            {rejectLabel}
          </Button>
          <Button
            type="submit"
            loading={working && busy.action === "approve"}
            loadingText={longApproval ? "Processing…" : "Approving…"}
            disabled={working && busy.action !== "approve"}
          >
            {approveLabel}
          </Button>
        </div>
      </div>
      {note}
    </form>
  );
}
