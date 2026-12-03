import type { Metadata } from "next";
import { DeskFrame } from "@/source/components/desk/DeskFrame";

export const metadata: Metadata = {
  title: { default: "Author desk", template: "%s | Author desk | Teacat Books" },
  robots: { index: false, follow: false },
};

export default function AuthorLayout({ children }: { children: React.ReactNode }) {
  return <DeskFrame desk="author">{children}</DeskFrame>;
}
