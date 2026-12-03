import type { Metadata } from "next";
import { Suspense } from "react";
import ManageBooks from "@/source/components/reusable/ManageBooks";

export const metadata: Metadata = { title: "Books" };

export default function Page() {
  return (
    <Suspense>
      <ManageBooks viewer="admin" />
    </Suspense>
  );
}
