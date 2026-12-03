import type { Metadata } from "next";
import { privateMeta } from "@/source/lib/seo";
import MyBooksPage from "@/source/components/books/MyBooksPage";
import UserProvider from "@/source/components/providers/UserProvider";

export const metadata: Metadata = privateMeta("My books");

export default function Page() {
  return (
    <UserProvider skeleton="list">
      <MyBooksPage />
    </UserProvider>
  );
}
