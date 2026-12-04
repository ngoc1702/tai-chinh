import type { MetadataRoute } from "next";
import fashionConfig from "@/templates/football-fashion/metadata.json";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: new URL("/sitemap.xml", fashionConfig.origin).href,
  };
}
