import type { Metadata } from "next";
import AuthorHome from "@/source/components/author/AuthorHome";

export const metadata: Metadata = { title: "Overview" };

export default function Page() {
  return <AuthorHome />;
}
