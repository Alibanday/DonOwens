import { htmlResponse, readPage, replaceBetween } from "@/lib/html-pages";
import { getPublishedFaqs } from "@/lib/site-data";
import { applyFaqs } from "@/lib/site-content";

/* Served from src/html/one-on-one-coaching.html, the original design. Its FAQs are the "One on one" group in Admin > FAQs. */
export const dynamic = "force-dynamic";

export async function GET() {
  const [page, faqs] = await Promise.all([readPage("one-on-one-coaching.html"), getPublishedFaqs("ONE_ON_ONE")]);
  return htmlResponse(applyFaqs(page, faqs, replaceBetween));
}
