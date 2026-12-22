import { htmlResponse, readPage, replaceBetween } from "@/lib/html-pages";
import { getPublishedFaqs } from "@/lib/site-data";
import { applyFaqs } from "@/lib/site-content";

/*
 * Home page, served from src/html/index.html: the original design (hero scenes,
 * stacking service cards, scroll animations). FAQs (General) and the client story come from the dashboard.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const [page, faqs] = await Promise.all([readPage("index.html"), getPublishedFaqs("GENERAL")]);
  return htmlResponse(applyFaqs(page, faqs, replaceBetween));
}
