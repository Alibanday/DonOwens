import { escapeHtml as e } from "@/lib/html-pages";
import { formatMoney, type ShopProduct } from "@/lib/shop";

/* HTML pieces for the shop pages, in the site's own markup and classes */

export const AVAILABILITY_TEXT: Record<ShopProduct["availability"], string> = {
  IN_STOCK: "In stock",
  LOW: "Low stock",
  OUT: "Sold out",
  MADE_TO_ORDER: "Made to order",
  QUOTE: "Price on request",
};

const arrow = '<span class="btn-ico"><i data-lucide="arrow-right"></i><i data-lucide="arrow-right"></i></span>';

/** What the cart needs to add one of this product with no options */
export function quickAddData(p: ShopProduct) {
  return JSON.stringify({
    productId: p.id,
    slug: p.slug,
    name: p.name,
    imageUrl: p.imageUrl,
    options: {},
    quantity: 1,
    unitPriceCents: p.priceCents ?? 0,
    maxQuantity: p.maxQuantity,
  });
}

export function lowestPrice(p: ShopProduct) {
  if (p.priceCents == null) return null;
  const extras = p.options.map((o) => Math.min(...o.values.map((v) => v.extraCents)));
  return p.priceCents + extras.reduce((a, b) => a + b, 0);
}

export function productCard(p: ShopProduct, order: number, newest: number) {
  const href = `/shop/${e(p.slug)}`;
  const price = lowestPrice(p);
  const hasRange = p.options.some((o) => o.values.some((v) => v.extraCents > 0));
  let action: string;
  if (!p.buyable) {
    action = `<a class="btn btn-light" href="${href}">${p.availability === "QUOTE" ? "Get a quote" : "View"}${arrow}</a>`;
  } else if (p.options.length > 0) {
    action = `<a class="btn btn-dark" href="${href}">Choose options${arrow}</a>`;
  } else {
    action = `<button class="btn btn-dark" type="button" data-quick-add="${e(quickAddData(p))}" aria-label="Add ${e(p.name)} to cart"><span class="btn-label">Add to cart</span><span class="btn-ico"><i data-lucide="plus"></i><i data-lucide="shopping-bag"></i></span></button>`;
  }
  const alt = p.gallery.find((u) => u && u !== p.imageUrl);
  return `      <article class="p-card${alt ? " has-alt" : ""}" data-reveal data-cat="${e(p.category.toLowerCase())}" data-price="${price ?? ""}" data-order="${order}" data-new="${newest}">
        <a class="p-media" href="${href}" aria-label="${e(p.name)}">
          <img src="${e(p.imageUrl)}" alt="${e(p.name)}" loading="lazy">
          ${alt ? `<img class="p-alt" src="${e(alt)}" alt="" loading="lazy" aria-hidden="true">` : ""}
          <span class="p-badge is-${p.availability}">${AVAILABILITY_TEXT[p.availability]}</span>
          ${p.featured ? '<span class="p-feat">Featured</span>' : ""}
          <span class="p-go" aria-hidden="true"><i data-lucide="arrow-up-right"></i></span>
        </a>
        <div class="p-body">
          <span class="p-cat">${e(p.category)}</span>
          <h3><a href="${href}">${e(p.name)}</a></h3>
          ${p.subtitle ? `<p class="p-sub">${e(p.subtitle)}</p>` : `<p class="p-sub">${e(p.description)}</p>`}
          <div class="p-foot">
            <div class="p-price">${price == null ? '<small>Price</small>On request' : `${hasRange ? "<small>From</small>" : ""}${formatMoney(price)}`}</div>
            ${action}
          </div>
        </div>
      </article>`;
}

/* Newest gets the lowest number, for the "Newest" sort */
export function productCards(products: ShopProduct[], order: ShopProduct[] = products) {
  const byNew = [...products].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  return order.map((p, i) => productCard(p, i, byNew.indexOf(p))).join("\n");
}

/* Description: blank lines start a new paragraph */
export function paragraphs(text: string) {
  return text
    .split(/\n{2,}|\r\n\r\n/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => `<p>${e(t).replace(/\n/g, "<br>")}</p>`)
    .join("\n");
}

export function jsonForScript(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
