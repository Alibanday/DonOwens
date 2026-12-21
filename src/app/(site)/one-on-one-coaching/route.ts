import { servePage } from "@/lib/html-pages";

/* Served from src/html/one-on-one-coaching.html, the original design */
export const dynamic = "force-dynamic";

export function GET() {
  return servePage("one-on-one-coaching.html");
}
