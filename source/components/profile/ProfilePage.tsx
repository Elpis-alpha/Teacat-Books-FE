"use client";
import { ArrowSquareOutIcon } from "@phosphor-icons/react";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button, PageHeader, PageShell } from "@/source/components/ui";
import { cn } from "@/source/lib/cn";
import { spring } from "@/source/lib/motion";
import { useAppSelector } from "@/source/store/hooks";
import AuthorStatus from "./AuthorStatus";
import EditNameImageBio from "./EditNameImageBio";
import EditPassword from "./EditPassword";
import EditSocials from "./EditSocials";
import PrivacySection from "./PrivacySection";

const SECTIONS = [
  { id: "profile", label: "Profile" },
  { id: "sign-in", label: "Sign-in" },
  { id: "connected", label: "Connected accounts" },
  { id: "privacy", label: "Privacy" },
  { id: "author", label: "Publishing" },
] as const;

function SectionNav() {
  const [active, setActive] = useState<string>(SECTIONS[0].id);
  const lock = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        if (lock.current) return;
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-20% 0px -65% 0px" },
    );
    els.forEach((el) => io.observe(el));
    // At the very bottom the last section can never reach the top band.
    const onScroll = () => {
      if (!lock.current && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        setActive(SECTIONS[SECTIONS.length - 1].id);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  function go(id: string) {
    setActive(id);
    clearTimeout(lock.current);
    lock.current = setTimeout(() => (lock.current = undefined), 700);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    history.replaceState(null, "", `#${id}`);
  }

  return (
    <nav
      aria-label="Profile sections"
      className={cn(
        "sticky top-(--topbar-h) z-20 -mx-(--gutter) overflow-x-auto bg-paper/90 px-(--gutter) backdrop-blur no-scrollbar",
        "border-b border-line lg:static lg:mx-0 lg:overflow-visible lg:border-0 lg:bg-transparent lg:px-0 lg:backdrop-blur-none",
      )}
    >
      <ul className="flex gap-1 lg:sticky lg:top-[calc(var(--topbar-h)+1.5rem)] lg:flex-col">
        {SECTIONS.map((s) => (
          <li key={s.id} className="shrink-0">
            <a
              href={`#${s.id}`}
              onClick={(e) => {
                e.preventDefault();
                go(s.id);
              }}
              aria-current={active === s.id ? "location" : undefined}
              className={cn(
                "relative flex min-h-11 items-center whitespace-nowrap rounded-control px-3 text-sm font-medium transition-colors duration-(--dur-1)",
                active === s.id ? "text-ink" : "text-ink-2 hover:text-ink",
              )}
            >
              {active === s.id && (
                <motion.span
                  layoutId="profile-nav"
                  transition={spring.snappy}
                  className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-leaf lg:inset-x-auto lg:inset-y-2 lg:left-0 lg:h-auto lg:w-0.5"
                />
              )}
              {s.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const ProfilePage = () => {
  const user = useAppSelector((s) => s.user.data)!;
  return (
    <PageShell>
      <PageHeader
        title="Your profile"
        description="Your photo, sign-in and publishing settings."
        actions={
          <Button asChild variant="secondary" rightIcon={<ArrowSquareOutIcon />}>
            <Link href={`/profile/${user._id}`}>View public profile</Link>
          </Button>
        }
      />
      <div className="mt-8 grid gap-6 lg:mt-10 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
        <SectionNav />
        <div className="flex flex-col gap-6">
          <EditNameImageBio />
          <EditPassword />
          <EditSocials />
          <PrivacySection />
          <AuthorStatus />
        </div>
      </div>
    </PageShell>
  );
};

export default ProfilePage;
