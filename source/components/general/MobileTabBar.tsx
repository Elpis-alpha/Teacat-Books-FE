"use client";
import { BookmarksIcon, BooksIcon, HouseIcon, SignInIcon, UserCircleIcon, type Icon } from "@phosphor-icons/react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { signInHref, useUser } from "@/source/lib/auth";
import { chromeFor } from "@/source/lib/chrome";
import { cn } from "@/source/lib/cn";
import { spring } from "@/source/lib/motion";

type Tab = { href: string; label: string; icon: Icon; match: (p: string) => boolean };

/** True while the on-screen keyboard is probably open. */
function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onResize = () => setOpen(vv.height < window.innerHeight * 0.75);
    vv.addEventListener("resize", onResize);
    return () => vv.removeEventListener("resize", onResize);
  }, []);
  return open;
}

/** Bottom tab bar below `md`. Hidden on /read, the sign-in pages and while typing. */
export function MobileTabBar() {
  const pathname = usePathname() || "/";
  const { status } = useUser();
  const keyboard = useKeyboardOpen();

  if (chromeFor(pathname) !== "full") return null;

  const signedOut = status === "signed-out";
  const tabs: Tab[] = [
    { href: "/", label: "Home", icon: HouseIcon, match: (p) => p === "/" },
    { href: "/books", label: "Browse", icon: BooksIcon, match: (p) => p.startsWith("/books") || p.startsWith("/book/") },
    { href: "/my-books", label: "My books", icon: BookmarksIcon, match: (p) => p.startsWith("/my-books") },
    signedOut
      ? { href: signInHref(pathname === "/" ? null : pathname), label: "Sign in", icon: SignInIcon, match: (p) => p.startsWith("/signin") }
      : {
          href: "/profile",
          label: "Profile",
          icon: UserCircleIcon,
          match: (p) => p.startsWith("/profile") || p.startsWith("/author") || p.startsWith("/admin"),
        },
  ];

  return (
    <>
      {/* Reserve space so content is never hidden behind the bar. */}
      <div aria-hidden className="h-[calc(var(--tabbar-h)+env(safe-area-inset-bottom))] md:hidden" />
      <nav
        aria-label="Main, tabs"
        className={cn(
          "surface-float fixed inset-x-0 bottom-0 z-40 rounded-t-sheet pb-[env(safe-area-inset-bottom)] md:hidden",
          "transition-transform duration-(--dur-2) ease-out",
          keyboard && "translate-y-full",
        )}
      >
        <ul className="grid h-(--tabbar-h) grid-cols-4 px-2">
          {tabs.map((t) => {
            const active = t.match(pathname);
            const I = t.icon;
            return (
              <li key={t.label} className="flex">
                <Link
                  href={t.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-control text-xs transition-colors duration-(--dur-1)",
                    active ? "text-leaf" : "text-ink-3 hover:text-ink",
                  )}
                >
                  <I weight={active ? "fill" : "regular"} className="size-6" aria-hidden />
                  <span className={cn(active && "font-semibold")}>{t.label}</span>
                  {active && (
                    <motion.span
                      layoutId="tabbar-dot"
                      transition={spring.snappy}
                      className="absolute top-1 size-1 rounded-full bg-leaf"
                    />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

export default MobileTabBar;
