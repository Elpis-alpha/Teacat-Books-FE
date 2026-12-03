import LegalLayout from "@/source/components/legal/LegalLayout";
import TermsContent from "@/source/components/legal/TermsContent";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description: "The terms that govern your use of Teacat Books.",
};

export default function TermsPage() {
  return (
    <LegalLayout title="Terms and Conditions" updated={new Date("2026-09-08")}>
      <TermsContent />
    </LegalLayout>
  );
}
