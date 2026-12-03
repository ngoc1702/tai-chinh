import { readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const directory = fileURLToPath(new URL("../templates/football-fashion/", import.meta.url));
const config = JSON.parse(await readFile(path.join(directory, "metadata.json"), "utf8"));
const origin = new URL(config.origin);
if (!/^https?:$/.test(origin.protocol) || origin.username || origin.password || origin.pathname !== "/") {
  throw new Error("metadata.json origin must be an HTTP(S) origin without credentials or a path.");
}
const base = new URL(config.basePath, origin);
await stat(path.join(directory, config.image));
const image = new URL(config.image, base).href;
const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[character]);
const attribute = (tag, name) => tag.match(new RegExp(`\\b${name}\\s*=\\s*(["'])(.*?)\\1`, "i"))?.[2].toLowerCase() || "";

for (const [filename, metadata] of Object.entries(config.pages)) {
  if (path.basename(filename) !== filename || !filename.endsWith(".html")) {
    throw new Error("Each metadata page must name a local HTML file.");
  }
  const file = path.join(directory, filename);
  const html = await readFile(file, "utf8");
  const canonical = new URL(filename, base).href;
  const tags = [
    '<meta charset="utf-8">',
    `<title>${escape(metadata.title)}</title>`,
    `<meta name="description" content="${escape(metadata.description)}">`,
    '<meta name="robots" content="index, follow, max-image-preview:large">',
    `<link rel="canonical" href="${escape(canonical)}">`,
    '<meta property="og:locale" content="vi_VN">',
    '<meta property="og:type" content="website">',
    `<meta property="og:site_name" content="${escape(config.siteName)}">`,
    `<meta property="og:title" content="${escape(metadata.title)}">`,
    `<meta property="og:description" content="${escape(metadata.description)}">`,
    `<meta property="og:url" content="${escape(canonical)}">`,
    `<meta property="og:image" content="${escape(image)}">`,
    `<meta property="og:image:alt" content="${escape(config.imageAlt)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${escape(metadata.title)}">`,
    `<meta name="twitter:description" content="${escape(metadata.description)}">`,
    `<meta name="twitter:image" content="${escape(image)}">`,
    `<meta name="twitter:image:alt" content="${escape(config.imageAlt)}">`,
  ].join("\n");
  const updated = html.replace(/<head\b([^>]*)>([\s\S]*?)<\/head>/i, (_match, attrs, head) => {
    const cleaned = head
      .replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, "")
      .replace(/<meta\b[^>]*>/gi, (tag) => {
        const name = attribute(tag, "name");
        const property = attribute(tag, "property");
        return /\bcharset\s*=/i.test(tag) || ["description", "robots", "msapplication-tileimage"].includes(name) ||
          name.startsWith("twitter:") || property.startsWith("og:") || property.startsWith("article:") ? "" : tag;
      })
      .replace(/<link\b[^>]*>/gi, (tag) => ["canonical", "next", "prev"].includes(attribute(tag, "rel")) ? "" : tag)
      .replace(/<!--[^>]*Yoast SEO[^>]*-->/gi, "")
      .trimStart();
    return `<head${attrs}>\n${tags}\n${cleaned}</head>`;
  });
  await writeFile(file, updated);
}

console.log(`Updated metadata for ${Object.keys(config.pages).length} fashion pages at ${base.href}`);
