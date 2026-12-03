import { cn } from "@/source/lib/cn";

/** A settings panel: an h2, an optional sentence, and the content. */
export function ProfileSection({
  id,
  title,
  description,
  children,
  className,
}: {
  id: string;
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={cn("scroll-mt-[calc(var(--topbar-h)+4.5rem)] rounded-card border border-line bg-card p-5 md:p-8 lg:scroll-mt-[calc(var(--topbar-h)+1.5rem)]", className)}
    >
      <div className="mb-6 flex flex-col gap-1">
        <h2 id={`${id}-title`} className="font-display text-h3 text-ink">
          {title}
        </h2>
        {description && <p className="measure text-sm text-ink-2">{description}</p>}
      </div>
      {children}
    </section>
  );
}

/** "Saved" check that shows for two seconds after a save. */
export function SavedMark({ show }: { show: boolean }) {
  return (
    <span
      role="status"
      aria-live="polite"
      className={cn(
        "text-sm font-medium text-leaf transition-opacity duration-(--dur-2)",
        show ? "opacity-100" : "opacity-0",
      )}
    >
      {show ? "Saved" : ""}
    </span>
  );
}
