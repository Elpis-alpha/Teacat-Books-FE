"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { postApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import { Book, Button, ConfirmDialog, Callout, DataList, StatusBadge, Tag, useConfirm } from "@/source/components/ui";
import { DecisionPanel } from "@/source/components/desk/b/DecisionPanel";
import { Enlargeable, FileRow, Panes } from "@/source/components/desk/b/Panes";
import { Block, Note, Outcome } from "@/source/components/desk/b/parts";
import type { DetailContext, DetailParts } from "@/source/components/desk/b/TicketQueue";
import { DiffText, diffWords } from "@/source/components/desk/b/WordDiff";
import { type BTicket, bookTicketSubject, bookTicketType, personOf } from "@/source/components/desk/b/helpers";
import { useUser } from "@/source/lib/auth";
import { formatDate, formatPrice, pluralize } from "@/source/lib/format";
import { cloudinaryUrl } from "@/source/lib/image";

type Viewer = "author" | "admin";

function Header({ ticket, viewer, sheet }: { ticket: BTicket; viewer: Viewer; sheet?: boolean }) {
  const { user } = useUser();
  const person = personOf(ticket.author, user as never);
  const subject = bookTicketSubject(ticket);
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-ink-3">
        {sheet ? "Opened" : <span className="tabular-nums">Ticket #{ticket.ticketNumber}, opened</span>} {formatDate(ticket.createdAt)}
        {ticket.dateReviewed && ticket.status !== "pending" && ticket.status !== "processing" && `, reviewed ${formatDate(ticket.dateReviewed)}`}
      </p>
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-h3 text-ink">{bookTicketType(ticket)}</h2>
        <StatusBadge status={ticket.status} size="md" />
      </div>
      <p className="text-sm text-ink-2">
        {ticket.bookID ? (
          <Link href={`/book/${ticket.bookID}`} target="_blank" rel="noreferrer" className="font-reading text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
            {subject}
          </Link>
        ) : (
          <span className="font-reading text-ink">{subject}</span>
        )}
        {viewer === "admin" && (
          <>
            {" by "}
            {person.id ? (
              <Link href={`/profile/${person.id}`} target="_blank" rel="noreferrer" className="text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
                {person.name}
              </Link>
            ) : (
              person.name
            )}
          </>
        )}
      </p>
    </div>
  );
}

function TextChange({ before, after, prose }: { before?: string; after?: string; prose?: boolean }) {
  const d = useMemo(() => diffWords(before ?? "", after ?? ""), [before, after]);
  return (
    <Panes
      stack
      before={before ? <DiffText segments={d.before} side="before" prose={prose} /> : <p className="text-sm text-ink-3">Empty</p>}
      after={after ? <DiffText segments={d.after} side="after" prose={prose} /> : <p className="text-sm text-ink-3">Empty</p>}
    />
  );
}

function NewBookPreview({ ticket }: { ticket: BTicket }) {
  const nb = ticket.newBook;
  const { user } = useUser();
  if (!nb) return <p className="text-sm text-ink-3">The submitted details are missing.</p>;
  const person = personOf(ticket.author, user as never);
  const tags = (nb as unknown as { tags?: { title: string; slug: string }[] }).tags ?? [];
  return (
    <div className="flex flex-col gap-5">
      <img
        src={cloudinaryUrl(nb.coverImage, { w: 1000, ar: "16:9" })}
        alt="Banner image preview"
        className="aspect-video w-full rounded-[12px] bg-paper-sunk object-cover"
        loading="lazy"
      />
      <div className="flex flex-col gap-5 sm:flex-row">
        <Book src={nb.mainImage} title={nb.title} author={person.name} size="md" tilt={false} className="shrink-0 self-start" />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div>
            <p className="font-display text-h3 text-ink">{nb.title}</p>
            <p className="text-sm text-ink-2">by {person.name}</p>
          </div>
          <p className="measure-read whitespace-pre-wrap font-reading text-sm leading-relaxed text-ink-2">{nb.description}</p>
        </div>
      </div>
      <DataList
        layout="grid"
        columns={2}
        items={[
          { label: "Price", value: formatPrice(nb.price) },
          { label: "Copies readers can borrow", value: nb.borrowableCopies },
          { label: "AI training", value: nb.allowsLLM ? "Allowed" : "Not allowed" },
          {
            label: "Shelves",
            value: tags.length ? (
              <span className="flex flex-wrap gap-1.5">
                {tags.map((t) => (
                  <Tag key={t.slug} title={t.title} slug={t.slug} href={null} size="sm" />
                ))}
              </span>
            ) : (
              <span className="text-ink-3">None chosen</span>
            ),
          },
        ]}
      />
      <FileRow name="Manuscript" href={nb.epubURL} />
    </div>
  );
}

function Change({ ticket }: { ticket: BTicket }) {
  switch (ticket.action) {
    case "update-meta":
      return (
        <TextChange
          before={ticket.updateMeta?.oldText}
          after={ticket.updateMeta?.newText}
          prose={ticket.updateMeta?.textType === "description"}
        />
      );
    case "update-image": {
      const kind = ticket.updateImage?.imageType === "cover" ? "cover" : "main";
      const what = kind === "main" ? "cover image" : "banner image";
      return (
        <Panes
          before={<Enlargeable src={ticket.updateImage?.oldImageURL} kind={kind} title={`Current ${what}`} alt={`Current ${what}`} />}
          after={<Enlargeable src={ticket.updateImage?.newImageURL} kind={kind} title={`New ${what}`} alt={`New ${what}`} />}
          beforeLabel="Current"
          afterLabel="Requested"
        />
      );
    }
    case "update-text":
      return (
        <Panes
          stack
          beforeLabel="Current manuscript"
          afterLabel="New manuscript"
          before={<FileRow name="Current manuscript.epub" href={ticket.updateText?.oldEpubURL} />}
          after={<FileRow name="New manuscript.epub" href={ticket.updateText?.newEpubURL} />}
        />
      );
    case "update-tags": {
      const before = ticket.updateTags?.oldTags ?? [];
      const after = ticket.updateTags?.newTags ?? [];
      const b = new Set(before.map((t) => t.slug));
      const a = new Set(after.map((t) => t.slug));
      return (
        <div className="flex flex-col gap-3">
          <Panes
            before={<TagChips tags={before} other={a} tone="before" />}
            after={<TagChips tags={after} other={b} tone="after" />}
            beforeLabel="Current shelves"
            afterLabel="Requested shelves"
          />
          <p className="text-xs text-ink-3">
            {pluralize(after.filter((t) => !b.has(t.slug)).length, "shelf added", "shelves added")},{" "}
            {pluralize(before.filter((t) => !a.has(t.slug)).length, "shelf removed", "shelves removed")}.
          </p>
        </div>
      );
    }
    case "new-book":
      return <NewBookPreview ticket={ticket} />;
    case "delete-book":
      if (ticket.status === "approved")
        return (
          <Callout tone="info" title="This book was withdrawn from the library">
            It left the catalogue, search and the home page. Readers who bought it kept it in their library.
          </Callout>
        );
      if (ticket.status === "rejected" || ticket.status === "cancelled")
        return (
          <Callout tone="info" title="This book stays in the library">
            The removal was not carried out.
          </Callout>
        );
      return (
        <Callout tone="stamp" title="Approving removes this book from the library">
          The book is withdrawn: it leaves the catalogue, search and the home page, and nobody can borrow or buy it. Readers who already bought it keep it in their library and can still read it.
        </Callout>
      );
    default:
      return <p className="text-sm text-ink-3">This request type is not recognised.</p>;
  }
}

function TagChips({ tags, other, tone }: { tags: { title: string; slug: string }[]; other: Set<string>; tone: "before" | "after" }) {
  if (!tags.length) return <p className="text-sm text-ink-3">No shelves</p>;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {tags.map((t) => {
        const changed = !other.has(t.slug);
        return (
          <li
            key={t.slug}
            className={
              "rounded-full border px-2.5 py-0.5 text-xs " +
              (changed && tone === "before"
                ? "border-stamp/30 bg-stamp-soft text-stamp line-through"
                : changed
                  ? "border-leaf/30 bg-leaf-soft text-leaf"
                  : "border-line bg-card text-ink-2")
            }
          >
            {changed && <span className="sr-only">{tone === "before" ? "Removed: " : "Added: "}</span>}
            {t.title}
          </li>
        );
      })}
    </ul>
  );
}

function AuthorFooter({ ticket, ctx }: { ticket: BTicket; ctx: DetailContext<BTicket> }) {
  const [open, setOpen] = useState(false);
  if (ticket.status !== "pending") {
    return ticket.status === "processing" ? (
      <p className="text-sm text-ink-2">This request is being processed and can no longer be cancelled.</p>
    ) : null;
  }
  return (
    <div className="flex items-center justify-between gap-4">
      <p className="text-sm text-ink-2">Waiting for a librarian to review it.</p>
      <Button variant="secondary" onClick={() => setOpen(true)} disabled={!!ctx.busy}>
        Cancel request
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Cancel ticket #${ticket.ticketNumber}?`}
        description="The request is withdrawn and reviewers will no longer see it. You can make the change again later."
        confirmLabel="Cancel request"
        cancelLabel="Keep request"
        loadingLabel="Cancelling…"
        onConfirm={async () => {
          const err = await ctx.run(ticket, "cancel", () => postApiJson(routes.ticket.book.cancel, { ticketID: ticket._id }), {
            success: `Ticket #${ticket.ticketNumber} cancelled`,
            patch: { status: "cancelled", dateReviewed: new Date().toISOString() },
            failure: "We could not cancel this request.",
          });
          if (err) throw new Error(err);
        }}
      />
    </div>
  );
}

function AdminFooter({ ticket, ctx }: { ticket: BTicket; ctx: DetailContext<BTicket> }) {
  const confirm = useConfirm();
  const [error, setError] = useState<string | null>(null);
  if (ticket.status !== "pending" && ticket.status !== "processing") return null;
  const feedback = ctx.draft.feedback.trim();

  const decide = async (approve: boolean) => {
    setError(null);
    if (approve && ticket.action === "delete-book") {
      const ok = await confirm({
        title: "Approve and remove this book?",
        description: `“${bookTicketSubject(ticket)}” leaves the catalogue and nobody can borrow or buy it. Readers who bought it keep their copy.`,
        confirmLabel: "Approve removal",
      });
      if (!ok) return;
    }
    const err = await ctx.run(
      ticket,
      approve ? "approve" : "reject",
      () => postApiJson(routes.ticket.admin.reviewBook, { ticketID: ticket._id, reviewerFeedback: feedback, approveTicket: approve }),
      {
        success: `Ticket #${ticket.ticketNumber} ${approve ? "approved" : "rejected"}`,
        patch: { status: approve ? "approved" : "rejected", reviewerFeedback: feedback, dateReviewed: new Date().toISOString() },
        showProcessing: true,
        failure: `We could not ${approve ? "approve" : "reject"} this ticket.`,
      },
    );
    setError(err);
  };

  return (
    <DecisionPanel
      draft={ctx.draft}
      setDraft={ctx.setDraft}
      busy={ctx.busy}
      serverProcessing={ticket.status === "processing"}
      longApproval={ticket.action === "new-book" || ticket.action === "update-text"}
      approveLabel={ticket.action === "delete-book" ? "Approve removal" : "Approve"}
      onApprove={() => decide(true)}
      onReject={() => decide(false)}
      error={error}
    />
  );
}

/** Master-detail content for one book ticket. */
export function bookTicketDetail(ticket: BTicket, ctx: DetailContext<BTicket>, viewer: Viewer): DetailParts {
  const decided = ticket.status !== "pending" && ticket.status !== "processing";
  return {
    title: `Ticket #${ticket.ticketNumber}`,
    header: <Header ticket={ticket} viewer={viewer} sheet={ctx.layout === "sheet"} />,
    body: (
      <div className="flex flex-col gap-6">
        {decided && <Outcome status={ticket.status} feedback={ticket.reviewerFeedback} reviewedAt={ticket.dateReviewed} mine={viewer === "author"} />}
        <Block title="Requested change">
          <Change ticket={ticket} />
        </Block>
        <Block title={viewer === "author" ? "Your note to the reviewer" : "Note from the author"}>
          <Note>{ticket.messageForReviewer}</Note>
        </Block>
      </div>
    ),
    footer: decided ? undefined : viewer === "admin" ? <AdminFooter ticket={ticket} ctx={ctx} /> : <AuthorFooter ticket={ticket} ctx={ctx} />,
  };
}

