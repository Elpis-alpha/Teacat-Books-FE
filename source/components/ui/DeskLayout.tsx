"use client";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId } from "react";
import { cn } from "@/source/lib/cn";
import { spring } from "@/source/lib/motion";

export type DeskItem = {
  href: string;
  label: string;
  /** Phosphor icon element (regular weight; the active item switches to fill if you pass `activeIcon`). */
  icon: React.ReactNode;
  activeIcon?: React.ReactNode;
  /** Pending count badge. */
  count?: number;
  /** Match only the exact path (for the overview). */
  exact?: boolean;
};

export type DeskLayoutProps = {
  /** "Author desk" or "Admin office". */
  title: string;
  items: DeskItem[];
  children: React.ReactNode;
};

function isActive(pathname: string, item: DeskItem) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/**
 * Author desk / Admin office frame: sidebar on lg+, a scrolling tab row below.
 * Renders `<main id="main">`; pages inside render their content directly
 * (start with `<PageHeader size="desk" … />`), not `PageShell`.
 */
export function DeskLayout({ title, items, children }: DeskLayoutProps) {
  const pathname = usePathname() || "";
  const pillId = useId();
  const barId = useId();

  return (
    <div className="container-desk flex w-full flex-1 flex-col gap-6 pt-6 lg:grid lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-12 lg:pt-10">
      <aside className="lg:sticky lg:top-[calc(var(--topbar-h)+40px)] lg:self-start">
        <p className="mb-3 hidden font-display text-h3 text-ink lg:block">{title}</p>
        <nav aria-label={title}>
          {/* lg+: vertical list with a sliding pill */}
          <ul className="hidden flex-col gap-0.5 lg:flex">
            {items.map((it) => {
              const active = isActive(pathname, it);
              return (
                <li key={it.href}>
                  <Link
                    href={it.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex h-10 items-center gap-3 rounded-control px-3 text-sm font-semibold",
                      "transition-colors duration-(--dur-1) ease-out [&_svg]:size-[18px]",
                      active ? "text-ink" : "text-ink-2 hover:bg-ink/[.04] hover:text-ink",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId={pillId}
                        transition={spring.snappy}
                        className="absolute inset-0 rounded-control bg-leaf-soft"
                      />
                    )}
                    <span className={cn("relative", active ? "text-leaf" : "text-ink-3")}>
                      {active && it.activeIcon ? it.activeIcon : it.icon}
                    </span>
                    <span className="relative flex-1">{it.label}</span>
                    {typeof it.count === "number" && it.count > 0 && (
                      <span className="relative rounded-full bg-tea-soft px-1.5 text-xs tabular-nums text-tea-ink">
                        {it.count}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
          {/* below lg: scrolling tab row with an underline */}
          <ul className="no-scrollbar -mx-(--gutter) flex gap-5 overflow-x-auto border-b border-line px-(--gutter) lg:hidden">
            {items.map((it) => {
              const active = isActive(pathname, it);
              return (
                <li key={it.href} className="shrink-0">
                  <Link
                    href={it.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative -mb-px flex h-11 items-center gap-2 whitespace-nowrap text-sm font-semibold [&_svg]:size-[18px]",
                      active ? "text-ink" : "text-ink-3 hover:text-ink",
                    )}
                  >
                    <span className={active ? "text-leaf" : undefined}>{active && it.activeIcon ? it.activeIcon : it.icon}</span>
                    {it.label}
                    {typeof it.count === "number" && it.count > 0 && (
                      <span className="rounded-full bg-tea-soft px-1.5 text-xs tabular-nums text-tea-ink">{it.count}</span>
                    )}
                    {active && (
                      <motion.span
                        layoutId={barId}
                        transition={spring.snappy}
                        className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-leaf"
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>
      <main id="main" tabIndex={-1} className="flex min-w-0 flex-col gap-8 pb-16 focus:outline-none md:pb-24">
        {children}
      </main>
    </div>
  );
}

export default DeskLayout;
