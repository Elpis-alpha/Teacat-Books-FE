import type { Metadata } from "next";
import { HomePage } from "@/source/components/home/HomePage";
import { JsonLd } from "@/source/components/seo/JsonLd";
import { abs, pageMeta, siteName } from "@/source/lib/seo";
import { getHomeData } from "@/source/components/home/getHomeData";

/** Same as HOME_REVALIDATE in getHomeData (segment config must be a literal). */
export const revalidate = 120;

const description =
  "A lending library for independent fiction. Every book has a fixed number of numbered copies: borrow one free for fourteen days, or buy the book and keep it.";

export const metadata: Metadata = pageMeta({
  title: "Teacat Books: borrow or buy independent fiction",
  description,
  path: "/",
  absolute: true,
});

export default async function Home() {
  const data = await getHomeData();
  return (
    <>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Organization",
            name: siteName,
            url: abs("/"),
            logo: abs("/apple-touch-icon.png"),
          },
          {
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: siteName,
            url: abs("/"),
            potentialAction: {
              "@type": "SearchAction",
              target: { "@type": "EntryPoint", urlTemplate: `${abs("/books")}?q={search_term_string}` },
              "query-input": "required name=search_term_string",
            },
          },
        ]}
      />
      <HomePage data={data} />
    </>
  );
}
