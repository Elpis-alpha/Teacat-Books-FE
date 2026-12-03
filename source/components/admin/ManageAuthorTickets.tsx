"use client";
import { Suspense } from "react";
import { getApiJson, unwrap } from "@/source/api";
import routes from "@/source/api/routes";
import { Skeleton } from "@/source/components/ui";
import { personOf } from "@/source/components/desk/b/helpers";
import { TicketQueue, type QueueLoad } from "@/source/components/desk/b/TicketQueue";
import { type ATicket, authorTicketDetail, authorTicketType } from "./AuthorTicket";

type Res = { tickets: ATicket[]; count: number };

const load: QueueLoad<ATicket> = async ({ tab, limit, skip, ticketNumber }) => {
  const get = async (reviewed: boolean) =>
    unwrap(
      await getApiJson<Res>(
        routes.ticket.author.tickets(limit, skip, reviewed ? "dateReviewed:desc" : "createdAt:desc", reviewed, true, ticketNumber),
      ),
    );
  if (ticketNumber !== undefined) {
    // This endpoint filters by state even for a ticket number, so look in both.
    const [a, b] = await Promise.all([get(false), get(true)]);
    const items = [...(a.tickets ?? []), ...(b.tickets ?? [])];
    return { items, total: items.length };
  }
  const res = await get(tab === "reviewed");
  return { items: res.tickets ?? [], total: res.count ?? 0 };
};

export default function ManageAuthorTickets() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <TicketQueue<ATicket>
        noun="author tickets"
        load={load}
        row={(t) => ({ type: authorTicketType(t), subject: personOf(t.author).name })}
        detail={authorTicketDetail}
        emptyOpen={{ title: "No applications are waiting.", description: "Requests to start or stop publishing appear here." }}
      />
    </Suspense>
  );
}
