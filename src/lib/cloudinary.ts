import { createHash } from "node:crypto";

/*
 * Image hosting on Cloudinary, used by the dashboard's image upload when its keys are set.
 * Set either CLOUDINARY_URL (cloudinary://API_KEY:API_SECRET@CLOUD_NAME, as shown on the
 * Cloudinary dashboard) or CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.
 * Server only: the secret never reaches the browser.
 */
type CloudinaryConfig = { cloudName: string; apiKey: string; apiSecret: string };

export function cloudinaryConfig(): CloudinaryConfig | null {
  const url = process.env.CLOUDINARY_URL?.trim();
  if (url) {
    try {
      const u = new URL(url);
      if (u.protocol === "cloudinary:" && u.hostname && u.username && u.password) {
        return {
          cloudName: u.hostname,
          apiKey: decodeURIComponent(u.username),
          apiSecret: decodeURIComponent(u.password),
        };
      }
    } catch {
      /* fall through to the separate settings */
    }
  }
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  return cloudName && apiKey && apiSecret ? { cloudName, apiKey, apiSecret } : null;
}

/**
 * Uploads one image and returns its web address. The address asks Cloudinary for the best
 * format and quality for each browser (f_auto,q_auto), so pages load lighter images.
 */
export async function uploadToCloudinary(
  cfg: CloudinaryConfig,
  bytes: Uint8Array,
  opts: { folder: string; publicId: string; type: string },
): Promise<string> {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  // Signed upload: the parameters in alphabetical order, then the secret, hashed with SHA-1
  const params: Record<string, string> = { folder: opts.folder, public_id: opts.publicId, timestamp };
  const toSign = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  const signature = createHash("sha1").update(toSign + cfg.apiSecret).digest("hex");

  const form = new FormData();
  form.append("file", new Blob([Buffer.from(bytes)], { type: opts.type }));
  for (const [k, v] of Object.entries(params)) form.append(k, v);
  form.append("api_key", cfg.apiKey);
  form.append("signature", signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.cloudName)}/image/upload`, {
    method: "POST",
    body: form,
  });
  const json = (await res.json().catch(() => null)) as { secure_url?: string; error?: { message?: string } } | null;
  if (!res.ok || !json?.secure_url) {
    throw new Error(`Cloudinary upload failed: ${json?.error?.message ?? res.status}`);
  }
  return json.secure_url.replace("/image/upload/", "/image/upload/f_auto,q_auto/");
}
