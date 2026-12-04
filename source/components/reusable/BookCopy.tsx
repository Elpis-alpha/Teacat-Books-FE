"use client";
import { CheckIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { forwardRef } from "react";
import { Avatar, Tooltip } from "@/source/components/ui";
import { holderOf } from "@/source/components/books/book/utils";
import type { PageCopy } from "@/source/components/books/book/types";
import { cn } from "@/source/lib/cn";
import { copyNo, formatDueDate, formatShortDate } from "@/source/lib/format";

/**
 * A numbered copy as a small paper token ("No. 04"). Paper-toned like the
 * loan slip in both themes.
 *
 * - `CopyToken`: the token alone. As a radio (`role="radio"`) in the borrow
 *   dialog; inert in lists.
 * - `CopyCaption`: who holds it and when it is due back.
 */

export type CopyTokenProps = {
  copyNumber: number;
  /** "free" on the shelf, "out" on loan, "resting" just returned. */
  status: "free" | "out" | "resting";
  overdue?: boolean;
  /** Renders a radio button when set. */
  onSelect?: () => void;
  selected?: boolean;
  disabled?: boolean;
  tabIndex?: number;
  onKeyDown?: React.KeyboardEventHandler<HTMLButtonElement>;
  /** Accessible name for the radio (defaults to "Copy No. 04"). */
  label?: string;
  className?: string;
};

const face =
  "flex h-[84px] w-16 shrink-0 select-none flex-col items-center justify-center gap-0.5";

export const CopyToken = forwardRef<HTMLButtonElement, CopyTokenProps>(function CopyToken(
  { copyNumber, status, overdue, onSelect, selected, disabled, tabIndex, onKeyDown, label, className },
  ref,
) {
  const inner = (
    <>
      <span className="text-xs opacity-60">No.</span>
      <span className="stamp-text text-[22px] leading-none">{copyNo(copyNumber)}</span>
      {status === "out" && (
        <span
          className={cn(
            "stamp-text absolute bottom-1.5 text-[9px] leading-none",
            overdue ? "text-[var(--slip-stamp)]" : "opacity-55",
          )}
        >
          {overdue ? "Overdue" : "Out"}
        </span>
      )}
      {status === "resting" && <span className="stamp-text absolute bottom-1.5 text-[9px] leading-none opacity-55">Resting</span>}
      {selected && (
        <span className="absolute -right-2 -top-2 grid size-5 place-items-center rounded-full bg-leaf text-on-leaf shadow-rest">
          <CheckIcon size={12} weight="bold" />
        </span>
      )}
    </>
  );

  const surface = cn(
    face,
    "slip",
    status !== "free" && "border-dashed shadow-none opacity-70",
    status === "out" && overdue && "border-[var(--slip-stamp)]",
  );

  if (!onSelect) {
    return (
      <span aria-hidden className={cn(surface, className)}>
        {inner}
      </span>
    );
  }

  return (
    <button
      ref={ref}
      type="button"
      role="radio"
      aria-checked={!!selected}
      aria-label={label ?? `Copy No. ${copyNo(copyNumber)}`}
      aria-disabled={disabled || undefined}
      tabIndex={tabIndex}
      onKeyDown={onKeyDown}
      onClick={() => !disabled && onSelect()}
      className={cn(
        surface,
        "outline-offset-3 transition-[transform,box-shadow,border-color] duration-(--dur-1) ease-out",
        !disabled && "cursor-pointer hover:-translate-y-0.5 hover:shadow-lift",
        selected && "-translate-y-0.5 border-leaf shadow-lift ring-2 ring-leaf ring-offset-2 ring-offset-raised hover:-translate-y-0.5",
        disabled && "cursor-not-allowed",
        className,
      )}
    >
      {inner}
    </button>
  );
});

/** Holder and due date under an out-on-loan copy, or "On the shelf". */
export function CopyCaption({ copy, now, linkHolder = true }: { copy: PageCopy; now?: number; linkHolder?: boolean }) {
  const holder = holderOf(copy);
  if (!holder) {
    const release = copy.cooldownUntil ? new Date(copy.cooldownUntil) : null;
    const dated = !!release && !Number.isNaN(release.getTime());
    return (
      <span className="text-xs text-leaf">
        {copy.cooldownReleaseDate || copy.cooldownUntil
          ? dated
            ? `Back on the shelf ${formatShortDate(release)}`
            : "Back on the shelf soon"
          : "On the shelf"}
      </span>
    );
  }
  const due = copy.holdEndDate ? new Date(copy.holdEndDate) : null;
  const overdue = !!due && now !== undefined && due.getTime() <= now;
  return (
    <span className="flex min-w-0 flex-col items-center gap-0.5 text-center text-xs">
      {holder.kind === "public" ? (
        linkHolder ? (
          <Link
            href={`/profile/${holder.id}`}
            className="inline-flex max-w-full items-center gap-1 truncate font-medium text-ink hover:underline"
          >
            <Avatar src={holder.avatar} name={holder.name} size={16} />
            <span className="truncate">{holder.name}</span>
          </Link>
        ) : (
          <span className="max-w-full truncate font-medium text-ink">{holder.name}</span>
        )
      ) : (
        <span className="text-ink-2">A reader</span>
      )}
      {due && (
        <span className={cn("tabular-nums", overdue ? "font-semibold text-stamp" : "text-ink-3")}>
          {overdue ? "overdue" : `due back ${formatDueDate(due)}`}
        </span>
      )}
    </span>
  );
}

/** A copy with its caption, for read-only lists. */
export default function BookCopy({ copy, now }: { copy: PageCopy; now?: number }) {
  const out = !!copy.holder;
  const due = copy.holdEndDate ? new Date(copy.holdEndDate).getTime() : null;
  const overdue = out && due !== null && now !== undefined && due <= now;
  const status = out ? "out" : copy.cooldownReleaseDate || copy.cooldownUntil ? "resting" : "free";
  const token = <CopyToken copyNumber={copy.copyNumber} status={status} overdue={overdue} />;
  return (
    <div className="flex w-24 flex-col items-center gap-2">
      {status === "resting" ? (
        <Tooltip content="Resting after its last loan">
          <span tabIndex={0} className="rounded-slip">
            {token}
          </span>
        </Tooltip>
      ) : (
        token
      )}
      <CopyCaption copy={copy} now={now} />
    </div>
  );
}
