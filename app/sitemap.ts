import type { MetadataRoute } from "next";
import manifest from "@/content/matchwise/manifest.json";
import fashionConfig from "@/templates/football-fashion/metadata.json";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    ...Object.keys(manifest).map((pathname) => pathname === "/" ? "/" : pathname.replace(/\/$/, "")),
    ...Object.keys(fashionConfig.pages).map((file) => fashionConfig.basePath + file),
  ];
  return [...new Set(paths)].map((pathname) => ({
    url: new URL(pathname, fashionConfig.origin).href,
  }));
}
