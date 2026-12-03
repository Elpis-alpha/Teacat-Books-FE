import type { Metadata } from "next";
import { privateMeta } from "@/source/lib/seo";
import Styleguide from "./Styleguide";

export const metadata: Metadata = privateMeta("Styleguide");

export default function StyleguidePage() {
  return <Styleguide />;
}
