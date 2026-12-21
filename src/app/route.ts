import { escapeHtml, htmlResponse, readPage, replaceBetween } from "@/lib/html-pages";
import { getPublishedFaqs } from "@/lib/site-data";

/*
 * Home page, served from src/html/index.html: the original design (hero scenes,
 * stacking service cards, scroll animations). FAQs come from Admin > FAQs.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const [page, faqs] = await Promise.all([readPage("index.html"), getPublishedFaqs("GENERAL")]);
  let html = page;

  if (faqs.length > 0) {
    const items = faqs
      .map((faq, i) => {
        const n = i + 1;
        const open = i === 0;
        return `        <div class="faq-item${open ? " open" : ""}" data-reveal>
          <button class="faq-q" type="button" aria-expanded="${open}" aria-controls="fa${n}" id="fq${n}">${escapeHtml(faq.question)}<span class="faq-ico"><i data-lucide="plus"></i></span></button>
          <div class="faq-a" id="fa${n}" role="region" aria-labelledby="fq${n}"><div><p>${escapeHtml(faq.answer)}</p></div></div>
        </div>`;
      })
      .join("\n");
    const ld = faqs
      .map(
        (faq) =>
          "    " +
          JSON.stringify({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: { "@type": "Answer", text: faq.answer },
          }).replace(/</g, "\\u003c")
      )
      .join(",\n");
    html = replaceBetween(html, "<!--FAQ_ITEMS_START-->", "<!--FAQ_ITEMS_END-->", items);
    html = replaceBetween(html, "/*FAQ_LD_START*/", "/*FAQ_LD_END*/", ld);
  } else {
    html = replaceBetween(html, "<!--FAQ_ITEMS_START-->", "<!--FAQ_ITEMS_END-->", null);
    html = replaceBetween(html, "/*FAQ_LD_START*/", "/*FAQ_LD_END*/", null);
  }

  return htmlResponse(html);
}
