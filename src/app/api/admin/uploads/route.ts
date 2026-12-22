import { mkdir, writeFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import path from "node:path";
import { requireAdmin } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";
import { IMAGE_TYPES, MAX_UPLOAD_BYTES, UPLOAD_DIR, sniffImage } from "@/lib/uploads";

/* Admin image upload: one or more images in a form field called "files", into "products" (default) or "blog" */
export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);

    const form = await request.formData();
    const files = form.getAll("files").filter((f): f is File => typeof f !== "string");
    if (files.length === 0) return fail("Choose at least one image.", 400);
    if (files.length > 12) return fail("Upload up to 12 images at a time.", 400);

    const area = form.get("folder") === "blog" ? "blog" : "products";
    const folder = path.join(UPLOAD_DIR, area);
    await mkdir(folder, { recursive: true });

    const urls: string[] = [];
    for (const file of files) {
      if (file.size > MAX_UPLOAD_BYTES) return fail(`"${file.name}" is over 8 MB. Use a smaller image.`, 413);
      const bytes = new Uint8Array(await file.arrayBuffer());
      const kind = sniffImage(bytes);
      if (!kind) return fail(`"${file.name}" isn't a JPG, PNG, WebP, GIF or AVIF image.`, 415);
      const name = `${Date.now().toString(36)}-${randomBytes(6).toString("hex")}.${IMAGE_TYPES[kind].ext}`;
      await writeFile(path.join(folder, name), bytes);
      urls.push(`/uploads/${area}/${name}`);
    }
    return ok({ urls }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
