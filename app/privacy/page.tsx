import type { Metadata } from "next";
import { pageMeta } from "@/source/lib/seo";
import LegalLayout from "@/source/components/legal/LegalLayout";
import PrivacyPolicyContent from "@/source/components/legal/PrivacyPolicyContent";

export const metadata: Metadata = pageMeta({
  title: "Privacy Policy",
  description:
    "How Teacat Books collects and uses your information.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <LegalLayout title="Privacy Policy" updated={new Date("2026-09-08")}>
      <PrivacyPolicyContent />
    </LegalLayout>
  );
}
