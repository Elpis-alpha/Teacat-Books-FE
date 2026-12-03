import {
  CheckCircleIcon,
  InfoIcon,
  WarningCircleIcon,
  WarningIcon,
} from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/source/lib/cn";

export type CalloutTone = "info" | "tea" | "stamp" | "leaf";

export type CalloutProps = {
  /** info (sky), tea (warning, pending), stamp (error, overdue), leaf (success). Default info. */
  tone?: CalloutTone;
  /** Optional bold first line. */
  title?: React.ReactNode;
  children?: React.ReactNode;
  /** A button or link on the right (below on mobile). */
  action?: React.ReactNode;
  /** Replace the default icon; `null` for none. */
  icon?: React.ReactNode | null;
  role?: "alert" | "status";
  className?: string;
};

const tones: Record<CalloutTone, { box: string; icon: string; Icon: typeof InfoIcon }> = {
  info: { box: "bg-sky-soft/60 border-sky/20", icon: "text-sky", Icon: InfoIcon },
  tea: { box: "bg-tea-soft/60 border-tea/30", icon: "text-tea-ink", Icon: WarningIcon },
  stamp: { box: "bg-stamp-soft/60 border-stamp/20", icon: "text-stamp", Icon: WarningCircleIcon },
  leaf: { box: "bg-leaf-soft/60 border-leaf/20", icon: "text-leaf", Icon: CheckCircleIcon },
};

/**
 * Inline notice inside a page or dialog.
 *
 *   <Callout tone="tea" title="Borrowing paused" action={<Button size="sm" variant="secondary">Why?</Button>}>
 *     You returned a book late, so you can borrow again on 17 Dec 2026.
 *   </Callout>
 */
export function Callout({ tone = "info", title, children, action, icon, role, className }: CalloutProps) {
  const t = tones[tone];
  const Icon = t.Icon;
  return (
    <div
      role={role}
      className={cn(
        "flex flex-col gap-3 rounded-[12px] border px-4 py-3 text-sm text-ink sm:flex-row sm:items-center",
        t.box,
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        {icon !== null && (
          <span className={cn("mt-px shrink-0 [&_svg]:size-5", t.icon)} aria-hidden>
            {icon ?? <Icon weight="fill" />}
          </span>
        )}
        <div className="min-w-0 flex-1">
          {title && <p className="font-semibold text-ink">{title}</p>}
          {children && <div className={cn("text-ink-2", !title && "text-ink")}>{children}</div>}
        </div>
      </div>
      {action && <div className="shrink-0 pl-8 sm:pl-0">{action}</div>}
    </div>
  );
}

export default Callout;
