import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const origin = "https://1cwinzz.com";
const root = process.cwd();
const cache = path.join(root, ".clone-source", "cache");
const output = path.join(root, "content", "matchwise");
const assets = new Map();
const pages = new Map();
const failures = [];
const emojiPattern = /\p{Regional_Indicator}{2}|\p{Emoji_Presentation}(?:\uFE0F|\p{Emoji_Modifier})?(?:[\u{E0020}-\u{E007E}]+\u{E007F})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*|\p{Extended_Pictographic}\uFE0F/gu;
const emojiAssets = new Map();
const hash = (value) => createHash("sha256").update(value).digest("hex").slice(0, 20);
const decode = (value) => value.replace(/&(?:amp|#0*38|#x0*26);/gi, "&");
const text = (value) => value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

await mkdir(cache, { recursive: true });
await mkdir(path.join(output, "pages"), { recursive: true });

async function download(url) {
  const file = path.join(cache, hash(url));
  try { return await readFile(file); } catch {}
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = Buffer.from(await response.arrayBuffer());
      await writeFile(file, data);
      return data;
    } catch (error) {
      if (attempt === 2) throw error;
    }
  }
}

async function pool(items, task, concurrency = 5) {
  let cursor = 0;
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (cursor < items.length) await task(items[cursor++]);
  }));
}

function pagePath(value, base = origin) {
  try {
    const url = new URL(decode(value), base);
    if (url.origin !== origin || url.search || /\.[a-z0-9]+$/i.test(url.pathname)) return null;
    if (/\/(?:wp-|cdn-cgi\/|feed(?:\/|$))/.test(url.pathname)) return null;
    return url.pathname === "/" ? "/" : url.pathname.replace(/\/$/, "") + "/";
  } catch { return null; }
}

function registerAsset(value, base) {
  try {
    const url = new URL(decode(value.trim().replace(/^["']|["']$/g, "")), base);
    if (!/^https?:$/.test(url.protocol)) return;
    if (url.origin !== origin || !url.pathname.startsWith("/wp-content/")) return;
    url.search = "";
    url.hash = "";
    const local = "/matchwise" + url.pathname;
    assets.set(url.href, local);
  } catch {}
}

function collectAssets(html, base) {
  const clean = html.replace(/<script\b[\s\S]*?<\/script>/gi, "");
  for (const match of clean.matchAll(/(?:src|poster)\s*=\s*["']([^"']+)["']/gi)) registerAsset(match[1], base);
  for (const match of clean.matchAll(/srcset\s*=\s*["']([^"']+)["']/gi)) {
    for (const item of match[1].split(",")) registerAsset(item.trim().split(/\s+/)[0], base);
  }
  for (const match of clean.matchAll(/<link\b[^>]*>/gi)) {
    if (/rel=["'](?:stylesheet|preload|icon)["']/i.test(match[0])) {
      const href = match[0].match(/href=["']([^"']+)["']/i)?.[1];
      if (href) registerAsset(href, base);
    }
  }
  for (const match of clean.matchAll(/url\(([^)]+)\)/gi)) registerAsset(match[1], base);
}

const sitemap = (await download(origin + "/wp-sitemap.xml")).toString();
const maps = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
const queue = new Set(["/", "/tips/", "/kits/", "/matches/", "/tipsters/", "/academy/"]);
await pool(maps, async (url) => {
  const xml = (await download(url)).toString();
  for (const match of xml.matchAll(/<loc>(.*?)<\/loc>/g)) {
    const pathname = pagePath(match[1]);
    if (pathname) queue.add(pathname);
  }
});

// Keep the initial home capture so all visual comparisons use the same snapshot.
try { pages.set("/", await readFile(path.join(root, ".clone-source", "home.html"), "utf8")); } catch {}
const visited = new Set();
while (queue.size) {
  const batch = [...queue].filter((url) => !visited.has(url));
  queue.clear();
  if (!batch.length) break;
  console.log(`Downloading ${batch.length} public pages (${visited.size} already checked)...`);
  await pool(batch, async (pathname) => {
    visited.add(pathname);
    try {
      const html = pages.get(pathname) || (await download(origin + pathname)).toString();
      if (!/<html[\s>]/i.test(html)) throw new Error("Not an HTML document");
      pages.set(pathname, html);
      collectAssets(html, origin + pathname);
      for (const match of html.matchAll(/<a\b[^>]*href=["']([^"']+)["']/gi)) {
        const linked = pagePath(match[1], origin + pathname);
        if (linked && !visited.has(linked)) queue.add(linked);
      }
    } catch (error) {
      failures.push({ url: origin + pathname, error: error.message });
    }
  });
}

// WordPress replaces these characters with its emoji SVGs after page load.
// Render the same SVGs ahead of time so the copy also works without a CDN.
for (const source of pages.values()) {
  const markup = source.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, "");
  for (const node of markup.split(/<[^>]*>/g)) {
    for (const [emoji] of node.matchAll(emojiPattern)) {
      const code = [...emoji.replace(/\uFE0F/g, "")].map((character) => character.codePointAt(0).toString(16)).join("-");
      const local = `/matchwise/emoji/${code}.svg`;
      emojiAssets.set(emoji, local);
      assets.set(`https://s.w.org/images/core/emoji/17.0.2/svg/${code}.svg`, local);
    }
  }
}
registerAsset(origin + "/wp-content/themes/matchwise/assets/js/main.js", origin);
const fetchedAssets = new Set();
while (true) {
  const pending = [...assets].filter(([url]) => !fetchedAssets.has(url));
  if (!pending.length) break;
  console.log(`Downloading ${pending.length} local assets...`);
  await pool(pending, async ([url, local]) => {
    fetchedAssets.add(url);
    try {
      let data = await download(url);
      if (url.endsWith(".css")) {
        for (const match of data.toString().matchAll(/url\(([^)]+)\)/gi)) registerAsset(match[1], url);
      }
      // The mirror has no WordPress backend. Keep the theme's UI behavior only.
      if (url.endsWith("/main.js")) {
        data = Buffer.from(data.toString().replace(/  \/\/ Kit fan rating\.[\s\S]*?(?=  \/\/ Tip form:)/, ""));
      }
      const file = path.join(root, "public", local);
      if (!file.startsWith(path.join(root, "public") + path.sep)) throw new Error("Invalid asset path");
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, data);
    } catch (error) { failures.push({ url, error: error.message }); }
  });
}

function localize(value) {
  return value.replace(/https?:\/\/1cwinzz\.com([^\s"'<>)]*)/g, (whole, suffix) => {
    const url = new URL(decode(suffix || "/"), origin);
    if (url.pathname.startsWith("/wp-content/")) return "/matchwise" + url.pathname;
    if (url.pathname === "/wp-login.php") return "/login/";
    if (url.pathname.startsWith("/wp-admin/")) return "/login/";
    return url.pathname + url.search + url.hash;
  });
}

function decodeEmail(encoded) {
  const key = parseInt(encoded.slice(0, 2), 16);
  return encoded.slice(2).match(/.{2}/g).map((byte) => String.fromCharCode(parseInt(byte, 16) ^ key)).join("");
}

function restoreEmails(html) {
  return html.replace(/<a\b[^>]*href=["'][^"']*\/cdn-cgi\/l\/email-protection#([a-f0-9]+)["'][^>]*>[\s\S]*?<\/a>/gi,
    (_match, encoded) => {
      const email = decodeEmail(encoded);
      return `<a href="mailto:${email}">${email}</a>`;
    }).replace(/<span\b[^>]*data-cfemail=["']([a-f0-9]+)["'][^>]*>[\s\S]*?<\/span>/gi,
      (_match, encoded) => decodeEmail(encoded));
}

const manifest = {};
const search = [];
const kits = {};
for (const [pathname, source] of pages) {
  let html = restoreEmails(source)
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<noscript>\s*<iframe\b[\s\S]*?<\/iframe>\s*<\/noscript>/gi, "")
    .replace(/<!--\s*(?:End )?Google Tag Manager\s*-->/g, "")
    .replace(/<link\b[^>]*(?:rel=["'](?:alternate|https:\/\/api\.w\.org\/|EditURI|shortlink)["'])[^>]*>/gi, "")
    .replace(/<meta\b[^>]*name=["'](?:google-site-verification|generator)["'][^>]*>/gi, "");
  html = localize(html).replace(/\sdata-nonce=["'][^"']*["']/gi, "");
  html = html.split(/(<[^>]*>)/g).map((node) => node.startsWith("<") ? node : node.replace(emojiPattern,
    (emoji) => `<img draggable="false" role="img" class="emoji" alt="${emoji}" src="${emojiAssets.get(emoji)}">`)).join("");
  html = html.replace("</head>", '<link rel="icon" href="/matchwise/favicon.svg" type="image/svg+xml">\n</head>');
  html = html.replace("</body>", '<script src="/matchwise/wp-content/themes/matchwise/assets/js/main.js"></script>\n</body>');
  const file = pathname === "/" ? "index.html" : pathname.slice(1, -1) + "/index.html";
  await mkdir(path.dirname(path.join(output, "pages", file)), { recursive: true });
  await writeFile(path.join(output, "pages", file), html);
  manifest[pathname] = file;

  const main = source.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] || "";
  const title = text(main.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || source.match(/<title>(.*?)<\/title>/)?.[1] || pathname);
  search.push({ path: pathname, title, excerpt: text(main.replace(/<svg\b[\s\S]*?<\/svg>/gi, "")).slice(title.length, title.length + 210).trim() });
  if (pathname.startsWith("/kit/")) {
    const facts = main.match(/<dl class="facts">([\s\S]*?)<\/dl>/)?.[1] || "";
    kits[pathname] = {
      leagues: [...main.matchAll(/href=["']https:\/\/1cwinzz\.com\/kits\/\?league=([^&"']+)/g)].map((m) => m[1]),
      sponsors: [...facts.matchAll(/href=["']https:\/\/1cwinzz\.com\/sponsor\/([^/]+)\//g)].map((m) => m[1]),
      placements: [...facts.matchAll(/<dt>Betting sponsor[^<]*?<\/dt>/g)].map((m) => {
        const label = text(m[0]).toLowerCase();
        return label.includes("front") ? "chest" : label.includes("back") ? "back" : label.includes("sleeve") ? "sleeve" : "shorts";
      }),
      type: pathname.match(/-(home|away|third)-kit\/$/)?.[1] || "",
    };
  }
}

await writeFile(path.join(output, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
await writeFile(path.join(output, "search.json"), JSON.stringify(search, null, 2) + "\n");
await writeFile(path.join(output, "kits.json"), JSON.stringify(kits, null, 2) + "\n");
const report = { source: origin, capturedAt: new Date().toISOString(), pages: pages.size, assets: fetchedAssets.size, failures };
await writeFile(path.join(output, "source.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
if (failures.length) process.exitCode = 1;
