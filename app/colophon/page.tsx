import type { Metadata } from "next";
import { pageMeta } from "@/source/lib/seo";
import ColophonContent from "@/source/components/legal/ColophonContent";
import LegalLayout from "@/source/components/legal/LegalLayout";

export const metadata: Metadata = pageMeta({
  title: "Colophon",
  description:
    "What Teacat Books is, the typefaces it is set in and where its photographs come from.",
  path: "/colophon",
});

export default function ColophonPage() {
  return (
    <LegalLayout title="Colophon" description="How this library is made.">
      <ColophonContent />
    </LegalLayout>
  );
}
