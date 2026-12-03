import type { Metadata } from "next";
import ManageTickets from "@/source/components/reusable/ManageTickets";
import { PageHeader } from "@/source/components/ui";

export const metadata: Metadata = { title: "Tickets" };

export default function Page() {
  return (
    <>
      <PageHeader size="desk" title="Tickets" description="Your uploads and change requests, and what the reviewers said." />
      <ManageTickets viewer="author" />
    </>
  );
}
