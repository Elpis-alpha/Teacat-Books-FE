import type { Metadata } from "next";
import { privateMeta } from "@/source/lib/seo";
import ForgotPassword from "@/source/components/signin/ForgotPassword";

export const metadata: Metadata = privateMeta("Reset your password");

export default function Page() {
  return <ForgotPassword />;
}
