import type { Metadata } from "next";
import MyBooksPage from "@/source/components/books/MyBooksPage";
import UserProvider from "@/source/components/providers/UserProvider";

export const metadata: Metadata = {
  title: "My books",
  description: "Your loan, your library and your borrowing history.",
  robots: { index: false },
};

export default function Page() {
  return (
    <UserProvider skeleton="list">
      <MyBooksPage />
    </UserProvider>
  );
}
