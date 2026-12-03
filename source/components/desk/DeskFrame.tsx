"use client";
import {
  BooksIcon,
  ChatCircleTextIcon,
  HouseLineIcon,
  NotebookIcon,
  TicketIcon,
  UploadSimpleIcon,
  UsersThreeIcon,
  UserSwitchIcon,
} from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import AdminProvider from "@/source/components/providers/AdminProvider";
import AuthorProvider from "@/source/components/providers/AuthorProvider";
import UserProvider from "@/source/components/providers/UserProvider";
import { DeskLayout, type DeskItem } from "@/source/components/ui/DeskLayout";
import { PageSkeleton } from "@/source/components/ui/PageShell";
import { useUser } from "@/source/lib/auth";
import { DESK_CHANGED_EVENT } from "@/source/lib/deskEvents";

type Summary = {
  role?: string;
  pendingTickets?: number;
  pendingBookTickets?: number;
  pendingAuthorTickets?: number;
  pendingReviews?: number;
  author?: { pendingTickets?: number };
  admin?: { pendingBookTickets?: number; pendingAuthorTickets?: number; pendingReviews?: number };
};

/**
 * Pending counts for the sidebar badges; tolerates the endpoint being absent.
 * Refetches on the `teacat:desk-changed` window event (see lib/deskEvents).
 */
function useDeskSummary(enabled: boolean) {
  const [summary, setSummary] = useState<Summary | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    let seq = 0;
    const load = () => {
      const mine = ++seq;
      getApiJson<Summary>(routes.ticket.summary).then((res) => {
        // Only the latest request may write, so a slow early answer cannot win.
        if (alive && mine === seq && !res.error) setSummary(res as Summary);
      });
    };
    load();
    window.addEventListener(DESK_CHANGED_EVENT, load);
    return () => {
      alive = false;
      window.removeEventListener(DESK_CHANGED_EVENT, load);
    };
  }, [enabled]);
  return summary;
}

function AuthorDesk({ children }: { children: React.ReactNode }) {
  const { isAuthor } = useUser();
  const s = useDeskSummary(isAuthor);
  const pending = s?.author?.pendingTickets ?? (s?.role === "author" ? s?.pendingTickets : undefined);
  const items: DeskItem[] = [
    { href: "/author", label: "Overview", icon: <HouseLineIcon />, activeIcon: <HouseLineIcon weight="fill" />, exact: true },
    { href: "/author/upload", label: "Upload a book", icon: <UploadSimpleIcon />, activeIcon: <UploadSimpleIcon weight="bold" /> },
    { href: "/author/manage", label: "My books", icon: <BooksIcon />, activeIcon: <BooksIcon weight="fill" /> },
    { href: "/author/tickets", label: "Tickets", icon: <TicketIcon />, activeIcon: <TicketIcon weight="fill" />, count: pending },
  ];
  return (
    <DeskLayout title="Author desk" items={items}>
      {children}
    </DeskLayout>
  );
}

function AdminOffice({ children }: { children: React.ReactNode }) {
  const { isAdmin } = useUser();
  const s = useDeskSummary(isAdmin);
  const a = s?.admin ?? (s?.role === "admin" ? s : undefined);
  const items: DeskItem[] = [
    { href: "/admin", label: "Overview", icon: <HouseLineIcon />, activeIcon: <HouseLineIcon weight="fill" />, exact: true },
    { href: "/admin/book-tickets", label: "Book tickets", icon: <TicketIcon />, activeIcon: <TicketIcon weight="fill" />, count: a?.pendingBookTickets },
    { href: "/admin/author-tickets", label: "Author tickets", icon: <UserSwitchIcon />, activeIcon: <UserSwitchIcon weight="fill" />, count: a?.pendingAuthorTickets },
    { href: "/admin/books", label: "Books", icon: <NotebookIcon />, activeIcon: <NotebookIcon weight="fill" /> },
    { href: "/admin/authors", label: "Authors", icon: <UsersThreeIcon />, activeIcon: <UsersThreeIcon weight="fill" /> },
    { href: "/admin/reviews", label: "Reviews", icon: <ChatCircleTextIcon />, activeIcon: <ChatCircleTextIcon weight="fill" />, count: a?.pendingReviews },
  ];
  return (
    <DeskLayout title="Admin office" items={items}>
      {children}
    </DeskLayout>
  );
}

/** Frame for `app/author/layout.tsx` and `app/admin/layout.tsx`. */
export function DeskFrame({ desk, children }: { desk: "author" | "admin"; children: React.ReactNode }) {
  const skeleton = <PageSkeleton variant="list" />;
  if (desk === "author") {
    return (
      <UserProvider skeleton={skeleton}>
        <AuthorProvider skeleton={skeleton}>
          <AuthorDesk>{children}</AuthorDesk>
        </AuthorProvider>
      </UserProvider>
    );
  }
  return (
    <UserProvider skeleton={skeleton}>
      <AdminProvider skeleton={skeleton}>
        <AdminOffice>{children}</AdminOffice>
      </AdminProvider>
    </UserProvider>
  );
}

export default DeskFrame;
