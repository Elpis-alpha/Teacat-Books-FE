import type { Metadata } from "next";
import UploadHome from "@/source/components/author/UploadHome";

export const metadata: Metadata = { title: "Upload a book" };

export default function Page() {
  return <UploadHome />;
}
