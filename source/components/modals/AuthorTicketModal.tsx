"use client";
import { useCallback, useEffect, useState } from "react";
import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import {
  Button,
  DataList,
  ErrorState,
  ModalShell,
  Skeleton,
  StatusBadge,
  TextSkeleton,
  useModalSlot,
} from "@/source/components/ui";
import { formatDate, formatDateTime } from "@/source/lib/format";
import { useAppSelector } from "@/source/store/hooks";
import type { AuthorTicket } from "@/source/types/states";

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; ticket: AuthorTicket & { ticketNumber?: number } };

/** Read-only view of the reader's current author ticket. */
export default function AuthorTicketModal() {
  const { close } = useModalSlot();
  const profileWallet = useAppSelector((s) => s.user.data?.author?.wallet);
  const [state, setState] = useState<State>({ status: "loading" });

  const load = useCallback(async () => {
    setState({ status: "loading" });
    const res = await getApiJson<{ ticket: AuthorTicket }>(routes.ticket.author.myTicket);
    if (res.error || !res.ticket) {
      return setState({ status: "error", message: res.errorMessage || "We could not load your application." });
    }
    setState({ status: "ready", ticket: res.ticket });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const t = state.status === "ready" ? state.ticket : null;
  const removal = t?.action === "remove-author";

  return (
    <ModalShell
      title={t ? (removal ? "Your request to stop publishing" : "Your author application") : "Your author application"}
      description={t?.createdAt ? `Sent ${formatDate(t.createdAt)}` : undefined}
      footer={
        <Button variant="secondary" onClick={close}>
          Close
        </Button>
      }
    >
      {state.status === "loading" && (
        <div aria-busy="true" className="flex flex-col gap-4">
          <span className="sr-only">Loading your application</span>
          <Skeleton className="h-6 w-24 rounded-full" />
          <TextSkeleton lines={4} />
        </div>
      )}
      {state.status === "error" && <ErrorState compact title="We could not load your application." description={state.message} onRetry={load} />}
      {t && (
        <div className="flex flex-col gap-5">
          <DataList
            items={[
              { label: "Type", value: removal ? "Stop publishing" : "Become an author" },
              { label: "Status", value: <StatusBadge status={t.status} size="md" /> },
              { label: "Submitted", value: formatDateTime(t.createdAt) },
              { label: "Wallet", value: <span className="break-all font-mono text-sm">{t.wallet || profileWallet}</span>, hidden: !(t.wallet || profileWallet) },
              { label: "Reviewed", value: t.dateReviewed ? formatDateTime(t.dateReviewed) : "", hidden: !t.dateReviewed },
            ]}
          />
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-semibold text-ink">Your message</p>
            <p className="whitespace-pre-wrap rounded-control bg-paper-sunk px-4 py-3 font-reading text-read text-ink">
              {t.messageForReviewer || "No message."}
            </p>
          </div>
          {t.reviewerFeedback && (
            <div className="flex flex-col gap-1.5">
              <p className="text-sm font-semibold text-ink">Reviewer feedback</p>
              <p className="whitespace-pre-wrap rounded-control border border-line px-4 py-3 font-reading text-read text-ink">
                {t.reviewerFeedback}
              </p>
            </div>
          )}
        </div>
      )}
    </ModalShell>
  );
}
