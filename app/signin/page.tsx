import type { Metadata } from "next";
import { Suspense } from "react";
import SignInModal from "@/source/components/signin/SignInModal";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to Teacat Books or create an account.",
  robots: { index: false },
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <SignInModal />
    </Suspense>
  );
}
