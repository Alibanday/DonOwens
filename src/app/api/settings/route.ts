import { getPublicSiteSettings } from "@/lib/site-data";
import { ok } from "@/lib/api";

export async function GET() {
  const settings = await getPublicSiteSettings();
  return ok(settings);
}
