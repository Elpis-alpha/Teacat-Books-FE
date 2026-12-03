"use client";
import {
  BookmarksIcon,
  BriefcaseIcon,
  CaretDownIcon,
  DesktopIcon,
  MoonIcon,
  PenNibIcon,
  SignOutIcon,
  SunIcon,
  UserCircleIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/source/components/ui/Avatar";
import { RoleBadge, roleOf } from "@/source/components/ui/Badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/source/components/ui/DropdownMenu";
import { SegmentedControl } from "@/source/components/ui/SegmentedControl";
import { Sheet } from "@/source/components/ui/Sheet";
import { useSignOut, useUser } from "@/source/lib/auth";
import { cn } from "@/source/lib/cn";
import { useTheme, type ThemePreference } from "@/source/lib/theme";

function Identity({ user }: { user: userDataType }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar src={user.avatar} name={user.name} size={40} />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
        <div className="mt-0.5">
          <RoleBadge role={roleOf(user)} />
        </div>
      </div>
    </div>
  );
}

/** Avatar dropdown (desktop top bar). */
export function UserMenu() {
  const { user, isAdmin, isAuthor } = useUser();
  const signOut = useSignOut();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  if (!user) return null;
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        aria-label={`Account menu for ${user.name}`}
        className="group inline-flex h-10 items-center gap-1.5 rounded-full pl-1 pr-2 transition-colors duration-(--dur-1) hover:bg-ink/[.06] data-[state=open]:bg-ink/[.06]"
      >
        <Avatar src={user.avatar} name={user.name} size={32} />
        <CaretDownIcon
          aria-hidden
          className="size-3.5 text-ink-3 transition-transform duration-(--dur-2) group-data-[state=open]:rotate-180"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <div className="px-3 pb-3 pt-2">
          <Identity user={user} />
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem icon={<BookmarksIcon />} onSelect={() => router.push("/my-books")}>
          My books
        </DropdownMenuItem>
        <DropdownMenuItem icon={<UserCircleIcon />} onSelect={() => router.push("/profile")}>
          Profile
        </DropdownMenuItem>
        {isAuthor && (
          <DropdownMenuItem icon={<PenNibIcon />} onSelect={() => router.push("/author")}>
            Author desk
          </DropdownMenuItem>
        )}
        {isAdmin && (
          <DropdownMenuItem icon={<BriefcaseIcon />} onSelect={() => router.push("/admin")}>
            Admin office
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Theme</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme} onValueChange={(v) => setTheme(v as ThemePreference)}>
          <DropdownMenuRadioItem value="light" icon={<SunIcon />} onSelect={(e) => e.preventDefault()}>
            Light
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark" icon={<MoonIcon />} onSelect={(e) => e.preventDefault()}>
            Dark
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system" icon={<DesktopIcon />} onSelect={(e) => e.preventDefault()}>
            System
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem icon={<SignOutIcon />} onSelect={() => signOut()}>
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Avatar button that opens the account sheet (mobile top bar). */
export function UserSheetButton() {
  const { user, isAdmin, isAuthor } = useUser();
  const signOut = useSignOut();
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  if (!user) return null;
  const link = (href: string, icon: React.ReactNode, label: string) => (
    <Link
      href={href}
      onClick={() => setOpen(false)}
      className="flex h-12 items-center gap-3 rounded-control px-2 text-body text-ink transition-colors duration-(--dur-1) hover:bg-ink/[.04] [&_svg]:size-5 [&_svg]:text-ink-3"
    >
      {icon}
      {label}
    </Link>
  );
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Account menu for ${user.name}`}
        className="inline-flex size-10 items-center justify-center rounded-full"
      >
        <Avatar src={user.avatar} name={user.name} size={30} />
      </button>
      <Sheet open={open} onOpenChange={setOpen} side="bottom" title="Your account" hideTitle>
        <div className="flex flex-col gap-4 pb-2">
          <Identity user={user} />
          <nav aria-label="Account" className="flex flex-col">
            {link("/my-books", <BookmarksIcon />, "My books")}
            {link("/profile", <UserCircleIcon />, "Profile")}
            {isAuthor && link("/author", <PenNibIcon />, "Author desk")}
            {isAdmin && link("/admin", <BriefcaseIcon />, "Admin office")}
          </nav>
          <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
            <span className="text-sm font-semibold text-ink">Theme</span>
            <SegmentedControl
              aria-label="Theme"
              size="sm"
              value={theme}
              onValueChange={(v) => setTheme(v)}
              options={[
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
                { value: "system", label: "System" },
              ]}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              signOut();
            }}
            className={cn(
              "flex h-12 items-center gap-3 rounded-control border-t border-line px-2 pt-1 text-body text-ink [&_svg]:size-5 [&_svg]:text-ink-3",
            )}
          >
            <SignOutIcon />
            Sign out
          </button>
        </div>
      </Sheet>
    </>
  );
}

export default UserMenu;
