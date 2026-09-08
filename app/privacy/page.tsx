import LegalLayout from "@/source/components/legal/LegalLayout";
import PrivacyPolicyContent from "@/source/components/legal/PrivacyPolicyContent";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Teacat Books collects and uses your information.",
};

export default function PrivacyPage() {
  return (
    <LegalLayout title="Privacy Policy" updated={new Date("2026-09-08")}>
      <PrivacyPolicyContent />
    </LegalLayout>
  );
}
