import { readFile } from "node:fs/promises";
import path from "node:path";
import { fashionSecurityHeaders } from "@/lib/security-headers";
import { observeRequest } from "@/lib/request-observer";

const templateRoot = path.join(process.cwd(), "templates", "football-fashion");
const contentTypes: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".eot": "application/vnd.ms-fontobject",
};

type TemplateContext = { params: Promise<{ asset?: string[] }> };

async function serveTemplate(
  request: Request,
  { params }: TemplateContext,
) {
  const { asset = [] } = await params;
  if (!asset.length) {
    return Response.redirect(new URL("/templates/football-fashion/index.html", request.url));
  }

  const filename = path.resolve(templateRoot, ...asset);
  const relative = path.relative(templateRoot, filename);
  const contentType = contentTypes[path.extname(filename).toLowerCase()];
  if (
    !contentType || relative.startsWith("..") || path.isAbsolute(relative) ||
    asset.some((segment) => segment.startsWith(".") || /[\\/:\0]/.test(segment))
  ) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const contents = await readFile(filename );
    return new Response(new Uint8Array(contents), {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-cache",
        "X-Content-Type-Options": "nosniff",
        ...(contentType.startsWith("text/html") ? fashionSecurityHeaders : {}),
      },
    });
  } catch (error) {
    if (["ENOENT", "EISDIR", "ENOTDIR"].includes((error as NodeJS.ErrnoException).code || "")) {
      return new Response("Not found", { status: 404 });
    }
    throw error;
  }
}

export async function GET(request: Request, context: TemplateContext) {
  return observeRequest("football-fashion", () => serveTemplate(request, context));
}
