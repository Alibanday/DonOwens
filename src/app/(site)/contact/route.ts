import { servePage } from "@/lib/html-pages";

/* Served from src/html/contact.html, the original design */
export const dynamic = "force-dynamic";

export function GET() {
  return servePage("contact.html");
}
