import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { CONTENT_TYPES, UPLOAD_DIR } from "@/lib/uploads";

/* Serves images uploaded from the dashboard. Only files inside the uploads folder, only images. */
export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path;
  if (!parts.every((p) => /^[A-Za-z0-9._-]+$/.test(p) && !p.startsWith("."))) {
    return new Response("Not found", { status: 404 });
  }
  const file = path.resolve(UPLOAD_DIR, ...parts);
  if (!file.startsWith(UPLOAD_DIR + path.sep)) return new Response("Not found", { status: 404 });
  const type = CONTENT_TYPES[path.extname(file).slice(1).toLowerCase()];
  if (!type) return new Response("Not found", { status: 404 });
  try {
    const info = await stat(file);
    if (!info.isFile()) return new Response("Not found", { status: 404 });
    const body = await readFile(file);
    return new Response(body, {
      headers: {
        "Content-Type": type,
        "Content-Length": String(info.size),
        // File names are unique, so they never change
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
