import type { Metadata } from "next";
import { DeskFrame } from "@/source/components/desk/DeskFrame";

export const metadata: Metadata = {
  title: { default: "Admin office", template: "%s | Admin office | Teacat Books" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <DeskFrame desk="admin">{children}</DeskFrame>;
}
