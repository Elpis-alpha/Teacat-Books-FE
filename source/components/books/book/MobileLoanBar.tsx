"use client";
import { DotsThreeIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useState } from "react";
import { Button, CopyMarks, IconButton, Sheet } from "@/source/components/ui";
import { formatPrice, formatShortDate } from "@/source/lib/format";
import { LoanDesk } from "./LoanDesk";
import type { LoanDesk as Desk } from "./useLoanDesk";

/**
 * Below md the loan desk becomes a floating bar above the tab bar: what is
 * available, one button for the best next step, and "More" for the full desk.
 */
export function MobileLoanBar({ desk }: { desk: Desk }) {
  const [open, setOpen] = useState(false);
  const { state } = desk;

  let summary: React.ReactNode;
  let action: React.ReactNode = null;

  if (state.kind === "borrowed") {
    summary = (
      <p className="text-sm text-ink-2">
        <span className="block font-semibold text-ink">On loan to you</span>
        <span className={state.overdue ? "text-stamp" : undefined}>
          {state.overdue ? "Overdue" : `Due back ${formatShortDate(state.loan.dueAt)}`}
        </span>
      </p>
    );
    action = (
      <Button asChild size="md">
        <Link href={desk.readHref}>{desk.readLabel}</Link>
      </Button>
    );
  } else if (state.kind === "bought") {
    summary = (
      <p className="text-sm text-ink-2">
        <span className="block font-semibold text-ink">In your library</span>
        Yours to keep
      </p>
    );
    action = (
      <Button asChild size="md">
        <Link href={desk.readHref}>{desk.readLabel}</Link>
      </Button>
    );
  } else if (state.kind === "returned") {
    summary = <p className="text-sm font-semibold text-ink">Returned. Thank you.</p>;
  } else {
    summary = (
      <CopyMarks
        total={desk.totalCopies}
        available={desk.availableCopies}
        size="sm"
        stacked
        nextDueBack={desk.nextDueBack}
      />
    );
    if (state.block === null) {
      action = (
        <Button size="md" onClick={desk.openBorrow}>
          Borrow a copy
        </Button>
      );
    } else if (state.block !== "withdrawn") {
      action = (
        <Button size="md" variant="buy" onClick={desk.openBuy}>
          Buy for {formatPrice(desk.price)}
        </Button>
      );
    }
  }

  return (
    <>
      {/* Reserves the bar's height at the end of the page. */}
      <div aria-hidden className="h-24 md:hidden" />
      <div
        className="fixed inset-x-0 z-30 px-3 pb-2 md:hidden"
        style={{ bottom: "calc(var(--tabbar-h) + env(safe-area-inset-bottom))" }}
      >
        <div
          role="region"
          aria-label="Loan desk"
          className="surface-float flex min-h-16 items-center gap-3 rounded-card py-2.5 pl-4 pr-2"
        >
          <div className="min-w-0 flex-1">{summary}</div>
          {action}
          <IconButton
            label="Loan desk details"
            icon={<DotsThreeIcon weight="bold" />}
            variant="ghost"
            size="lg"
            tooltip={false}
            onClick={() => setOpen(true)}
          />
        </div>
      </div>
      <Sheet open={open} onOpenChange={setOpen} side="bottom" title="Loan desk">
        <LoanDesk
          desk={{
            ...desk,
            // Dialogs open on their own, not stacked over the sheet.
            openBorrow: () => {
              setOpen(false);
              desk.openBorrow();
            },
            openBuy: () => {
              setOpen(false);
              desk.openBuy();
            },
          }}
          bare
        />
      </Sheet>
    </>
  );
}

export default MobileLoanBar;
