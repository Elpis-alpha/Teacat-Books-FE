import type { Metadata } from "next";
import ColophonContent from "@/source/components/legal/ColophonContent";
import LegalLayout from "@/source/components/legal/LegalLayout";

export const metadata: Metadata = {
  title: "Colophon",
  description: "What Teacat Books is, the typefaces it is set in and where its photographs come from.",
};

export default function ColophonPage() {
  return (
    <LegalLayout title="Colophon" description="How this library is made.">
      <ColophonContent />
    </LegalLayout>
  );
}
