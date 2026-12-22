import { htmlResponse, readPage, replaceBetween } from "@/lib/html-pages";
import { getPublishedFaqs } from "@/lib/site-data";
import { applyFaqs } from "@/lib/site-content";

/* Served from src/html/coaching-for-your-gym.html, the original design. Its FAQs are the "Gym coaching" group in Admin > FAQs. */
export const dynamic = "force-dynamic";

export async function GET() {
  const [page, faqs] = await Promise.all([readPage("coaching-for-your-gym.html"), getPublishedFaqs("GYM_COACHING")]);
  return htmlResponse(applyFaqs(page, faqs, replaceBetween));
}
