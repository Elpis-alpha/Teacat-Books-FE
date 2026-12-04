"use client";
import { DotsThreeIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, CopyMarks, IconButton, Sheet } from "@/source/components/ui";
import { cn } from "@/source/lib/cn";
import { formatDueDate, formatPrice } from "@/source/lib/format";
import { LoanDesk } from "./LoanDesk";
import type { LoanDesk as Desk } from "./useLoanDesk";

/**
 * Below lg the loan desk also has a floating bar (above the tab bar on phones):
 * what is available, one button for the best next step, and "More" for the full
 * desk. On tablets the full desk sits below the fold, so the bar keeps the
 * primary action in view.
 */
export function MobileLoanBar({ desk }: { desk: Desk }) {
  const [open, setOpen] = useState(false);
  const { state } = desk;

  // On tablets the full desk is on the page; step aside while it is in view.
  const [deskInView, setDeskInView] = useState(false);
  useEffect(() => {
    const el = document.getElementById("loan-desk");
    if (!el || typeof IntersectionObserver === "undefined") return;
    // Hide as soon as the desk's top edge rises above the bar (about 104 px from
    // the bottom, tab bar included), so the bar never covers the desk itself.
    const io = new IntersectionObserver(([e]) => setDeskInView(e.isIntersecting), {
      threshold: 0,
      rootMargin: "0px 0px -104px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  let summary: React.ReactNode;
  let action: React.ReactNode = null;

  if (state.kind === "borrowed") {
    summary = (
      <p className="text-sm text-ink-2">
        <span className="block font-semibold text-ink">On loan to you</span>
        <span className={state.overdue ? "text-stamp" : undefined}>
          {state.overdue ? "Overdue" : `Due back ${formatDueDate(state.loan.dueAt)}`}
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
        short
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
      {/* The page reserves the bar's height through --loanbar-h (globals.css). */}
      <div
        data-loan-bar
        inert={deskInView}
        className={cn(
          "fixed inset-x-0 z-30 px-3 pb-2 transition-[opacity,translate] duration-(--dur-2) ease-out md:px-(--gutter) md:pb-4 lg:hidden",
          deskInView && "pointer-events-none translate-y-4 opacity-0",
        )}
        style={{ bottom: "calc(var(--tabbar-h) + env(safe-area-inset-bottom))" }}
      >
        <div
          role="region"
          aria-label="Loan desk"
          className="surface-float mx-auto flex min-h-16 max-w-2xl items-center gap-3 rounded-card py-2.5 pl-4 pr-2"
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
