import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

const base = new URL(process.argv[2] || "http://localhost:3000");
const metadata = JSON.parse(await readFile(new URL("../templates/football-fashion/metadata.json", import.meta.url), "utf8"));
const profiles = [
  { "User-Agent": "Mozilla/5.0", "Accept-Language": "vi-VN,vi;q=0.9" },
  { "User-Agent": "Mozilla/5.0", "Accept-Language": "en-US,en;q=0.9" },
  { "User-Agent": "AdsBot-Google (+http://www.google.com/adsbot.html)", "Accept-Language": "en-US" },
];
const digest = (text) => createHash("sha256").update(text).digest("hex");
const pages = ["/", "/tips", "/kits?league=premier-league", "/academy",
  ...Object.keys(metadata.pages).map((file) => metadata.basePath + file)];

async function get(path, headers = {}) {
  return fetch(new URL(path, base), { headers, redirect: "manual", signal: AbortSignal.timeout(20000) });
}

for (const path of pages) {
  const results = await Promise.all(profiles.map(async (headers) => {
    const response = await get(path, headers);
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get("Cache-Control"), "no-store", path);
    assert.match(response.headers.get("X-Request-ID") || "", /^[a-f0-9-]{36}$/, path);
    const csp = response.headers.get("Content-Security-Policy") || "";
    assert(csp.includes("object-src 'none'"), path);
    const html = await response.text();
    const file = path.startsWith(metadata.basePath) ? path.slice(metadata.basePath.length) : null;
    if (file) assert(html.includes(`<title>${metadata.pages[file].title}</title>`), path);
    return digest(html);
  }));
  assert.equal(new Set(results).size, 1, `Content differs by user agent or language: ${path}`);
}

for (const file of ["template.js", "template.css", metadata.image]) {
  const response = await get(metadata.basePath + file);
  assert.equal(response.status, 200, file);
  assert.equal(response.headers.get("Cache-Control"), "no-cache", file);
}
const redirect = await get(metadata.basePath.replace(/\/$/, ""));
assert.equal(redirect.status, 302);
assert.equal(new URL(redirect.headers.get("Location"), base).pathname, metadata.basePath + "index.html");
assert.equal(redirect.headers.get("Cache-Control"), "no-store");
for (const path of ["/missing-delivery-check", metadata.basePath + "missing.html", metadata.basePath + ".hidden.json"]) {
  const response = await get(path);
  assert.equal(response.status, 404, path);
  assert.equal(response.headers.get("Cache-Control"), "no-store", path);
}
const attack = await get('/?s=%22%3E%3Cscript%3Ealert(1)%3C%2Fscript%3E');
assert.equal(attack.status, 200);
assert(!(await attack.text()).includes("<script>alert(1)</script>"));
console.log(`PASS: ${pages.length} pages return identical HTML for all three profiles; metadata, CSP, cache, assets, redirects, 404 and search checks passed.`);
