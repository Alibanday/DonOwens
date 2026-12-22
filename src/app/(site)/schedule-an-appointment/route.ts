import { htmlResponse, readPage, replaceBetween } from "@/lib/html-pages";
import { getPublishedFaqs } from "@/lib/site-data";
import { applyFaqs } from "@/lib/site-content";

/* Served from src/html/schedule-an-appointment.html, the original design. Its FAQs are the "Schedule an appointment" group in Admin > FAQs. */
export const dynamic = "force-dynamic";

export async function GET() {
  const [page, faqs] = await Promise.all([readPage("schedule-an-appointment.html"), getPublishedFaqs("BOOKING")]);
  return htmlResponse(applyFaqs(page, faqs, replaceBetween));
}
