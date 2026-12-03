"use client";
import { Suspense } from "react";
import { getApiJson, unwrap } from "@/source/api";
import routes from "@/source/api/routes";
import { Skeleton } from "@/source/components/ui";
import { type BTicket, bookTicketSubject, bookTicketType, personOf } from "@/source/components/desk/b/helpers";
import { TicketQueue, type QueueLoad } from "@/source/components/desk/b/TicketQueue";
import { useUser } from "@/source/lib/auth";
import { bookTicketDetail } from "./BookTicket";

type TicketsRes = { tickets: BTicket[]; count: number };

/** Book ticket queue for the author desk (own tickets) and the admin office (all tickets). */
function Queue({ viewer }: { viewer: "author" | "admin" }) {
  const { user } = useUser();
  const load: QueueLoad<BTicket> = async ({ tab, limit, skip, ticketNumber }) => {
    const reviewed = tab === "reviewed";
    const res = unwrap(
      await getApiJson<TicketsRes>(
        routes.ticket.book.get(limit, skip, reviewed ? "dateReviewed:desc" : "createdAt:desc", reviewed, viewer === "admin", ticketNumber),
      ),
    );
    return { items: res.tickets ?? [], total: res.count ?? 0 };
  };

  return (
    <TicketQueue<BTicket>
      noun={viewer === "admin" ? "book tickets" : "tickets"}
      load={load}
      row={(t) => ({
        type: bookTicketType(t),
        subject: bookTicketSubject(t),
        who: viewer === "admin" ? personOf(t.author, user as never).name : undefined,
      })}
      detail={(t, ctx) => bookTicketDetail(t, ctx, viewer)}
      emptyOpen={
        viewer === "admin"
          ? { title: "Nothing is waiting for review.", description: "New requests from authors appear here." }
          : { title: "You have no open requests.", description: "Changes you ask for on My books, and books you upload, wait here for review." }
      }
    />
  );
}

export default function ManageTickets({ viewer }: { viewer: "author" | "admin" }) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Queue viewer={viewer} />
    </Suspense>
  );
}
