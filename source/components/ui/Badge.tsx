import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";
import { cn } from "@/source/lib/cn";

export const badgeVariants = cva(
  "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full font-semibold [&_svg]:size-3.5",
  {
    variants: {
      tone: {
        neutral: "bg-paper-sunk text-ink-2",
        leaf: "bg-leaf-soft text-leaf",
        tea: "bg-tea-soft text-tea-ink",
        stamp: "bg-stamp-soft text-stamp",
        sky: "bg-sky-soft text-sky",
        outline: "border border-line text-ink-2",
        solid: "bg-ink text-paper",
      },
      size: {
        sm: "h-5 px-2 text-xs",
        md: "h-6 px-2.5 text-xs",
      },
    },
    defaultVariants: { tone: "neutral", size: "md" },
  },
);

export type BadgeProps = React.HTMLAttributes<HTMLSpanElement> &
  VariantProps<typeof badgeVariants> & { icon?: React.ReactNode };

/** Small status pill. `<Badge tone="leaf">Completed</Badge>` */
export function Badge({ className, tone, size, icon, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ tone, size }), className)} {...props}>
      {icon}
      {children}
    </span>
  );
}

export type TicketStatus = "pending" | "processing" | "approved" | "rejected" | "cancelled";

const statusMap: Record<TicketStatus, { tone: BadgeProps["tone"]; label: string }> = {
  pending: { tone: "tea", label: "Pending" },
  processing: { tone: "sky", label: "Processing" },
  approved: { tone: "leaf", label: "Approved" },
  rejected: { tone: "stamp", label: "Rejected" },
  cancelled: { tone: "neutral", label: "Cancelled" },
};

/** Ticket / review status. `<StatusBadge status={ticket.status} />` */
export function StatusBadge({
  status,
  size,
  className,
}: {
  status: TicketStatus | string;
  size?: "sm" | "md";
  className?: string;
}) {
  const s = statusMap[status as TicketStatus] ?? { tone: "neutral" as const, label: status };
  return (
    <Badge tone={s.tone} size={size} className={cn(status === "cancelled" && "text-ink-3", className)}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {s.label}
    </Badge>
  );
}

export type Role = "admin" | "author" | "reader";

/** `<RoleBadge role="author" />`: Admin (stamp-soft), Author (tea-soft), Reader (leaf-soft). */
export function RoleBadge({ role, size = "sm", className }: { role: Role; size?: "sm" | "md"; className?: string }) {
  const map = {
    admin: { tone: "stamp" as const, label: "Admin" },
    author: { tone: "tea" as const, label: "Author" },
    reader: { tone: "leaf" as const, label: "Reader" },
  }[role];
  return (
    <Badge tone={map.tone} size={size} className={className}>
      {map.label}
    </Badge>
  );
}

/** Role for a user-like object: admin beats author beats reader. */
export function roleOf(u: { isAdmin?: boolean; isAuthor?: boolean; author?: { status?: string } } | null | undefined): Role {
  if (u?.isAdmin) return "admin";
  if (u?.isAuthor || u?.author?.status === "approved") return "author";
  return "reader";
}

export type TagProps = {
  /** Tag title as shown. */
  title: string;
  slug: string;
  /** Link target; default `/books?tags=<slug>`. Pass `null` for a non-link tag. */
  href?: string | null;
  /** Shows a count after the title. */
  count?: number;
  /** Selected (filter chips). */
  selected?: boolean;
  size?: "sm" | "md";
  className?: string;
  onClick?: React.MouseEventHandler;
};

/** Pill link to the catalogue filtered by this tag. `<Tag title="Fantasy" slug="fantasy" />` */
export function Tag({ title, slug, href, count, selected, size = "md", className, onClick }: TagProps) {
  const classes = cn(
    "inline-flex shrink-0 items-center gap-1.5 rounded-full border font-medium",
    "transition-[background-color,border-color,color] duration-(--dur-1) ease-out",
    size === "sm" ? "h-7 px-2.5 text-xs" : "h-8 px-3 text-sm",
    selected
      ? "border-leaf bg-leaf text-on-leaf"
      : "border-line bg-card text-ink-2 hover:border-line-strong hover:text-ink",
    className,
  );
  const inner = (
    <>
      {title}
      {typeof count === "number" && (
        <span className={cn("tabular-nums", selected ? "text-on-leaf/75" : "text-ink-3")}>{count}</span>
      )}
    </>
  );
  if (href === null) {
    return onClick ? (
      <button type="button" aria-pressed={selected} onClick={onClick} className={classes}>
        {inner}
      </button>
    ) : (
      <span className={classes}>{inner}</span>
    );
  }
  return (
    <Link href={href ?? `/books?tags=${encodeURIComponent(slug)}`} className={classes} onClick={onClick}>
      {inner}
    </Link>
  );
}

export default Badge;
