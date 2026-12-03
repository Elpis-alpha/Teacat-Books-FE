import type { Metadata } from "next";
import { Atkinson_Hyperlegible } from "next/font/google";
import { cookies } from "next/headers";
import ReaderRoot from "@/source/components/read/ReaderRoot";
import { parseReaderSettings, READ_THEME_COOKIE } from "@/source/helpers/read";

export const metadata: Metadata = { robots: { index: false, follow: false } };

// A reader-only typeface option; loaded only when chosen.
const atkinson = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--ff-atkinson",
  preload: false,
});

export default async function ReadLayout({ children }: { children: React.ReactNode }) {
  const store = await cookies();
  const settings = parseReaderSettings(store.get(READ_THEME_COOKIE)?.value);
  return (
    <ReaderRoot initial={settings} fontClassName={atkinson.variable}>
      {children}
    </ReaderRoot>
  );
}
