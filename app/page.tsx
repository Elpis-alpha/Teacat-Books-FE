import type { Metadata } from "next";
import { HomePage } from "@/source/components/home/HomePage";
import { getHomeData } from "@/source/components/home/getHomeData";

/** Same as HOME_REVALIDATE in getHomeData (segment config must be a literal). */
export const revalidate = 120;

const description =
  "A lending library for independent fiction. Every book has a fixed number of numbered copies: borrow one free for fourteen days, or buy the book and keep it.";

export const metadata: Metadata = {
  title: { absolute: "Teacat Books: borrow or buy independent fiction" },
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    title: "Teacat Books: borrow or buy independent fiction",
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: "Teacat Books: borrow or buy independent fiction",
    description,
  },
};

export default async function Home() {
  const data = await getHomeData();
  return <HomePage data={data} />;
}
