import type { Metadata } from "next";
import AdminHome from "@/source/components/admin/AdminHome";

export const metadata: Metadata = { title: "Overview" };

export default function Page() {
  return <AdminHome />;
}
