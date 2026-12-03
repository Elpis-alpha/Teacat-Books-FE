import type { Metadata } from "next";
import ManageTickets from "@/source/components/reusable/ManageTickets";
import { PageHeader } from "@/source/components/ui";

export const metadata: Metadata = { title: "Book tickets" };

export default function Page() {
  return (
    <>
      <PageHeader size="desk" title="Book tickets" description="Uploads and changes waiting for a librarian." />
      <ManageTickets viewer="admin" />
    </>
  );
}
