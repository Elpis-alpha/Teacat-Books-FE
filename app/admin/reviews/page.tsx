import type { Metadata } from "next";
import ManageReviews from "@/source/components/admin/ManageReviews";
import { PageHeader } from "@/source/components/ui";

export const metadata: Metadata = { title: "Reviews" };

export default function Page() {
  return (
    <>
      <PageHeader size="desk" title="Reviews" description="Readers' reviews wait here until a librarian approves them." />
      <ManageReviews />
    </>
  );
}
