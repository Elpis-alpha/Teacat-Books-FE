import type { Metadata } from "next";
import Styleguide from "./Styleguide";

export const metadata: Metadata = {
  title: "Styleguide",
  robots: { index: false, follow: false },
};

export default function StyleguidePage() {
  return <Styleguide />;
}
