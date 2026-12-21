import { escapeHtml, htmlResponse, readPage } from "@/lib/html-pages";
import { getShopProducts } from "@/lib/shop";
import { productCards } from "@/lib/shop-html";

/* The shop: every product published in Admin > Products, in the site's design */
export const dynamic = "force-dynamic";

export async function GET() {
  const [page, products] = await Promise.all([readPage("shop.html"), getShopProducts()]);

  const cats = new Map<string, { label: string; count: number }>();
  for (const p of products) {
    const key = p.category.toLowerCase();
    const c = cats.get(key) ?? { label: p.category, count: 0 };
    c.count++;
    cats.set(key, c);
  }
  const filters = [
    `<button class="filter" type="button" data-filter="all" aria-pressed="true">All <span>${products.length}</span></button>`,
    ...[...cats.entries()].map(
      ([key, c]) =>
        `<button class="filter" type="button" data-filter="${escapeHtml(key)}" aria-pressed="false">${escapeHtml(c.label)} <span>${c.count}</span></button>`
    ),
  ].join("");

  const empty = products.length
    ? ""
    : `<div class="shop-empty">
      <span class="ico-box"><i data-lucide="package-open"></i></span>
      <h2>New products coming soon</h2>
      <p>Don is adding equipment to the shop. Call or send a message to ask about anything you need.</p>
      <a class="btn" href="/contact">Ask Don<span class="btn-ico"><i data-lucide="arrow-right"></i><i data-lucide="arrow-right"></i></span></a>
    </div>`;

  const ld = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: products.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `https://www.donowensfitness.com/shop/${p.slug}`,
      name: p.name,
    })),
  };

  const html = page
    .split("<!--HEAD_EXTRA-->").join(`<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`)
    .split("<!--SHOP_FILTERS-->").join(filters)
    .split("<!--SHOP_COUNT-->").join(`${products.length} ${products.length === 1 ? "product" : "products"}`)
    .split("<!--SHOP_GRID-->").join("\n" + productCards(products) + "\n    ")
    .split("<!--SHOP_EMPTY-->").join(empty);
  return htmlResponse(html);
}
