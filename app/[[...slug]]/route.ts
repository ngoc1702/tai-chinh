import { readFile } from "node:fs/promises";
import path from "node:path";
import manifestData from "@/content/matchwise/manifest.json";
import searchData from "@/content/matchwise/search.json";
import kitData from "@/content/matchwise/kits.json";
import { legacySecurityHeaders } from "@/lib/security-headers";
import { observeRequest } from "@/lib/request-observer";

const manifest: Record<string, string> = manifestData;
const kits: Record<string, { leagues: string[]; sponsors: string[]; placements: string[]; type: string }> = kitData;
const directory = path.join(process.cwd(), "content", "matchwise", "pages");

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]!);
}

function withMain(html: string, content: string, title: string) {
  return html
    .replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escapeHtml(title)} – Matchwise</title>`)
    .replace(/<main\b[^>]*>[\s\S]*?<\/main>/i, () => `<main id="main">${content}</main>`);
}

function searchPage(html: string, query: string) {
  const words = query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const results = searchData.filter((entry) => {
    const searchable = (entry.title + " " + entry.excerpt).toLocaleLowerCase();
    return words.every((word) => searchable.includes(word));
  });
  const cards = results.map((entry) => `<article class="card">
    <h2><a href="${escapeHtml(entry.path)}">${entry.title}</a></h2>
    <p class="muted">${escapeHtml(entry.excerpt)}</p>
    <a class="btn btn--blue" href="${escapeHtml(entry.path)}">Read more</a>
  </article>`).join("\n");
  html = withMain(html, `<div class="page-head"><div class="wrap">
    <h1>Search results for: ${escapeHtml(query)}</h1>
    <p>${results.length} ${results.length === 1 ? "result" : "results"}</p>
    </div></div><div class="wrap section"><div class="grid3">
    ${cards || '<p class="empty">No results found. Try a team, sport or academy topic.</p>'}
    </div></div>`, "Search");
  return html.replace(/(<input\b[^>]*name="s"[^>]*value=")[^"]*/g, (_match, prefix: string) => prefix + escapeHtml(query));
}

function filterKits(html: string, params: URLSearchParams) {
  const active = ["league", "sponsor", "place", "type"].some((key) => params.get(key));
  if (active) {
    let count = 0;
    html = html.replace(/<a class="kcard" href="([^"]+)"[\s\S]*?<\/a>/g, (card, url: string) => {
      const kit = kits[url];
      if (!kit) return card;
      if (params.get("league") && !kit.leagues.includes(params.get("league")!)) return "";
      if (params.get("sponsor") && !kit.sponsors.includes(params.get("sponsor")!)) return "";
      if (params.get("place") && !kit.placements.includes(params.get("place")!)) return "";
      if (params.get("type") && kit.type !== params.get("type")) return "";
      count++;
      return card;
    });
    if (!count) {
      html = html.replace(/(<div class="kgrid">)\s*(<\/div>)/, '$1<p class="empty">No kits match these filters. <a href="/kits/">Clear filters</a>.</p>$2');
    }
  }
  return html.replace(/<select name="([^"]+)"[\s\S]*?<\/select>/g, (select, name: string) => {
    const value = params.get(name);
    if (!value) return select;
    return select.replace(/\sselected(?:="selected")?/g, "").replace(/<option value="([^"]*)"/g, (option: string, optionValue: string) => option + (optionValue === value ? " selected" : ""));
  });
}

async function servePage(request: Request) {
  const url = new URL(request.url);
  const pathname = url.pathname === "/" ? "/" : url.pathname.replace(/\/$/, "") + "/";
  const isLogin = pathname === "/login/" || pathname === "/wp-login.php/";
  const filename = manifest[isLogin ? "/post-tip/" : pathname];
  let status = 200;
  let html = await readFile(path.join(directory, filename || manifest["/"]), "utf8");

  if (isLogin) {
    html = withMain(html, `<div class="page-head"><div class="wrap"><h1>Matchwise account</h1></div></div>
      <div class="wrap section narrow"><div class="card center">
      <h2>Sign-in is unavailable in this local copy</h2>
      <p>This is an HTML copy of the public website. Accounts, posting tips and voting require the original WordPress backend.</p>
      <a class="btn btn--blue" href="/">Back to Matchwise</a>
      </div></div>`, "Account");
  } else if (!filename) {
    status = 404;
    html = withMain(html, `<div class="page-head"><div class="wrap"><h1>Page not found</h1></div></div>
      <div class="wrap section narrow"><div class="card center"><p>This page is not available in the saved copy.</p>
      <a class="btn btn--blue" href="/">Back to Matchwise</a></div></div>`, "Page not found");
  } else if (pathname === "/" && url.searchParams.get("s")?.trim()) {
    html = searchPage(html, url.searchParams.get("s")!.trim().slice(0, 200));
  } else if (pathname === "/kits/") {
    html = filterKits(html, url.searchParams);
  }

  return new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      ...legacySecurityHeaders,
    },
  });
}

export async function GET(request: Request) {
  return observeRequest("matchwise", () => servePage(request));
}
