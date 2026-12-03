import type { Metadata } from "next";
import { privateMeta } from "@/source/lib/seo";
import { Suspense } from "react";
import SignInModal from "@/source/components/signin/SignInModal";

export const metadata: Metadata = privateMeta("Sign in");

export default function Page() {
  return (
    <Suspense fallback={null}>
      <SignInModal />
    </Suspense>
  );
}
