"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Avatar, Badge, Rating, RoleBadge, roleOf } from "@/source/components/ui";
import { cn } from "@/source/lib/cn";

export type ReviewItemData = {
  _id: string;
  stars: number;
  reviewText?: string;
  user: {
    _id: string;
    name: string;
    avatar: string;
    isAdmin?: boolean;
    isAuthor?: boolean;
  };
};

type ReviewItemProps = {
  review: ReviewItemData;
  /** Pinned own review: "Your review" and its moderation status. */
  own?: { status: "pending" | "approved" | "rejected" };
  className?: string;
};

const statusBadge = {
  pending: { tone: "tea" as const, label: "Waiting for approval" },
  rejected: { tone: "stamp" as const, label: "Not approved" },
  approved: null,
};

/** One review: who, their role, the stars and the text (clamped at six lines). */
export default function ReviewItem({ review, own, className }: ReviewItemProps) {
  const textRef = useRef<HTMLParagraphElement>(null);
  const [clamped, setClamped] = useState(false);
  const [open, setOpen] = useState(false);
  const id = useId();
  const text = review.reviewText?.trim();

  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    const check = () => setClamped(el.scrollHeight > el.clientHeight + 2);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [text]);

  const badge = own ? statusBadge[own.status] : null;

  return (
    <article
      className={cn(
        "grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 py-6",
        own && "rounded-card border border-line bg-card px-5",
        className,
      )}
      aria-label={own ? "Your review" : `Review by ${review.user.name}`}
    >
      <Avatar src={review.user.avatar} name={review.user.name} size={40} />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-semibold text-ink">{own ? "Your review" : review.user.name}</span>
          {!own && <RoleBadge role={roleOf(review.user)} />}
          {badge && (
            <Badge tone={badge.tone} size="sm">
              {badge.label}
            </Badge>
          )}
        </div>
        <Rating value={review.stars} size="sm" className="mt-1.5" />
        {text ? (
          <>
            <p
              id={id}
              ref={textRef}
              className={cn(
                "measure-read mt-3 whitespace-pre-line font-reading text-read text-ink-2 text-pretty",
                !open && "line-clamp-6",
              )}
            >
              {text}
            </p>
            {(clamped || open) && (
              <button
                type="button"
                aria-expanded={open}
                aria-controls={id}
                onClick={() => setOpen((v) => !v)}
                className="mt-1 inline-flex min-h-11 items-center rounded-sm text-sm font-semibold text-leaf hover:underline"
              >
                {open ? "Show less" : "Read more"}
              </button>
            )}
          </>
        ) : (
          <p className="mt-2 text-sm text-ink-3">Rated without a written review.</p>
        )}
        {own?.status === "pending" && (
          <p className="mt-3 text-sm text-ink-3">Only you can see it until a moderator approves it.</p>
        )}
        {own?.status === "rejected" && (
          <p className="mt-3 text-sm text-ink-3">A moderator did not approve the text. Only you can see it.</p>
        )}
      </div>
    </article>
  );
}
