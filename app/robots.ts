import type { MetadataRoute } from "next";
import { host } from "@/source/config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/author", "/my-books", "/profile", "/read", "/signin", "/forgot-password", "/styleguide"],
    },
    sitemap: `${host.replace(/\/$/, "")}/sitemap.xml`,
  };
}
