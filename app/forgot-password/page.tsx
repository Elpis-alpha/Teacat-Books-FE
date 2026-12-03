import type { Metadata } from "next";
import ForgotPassword from "@/source/components/signin/ForgotPassword";

export const metadata: Metadata = {
  title: "Reset your password",
  robots: { index: false },
};

export default function Page() {
  return <ForgotPassword />;
}
