import { servePage } from "@/lib/html-pages";

/* Served from src/html/about.html, the original design */
export const dynamic = "force-dynamic";

export function GET() {
  return servePage("about.html");
}
