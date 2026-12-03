import type { Metadata } from "next";
import ManageAuthors from "@/source/components/admin/ManageAuthors";
import { PageHeader } from "@/source/components/ui";

export const metadata: Metadata = { title: "Authors" };

export default function Page() {
  return (
    <>
      <PageHeader size="desk" title="Authors" description="Everyone who can publish on Teacat." />
      <ManageAuthors />
    </>
  );
}
