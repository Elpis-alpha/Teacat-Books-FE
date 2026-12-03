"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getApiJson, postApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import { Avatar, Callout, Checkbox, ConfirmDialog, Field, Input, StatusBadge } from "@/source/components/ui";
import { DecisionPanel } from "@/source/components/desk/b/DecisionPanel";
import { Block, CopyText, Note, Outcome } from "@/source/components/desk/b/parts";
import type { DetailContext, DetailParts } from "@/source/components/desk/b/TicketQueue";
import { HELIO_WALLETS_URL, personOf } from "@/source/components/desk/b/helpers";
import { formatDate } from "@/source/lib/format";
import type { AuthorTicketInterface } from "@/source/types/states";

export type ATicket = Omit<AuthorTicketInterface, "status"> & { status: AuthorTicketInterface["status"] | "processing" };

export const authorTicketType = (t: Pick<ATicket, "action">) => (t.action === "become-author" ? "Wants to publish" : "Wants to stop publishing");

type Profile = { createdAt?: string; bio?: string };
const profiles = new Map<string, Profile>();

/** Member-since and bio for the applicant, fetched once per person. */
function useProfile(id: string) {
  const [p, setP] = useState<Profile | undefined>(profiles.get(id));
  useEffect(() => {
    if (!id || profiles.has(id)) {
      setP(profiles.get(id));
      return;
    }
    let alive = true;
    getApiJson<{ user: Profile }>(routes.user.one(id)).then((res) => {
      if (res.error || !res.user) return;
      profiles.set(id, res.user);
      if (alive) setP(res.user);
    });
    return () => {
      alive = false;
    };
  }, [id]);
  return p;
}

function Header({ ticket, sheet }: { ticket: ATicket; sheet?: boolean }) {
  const person = personOf(ticket.author);
  const profile = useProfile(person.id);
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-ink-3">
        {sheet ? "Opened" : <span className="tabular-nums">Ticket #{ticket.ticketNumber}, opened</span>} {formatDate(ticket.createdAt)}
        {ticket.dateReviewed && ticket.status !== "pending" && ticket.status !== "processing" && `, reviewed ${formatDate(ticket.dateReviewed)}`}
      </p>
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-h3 text-ink">{authorTicketType(ticket)}</h2>
        <StatusBadge status={ticket.status} size="md" />
      </div>
      <div className="flex items-center gap-3">
        <Avatar src={person.avatar} name={person.name} size={44} />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">
            {person.id ? (
              <Link href={`/profile/${person.id}`} target="_blank" rel="noreferrer" className="underline decoration-line-strong underline-offset-4 hover:decoration-ink">
                {person.name}
              </Link>
            ) : (
              person.name
            )}
          </p>
          <p className="text-xs text-ink-3">{profile?.createdAt ? `Member since ${formatDate(profile.createdAt)}` : "Member since unknown"}</p>
        </div>
      </div>
    </div>
  );
}

function Footer({ ticket, ctx }: { ticket: ATicket; ctx: DetailContext<ATicket> }) {
  const [error, setError] = useState<string | null>(null);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [confirmForever, setConfirmForever] = useState(false);
  const become = ticket.action === "become-author";
  const { feedback, walletID, rejectForever } = ctx.draft;
  if (ticket.status !== "pending") return null;
  const working = !!ctx.busy;

  const send = (approve: boolean) =>
    ctx.run(
      ticket,
      approve ? "approve" : "reject",
      () =>
        postApiJson(routes.ticket.admin.reviewAuthor, {
          ticketID: ticket._id,
          reviewerFeedback: feedback.trim(),
          approveTicket: approve,
          walletHelioID: approve && become ? walletID.trim() : undefined,
          rejectForever: !approve && become && rejectForever ? true : undefined,
        }),
      {
        success: `Ticket #${ticket.ticketNumber} ${approve ? "approved" : "rejected"}`,
        patch: { status: approve ? "approved" : "rejected", reviewerFeedback: feedback.trim(), dateReviewed: new Date().toISOString() },
        failure: `We could not ${approve ? "approve" : "reject"} this ticket.`,
      },
    );

  const approve = async () => {
    setError(null);
    if (become) {
      const id = walletID.trim();
      if (!id) return setWalletError("Paste the Helio wallet ID for this author.");
      if (id.length !== 24) return setWalletError(`A Helio wallet ID has 24 characters. This one has ${id.length}.`);
    }
    setWalletError(null);
    setError(await send(true));
  };

  const reject = async () => {
    setError(null);
    if (become && rejectForever) return setConfirmForever(true);
    setError(await send(false));
  };

  return (
    <>
      <DecisionPanel
        draft={ctx.draft}
        setDraft={ctx.setDraft}
        busy={ctx.busy}
        onApprove={approve}
        onReject={reject}
        rejectLabel={become && rejectForever ? "Reject permanently" : "Reject"}
        error={error}
        before={
          become ? (
            <Field
              label="Helio wallet ID"
              error={walletError ?? undefined}
              hint={
                <>
                  Create it on the{" "}
                  <a href={HELIO_WALLETS_URL} target="_blank" rel="noreferrer" className="text-leaf underline underline-offset-4">
                    Helio wallets page
                  </a>
                  . The author is paid here.
                </>
              }
              count={{ value: walletID.trim().length, max: 24 }}
            >
              <Input
                value={walletID}
                readOnly={working}
                maxLength={40}
                autoComplete="off"
                spellCheck={false}
                inputSize="sm"
                onChange={(e) => {
                  ctx.setDraft({ walletID: e.target.value });
                  if (walletError) setWalletError(null);
                }}
              />
            </Field>
          ) : undefined
        }
        after={
          become ? (
            <Checkbox
              checked={rejectForever}
              disabled={working || !feedback.trim()}
              onCheckedChange={(v) => ctx.setDraft({ rejectForever: v })}
              label="Reject permanently"
              description={feedback.trim() ? "They cannot apply again." : "Add feedback to enable. They cannot apply again."}
            />
          ) : undefined
        }
        note={
          !become ? (
            <p className="text-xs text-ink-3">Approving ends their author status. Their books stay in the catalogue.</p>
          ) : undefined
        }
      />
      <ConfirmDialog
        open={confirmForever}
        onOpenChange={setConfirmForever}
        title="Reject this application permanently?"
        description={`${personOf(ticket.author).name} will not be able to apply to publish again. Your feedback is shown to them.`}
        confirmLabel="Reject permanently"
        loadingLabel="Rejecting…"
        onConfirm={async () => {
          const err = await send(false);
          if (err) throw new Error(err);
        }}
      />
    </>
  );
}

/** Master-detail content for one author ticket. */
export function authorTicketDetail(ticket: ATicket, ctx: DetailContext<ATicket>): DetailParts {
  const decided = ticket.status !== "pending" && ticket.status !== "processing";
  return {
    title: `Ticket #${ticket.ticketNumber}`,
    header: <Header ticket={ticket} sheet={ctx.layout === "sheet"} />,
    body: (
      <div className="flex flex-col gap-6">
        {decided && <Outcome status={ticket.status} feedback={ticket.reviewerFeedback} reviewedAt={ticket.dateReviewed} />}
        {ticket.action === "remove-author" && (
          <Callout tone="tea" title="Approving ends their author status">
            They can no longer upload books or ask for changes. Their books stay in the catalogue.
          </Callout>
        )}
        <Block title="Their message">
          <Note>{ticket.messageForReviewer}</Note>
        </Block>
        {ticket.action === "become-author" && (
          <Block title="Wallet address">
            {ticket.wallet ? <CopyText value={ticket.wallet} label="wallet address" /> : <p className="text-sm text-ink-3">No wallet address was provided.</p>}
          </Block>
        )}
      </div>
    ),
    footer: decided ? undefined : <Footer ticket={ticket} ctx={ctx} />,
  };
}
