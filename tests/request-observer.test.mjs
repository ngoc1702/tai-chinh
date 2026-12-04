import assert from "node:assert/strict";
import { test } from "node:test";
import { observeRequest } from "../lib/request-observer.ts";

test("HTML remains unchanged, is not cached and has a matching request log", async (t) => {
  const info = t.mock.method(console, "info", () => {});
  const html = "<html><title>Example</title><body>Original page</body></html>";
  const response = await observeRequest("football-fashion", async () => new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  }));
  assert.equal(await response.text(), html);
  for (const name of ["Cache-Control", "CDN-Cache-Control", "Vercel-CDN-Cache-Control"]) {
    assert.equal(response.headers.get(name), "no-store");
  }
  const entry = JSON.parse(info.mock.calls[0].arguments[0]);
  assert.equal(entry.requestId, response.headers.get("X-Request-ID"));
  assert.deepEqual(Object.keys(entry).sort(), ["durationMs", "event", "requestId", "route", "status"]);
  assert.equal(entry.status, 200);
});

test("immutable redirect headers can be copied without changing the destination", async (t) => {
  t.mock.method(console, "info", () => {});
  const response = await observeRequest("football-fashion", async () => Response.redirect("https://example.com/template", 302));
  assert.equal(response.status, 302);
  assert.equal(response.headers.get("Location"), "https://example.com/template");
  assert.equal(response.headers.get("Cache-Control"), "no-store");
});

test("assets retain their content type, body and revalidation policy", async (t) => {
  const info = t.mock.method(console, "info", () => {});
  const response = await observeRequest("football-fashion", async () => new Response("body{}", {
    headers: { "Content-Type": "text/css", "Cache-Control": "no-cache" },
  }));
  assert.equal(await response.text(), "body{}");
  assert.equal(response.headers.get("Cache-Control"), "no-cache");
  assert.equal(info.mock.callCount(), 0);
});

test("unexpected failures are logged and return a generic, uncacheable 500", async (t) => {
  const error = t.mock.method(console, "error", () => {});
  const response = await observeRequest("matchwise", async () => {
    throw new Error("private details must not be returned or logged");
  });
  assert.equal(response.status, 500);
  assert.equal(await response.text(), "Internal server error");
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  const entry = JSON.parse(error.mock.calls[0].arguments[0]);
  assert.equal(entry.event, "request_error");
  assert.equal(entry.requestId, response.headers.get("X-Request-ID"));
  assert(!JSON.stringify(entry).includes("private details"));
});
