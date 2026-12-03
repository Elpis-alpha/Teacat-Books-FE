"use client";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/source/components/ui/Button";
import { IconButton } from "@/source/components/ui/IconButton";
import { Skeleton } from "@/source/components/ui/Skeleton";
import { signInHref, useUser } from "@/source/lib/auth";
import { chromeFor } from "@/source/lib/chrome";
import { cn } from "@/source/lib/cn";
import { useMounted } from "@/source/lib/hooks/useMounted";
import { useScrolled } from "@/source/lib/hooks/useScrolled";
import { spring } from "@/source/lib/motion";
import { openCommandSearch } from "./CommandSearch";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { UserMenu, UserSheetButton } from "./UserMenu";

type NavLink = { href: string; label: string; match: (p: string) => boolean };

const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** Sticky top bar (hidden on /read; logo and theme toggle only on the sign-in pages, see lib/chrome). */
export function TopBar() {
  const pathname = usePathname() || "/";
  const scrolled = useScrolled(2);
  const { status, isAdmin, isAuthor } = useUser();
  const mounted = useMounted();

  const mode = chromeFor(pathname);
  if (mode === "none") return null;
  if (mode === "minimal") {
    return (
      <header className="sticky top-0 z-50 h-(--topbar-h) bg-paper/[.82] backdrop-blur-[12px] backdrop-saturate-[1.2]">
        <div className="container-page flex h-full items-center gap-6">
          <Logo />
          <div className="ml-auto flex items-center">
            <ThemeToggle />
          </div>
        </div>
      </header>
    );
  }

  const links: NavLink[] = [
    { href: "/books", label: "Browse", match: (p) => p.startsWith("/books") || p.startsWith("/book/") },
    { href: "/my-books", label: "My books", match: (p) => p.startsWith("/my-books") },
    ...(isAuthor ? [{ href: "/author", label: "Author desk", match: (p: string) => p.startsWith("/author") }] : []),
    ...(isAdmin ? [{ href: "/admin", label: "Admin office", match: (p: string) => p.startsWith("/admin") }] : []),
  ];

  return (
    <header className="sticky top-0 z-50 h-(--topbar-h) bg-paper/[.82] backdrop-blur-[12px] backdrop-saturate-[1.2]">
      <div className="container-page flex h-full items-center gap-6 lg:gap-10">
        <Logo />
        <nav aria-label="Main" className="hidden h-full md:block">
          <ul className="flex h-full items-center gap-1 lg:gap-2">
            {links.map((l) => {
              const active = l.match(pathname);
              return (
                <li key={l.href} className="relative flex h-full items-center">
                  <Link
                    href={l.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "rounded-[8px] px-2.5 py-2 text-sm font-semibold transition-colors duration-(--dur-1) ease-out",
                      active ? "text-ink" : "text-ink-2 hover:text-ink",
                    )}
                  >
                    {l.label}
                  </Link>
                  {active && (
                    <motion.span
                      layoutId="topbar-underline"
                      transition={spring.snappy}
                      className="absolute inset-x-2.5 bottom-0 h-0.5 rounded-full bg-leaf"
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-1.5 md:gap-2">
          <button
            type="button"
            onClick={openCommandSearch}
            className={cn(
              "hidden h-10 w-52 items-center gap-2.5 rounded-control border border-line bg-card/70 pl-3 pr-2 text-sm text-ink-3 md:flex lg:w-64",
              "transition-[border-color,background-color] duration-(--dur-1) ease-out hover:border-line-strong hover:bg-card",
            )}
          >
            <MagnifyingGlassIcon aria-hidden className="size-[18px]" />
            <span className="flex-1 text-left">Search books</span>
            <kbd className="rounded-[6px] border border-line bg-paper px-1.5 py-px font-sans text-xs text-ink-3">
              {mounted && isMac() ? "⌘K" : "Ctrl K"}
            </kbd>
          </button>
          <IconButton
            className="md:hidden"
            label="Search books"
            icon={<MagnifyingGlassIcon />}
            onClick={openCommandSearch}
            tooltip={false}
          />
          <ThemeToggle />
          {/* Reserved while auth loads; signed-out phones sign in from the tab bar, so it collapses there. */}
          <div className={cn("flex min-w-10 items-center justify-end", status === "signed-out" && "max-md:hidden")}>
            {status === "loading" ? (
              <Skeleton shape="circle" className="size-8" />
            ) : status === "signed-in" ? (
              <>
                <span className="hidden md:block">
                  <UserMenu />
                </span>
                <span className="md:hidden">
                  <UserSheetButton />
                </span>
              </>
            ) : (
              <Button asChild size="sm" variant="primary" className="ml-1 hidden md:inline-flex">
                <Link href={signInHref(pathname === "/" ? null : pathname)}>Sign in</Link>
              </Button>
            )}
          </div>
        </div>
      </div>
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-x-0 bottom-0 h-px bg-line transition-opacity duration-(--dur-2) ease-out",
          scrolled ? "opacity-100" : "opacity-0",
        )}
      />
    </header>
  );
}

export default TopBar;
