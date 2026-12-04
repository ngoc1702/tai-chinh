import { randomUUID } from "node:crypto";

type RouteName = "matchwise" | "football-fashion";

export async function observeRequest(
  route: RouteName,
  serve: () => Promise<Response>,
) {
  const requestId = randomUUID();
  const started = performance.now();
  let response: Response;
  let failed = false;

  try {
    response = await serve();
  } catch {
    failed = true;
    response = new Response("Internal server error", {
      status: 500,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  // Redirect responses have immutable headers; copy instead of mutating them.
  const headers = new Headers(response.headers);
  headers.set("X-Request-ID", requestId);
  const isHtml = headers.get("Content-Type")?.startsWith("text/html");
  if (isHtml || response.status >= 300) {
    headers.set("Cache-Control", "no-store");
    headers.set("CDN-Cache-Control", "no-store");
    headers.set("Vercel-CDN-Cache-Control", "no-store");
  }

  if (isHtml || response.status >= 300) {
    // Deliberately omit IPs, cookies, user agents, URLs and search terms.
    const entry = JSON.stringify({
      event: failed ? "request_error" : "request_complete",
      route,
      requestId,
      status: response.status,
      durationMs: Math.round(performance.now() - started),
    });
    if (response.status >= 500) console.error(entry);
    else console.info(entry);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
