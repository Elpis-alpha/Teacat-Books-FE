import type { MetadataRoute } from "next";
import { host } from "@/source/config";

/**
 * Private areas stay out of the index. `/profile` is the signed-in user's own
 * page; public author pages live under `/profile/<id>` and must stay crawlable,
 * so only the bare path (and its query-string variants) is blocked: `$` anchors
 * the end of the URL, which Google and Bing honour.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/author",
        "/my-books",
        "/profile$",
        "/profile?",
        "/read",
        "/signin",
        "/forgot-password",
        "/styleguide",
      ],
    },
    sitemap: `${host.replace(/\/$/, "")}/sitemap.xml`,
  };
}
