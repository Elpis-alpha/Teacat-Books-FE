"use client";
import { PencilSimpleLineIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { Avatar, Button, Skeleton } from "@/source/components/ui";
import { formatNumber } from "@/source/lib/format";
import type { MeResponse } from "./types";

type Props = {
  name: string;
  avatar?: string;
  /** From get-me; null while loading. */
  me: MeResponse | null;
  loading: boolean;
  /** 0 or 1; undefined while the loan is loading. */
  onLoan?: number;
};

const MONTH_YEAR = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric" });

/**
 * The reader's library card: ruled lines like an index card, the name and
 * member-since date, and the three numbers from get-me. A stat the API did
 * not send is left out.
 */
export function LibraryCard({ name, avatar, me, loading, onLoan }: Props) {
  const since = me?.user?.createdAt ? MONTH_YEAR.format(new Date(me.user.createdAt)) : null;
  const stats = [
    { label: "On loan", value: onLoan },
    { label: "In your library", value: me?.stats?.bought },
    { label: "Borrowed all time", value: me?.stats?.borrowed },
  ].filter((s) => loading || typeof s.value === "number");

  return (
    <section
      aria-label="Your library card"
      className="relative overflow-hidden rounded-card border border-line bg-card shadow-rest"
    >
      {/* ruled lines: decorative, behind the content */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 top-[4.75rem] opacity-30 [background-image:repeating-linear-gradient(to_bottom,transparent_0,transparent_31px,var(--color-line)_31px,var(--color-line)_32px)]"
      />
      <div className="relative flex flex-col">
        <div className="flex flex-col gap-4 border-b border-line-strong px-5 py-5 sm:flex-row sm:items-center sm:justify-between md:px-8">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar src={avatar} name={name} size={56} />
            <div className="min-w-0">
              <p className="truncate font-display text-h3 text-ink">{name}</p>
              {loading ? (
                <Skeleton shape="text" className="mt-1 h-4 w-36" />
              ) : since ? (
                <p className="text-sm text-ink-2">Reader since {since}</p>
              ) : null}
            </div>
          </div>
          <Button asChild variant="secondary" size="sm" leftIcon={<PencilSimpleLineIcon />} className="self-start sm:self-auto">
            <Link href="/profile">Edit profile</Link>
          </Button>
        </div>

        <dl className="grid grid-flow-col auto-cols-fr px-5 md:px-8">
          {stats.map((s, i) => (
            <div
              key={s.label}
              className={`flex min-w-0 flex-col justify-center gap-1 py-5 ${i > 0 ? "border-l border-line pl-4 md:pl-8" : "pr-4"}`}
            >
              <dd className="order-1 font-display text-h2 leading-none tabular-nums text-ink">
                {typeof s.value === "number" ? formatNumber(s.value) : <Skeleton className="h-8 w-10 rounded-[6px]" />}
              </dd>
              <dt className="order-2 text-sm text-ink-2">{s.label}</dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export default LibraryCard;
