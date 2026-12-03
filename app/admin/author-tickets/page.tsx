import type { Metadata } from "next";
import ManageAuthorTickets from "@/source/components/admin/ManageAuthorTickets";
import { PageHeader } from "@/source/components/ui";

export const metadata: Metadata = { title: "Author tickets" };

export default function Page() {
  return (
    <>
      <PageHeader size="desk" title="Author tickets" description="Readers asking to publish, and authors asking to stop." />
      <ManageAuthorTickets />
    </>
  );
}
