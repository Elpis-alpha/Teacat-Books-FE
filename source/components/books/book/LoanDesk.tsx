"use client";
import {
  BookOpenTextIcon,
  DownloadSimpleIcon,
  ShoppingBagIcon,
} from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import {
  Badge,
  Button,
  Callout,
  ConfirmDialog,
  CopyMarks,
  LoanMeter,
  LoanSlip,
} from "@/source/components/ui";
import { chapterProgress } from "@/source/lib/chapterTitle";
import { cn } from "@/source/lib/cn";
import { copyNo, formatDate, formatDueDate, formatPrice, loanState } from "@/source/lib/format";
import { fade } from "@/source/lib/motion";
import type { LoanDesk as Desk } from "./useLoanDesk";

const Rule = () => <hr className="my-5 border-0 border-t border-line" />;

function Helper({ children, tone = "muted", className }: { children: React.ReactNode; tone?: "muted" | "stamp"; className?: string }) {
  return (
    <p className={cn("mt-2 text-sm text-pretty", tone === "stamp" ? "text-stamp" : "text-ink-3", className)}>
      {children}
    </p>
  );
}

function progressLine(desk: Desk) {
  const p = desk.progress;
  if (!p || !p.currentChapter) return null;
  if (p.percentComplete >= 100) return "Finished";
  return chapterProgress(p.chapterTitle, p.percentComplete);
}

function ReadButton({ desk }: { desk: Desk }) {
  const line = progressLine(desk);
  return (
    <>
      <Button asChild size="lg" block leftIcon={<BookOpenTextIcon />}>
        <Link href={desk.readHref}>{desk.readLabel}</Link>
      </Button>
      {line && <Helper>{line}</Helper>}
    </>
  );
}

function BuyBlock({ desk, emphasis = false, helper }: { desk: Desk; emphasis?: boolean; helper?: string }) {
  return (
    <div>
      <Button
        variant="buy"
        size={emphasis ? "lg" : "md"}
        block
        leftIcon={<ShoppingBagIcon />}
        onClick={desk.openBuy}
      >
        Buy for {formatPrice(desk.price)}
      </Button>
      <Helper>{helper ?? "Yours to keep, with an EPUB download."}</Helper>
    </div>
  );
}

function OpenDesk({ desk, block }: { desk: Desk; block: Extract<Desk["state"], { kind: "open" }>["block"] }) {
  const allOut = block === "all-out" || (block !== null && desk.availableCopies <= 0);

  if (block === "withdrawn") {
    return (
      <Callout tone="tea">This book was withdrawn by its author. It can no longer be borrowed or bought.</Callout>
    );
  }

  return (
    <>
      <CopyMarks
        total={desk.totalCopies}
        available={desk.availableCopies}
        size="md"
        nextDueBack={desk.nextDueBack}
        className="mb-5"
      />

      {(block === "other-loan" || block === "all-out") && desk.otherLoan && (
        <Callout tone="tea" className="mb-4">
          You have “{desk.otherLoan.title}” on loan. Return it to borrow another.{" "}
          <Link href="/my-books" className="font-semibold text-leaf underline underline-offset-4">
            Go to My books
          </Link>
        </Callout>
      )}
      {(block === "cooldown" || block === "all-out") && desk.cooldownEndsAt && (
        <Callout tone="tea" className="mb-4">
          You can borrow again on {formatDate(desk.cooldownEndsAt)}.
        </Callout>
      )}

      {block === "no-copies" ? (
        <Helper className="mt-0">This book has no copies to lend. You can still buy it.</Helper>
      ) : allOut && block === "all-out" ? (
        <div>
          <Button size="lg" block disabled variant="secondary">
            All copies are out
          </Button>
          <Helper>
            {desk.nextDueBack ? `Next one is due back ${formatDueDate(desk.nextDueBack)}. ` : ""}
            <a href="#copies" className="font-semibold text-leaf underline underline-offset-4">
              See who has them
            </a>
          </Helper>
        </div>
      ) : (
        <div>
          <Button size="lg" block onClick={desk.openBorrow} disabled={block !== null}>
            Borrow a copy
          </Button>
          <Helper>Free for 14 days. It returns itself on the due date.</Helper>
        </div>
      )}

      <Rule />
      <BuyBlock desk={desk} emphasis={block === "all-out" || block === "no-copies"} />
    </>
  );
}

function BorrowedDesk({ desk, state }: { desk: Desk; state: Extract<Desk["state"], { kind: "borrowed" }> }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { loan, overdue } = state;
  return (
    <>
      <LoanSlip
        size="sm"
        tilted={false}
        copyNumber={loan.copyNumber}
        totalCopies={desk.totalCopies}
        borrowedAt={loan.borrowedAt}
        dueAt={loan.dueAt}
        state={overdue ? "overdue" : loanState(loan.dueAt)}
        className="max-w-none"
      />
      <LoanMeter borrowedAt={loan.borrowedAt} dueAt={loan.dueAt} className="mb-5 mt-4" />
      <ReadButton desk={desk} />
      <div className="mt-3">
        <Button
          variant="secondary"
          block
          disabled={overdue}
          onClick={() => setConfirmOpen(true)}
        >
          Return this copy
        </Button>
        {overdue && <Helper tone="stamp">This loan is overdue and will be collected automatically.</Helper>}
      </div>
      <Rule />
      <BuyBlock desk={desk} helper="Keep it for good, with an EPUB download. Your place is kept." />
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        tone="primary"
        title={`Return copy No. ${copyNo(loan.copyNumber)}?`}
        description={`“${desk.title}” goes back on the shelf for the next reader, and you lose access unless you buy the book.`}
        confirmLabel="Return this copy"
        cancelLabel="Keep reading"
        loadingLabel="Returning…"
        onConfirm={desk.returnCopy}
      />
    </>
  );
}

function BoughtDesk({ desk, since }: { desk: Desk; since: string }) {
  return (
    <>
      <Badge tone="leaf" className="mb-5">
        In your library since {formatDate(since)}
      </Badge>
      {desk.withdrawn && (
        <Callout tone="tea" className="mb-5">
          This book was withdrawn by its author. You can still read your copy.
        </Callout>
      )}
      <ReadButton desk={desk} />
      {desk.epubURL && (
        <Button asChild variant="secondary" block className="mt-3" leftIcon={<DownloadSimpleIcon />}>
          <a href={desk.epubURL} download={desk.title} target="_blank" rel="noopener noreferrer">
            Download EPUB
          </a>
        </Button>
      )}
      {!desk.withdrawn && (
        <>
          <Rule />
          <CopyMarks total={desk.totalCopies} available={desk.availableCopies} size="sm" nextDueBack={desk.nextDueBack} />
          <Helper>Other readers borrow from these copies.</Helper>
        </>
      )}
    </>
  );
}

function ReturnedDesk({ desk, state }: { desk: Desk; state: Extract<Desk["state"], { kind: "returned" }> }) {
  return (
    <>
      <LoanSlip
        size="sm"
        tilted={false}
        copyNumber={state.loan.copyNumber}
        totalCopies={desk.totalCopies}
        borrowedAt={state.loan.borrowedAt}
        dueAt={state.loan.dueAt}
        returnedAt={state.returnedAt}
        state="returned"
        className="max-w-none"
      />
      <p className="mt-4 text-sm text-ink-2" role="status">
        Copy No. {copyNo(state.loan.copyNumber)} is back on the shelf. Thank you.
      </p>
    </>
  );
}

const headings: Record<Desk["state"]["kind"], string> = {
  open: "Loan desk",
  borrowed: "Your loan",
  bought: "Your copy",
  returned: "Returned",
};

/**
 * The loan desk card. `bare` drops the card chrome (inside the mobile sheet,
 * which has its own title).
 */
export function LoanDesk({ desk, bare = false, className }: { desk: Desk; bare?: boolean; className?: string }) {
  const { state } = desk;
  const body =
    state.kind === "open" ? (
      <OpenDesk desk={desk} block={state.block} />
    ) : state.kind === "borrowed" ? (
      <BorrowedDesk desk={desk} state={state} />
    ) : state.kind === "bought" ? (
      <BoughtDesk desk={desk} since={state.since} />
    ) : (
      <ReturnedDesk desk={desk} state={state} />
    );

  return (
    <section
      aria-labelledby={bare ? undefined : "loan-desk-title"}
      aria-label={bare ? headings[state.kind] : undefined}
      className={cn(!bare && "rounded-card border border-line bg-card p-5 md:p-6", className)}
    >
      {!bare && (
        <h2 id="loan-desk-title" className="mb-4 font-display text-h3 text-ink">
          {headings[state.kind]}
        </h2>
      )}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={state.kind} {...fade}>
          {body}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

export default LoanDesk;
