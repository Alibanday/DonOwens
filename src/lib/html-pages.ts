import { readFile } from "node:fs/promises";
import path from "node:path";
import { getPublicSiteSettings } from "@/lib/site-data";
import { applySettingsText, applyTestimonial, getPublishedTestimonials } from "@/lib/site-content";
import { formatMoney, getShopProducts, type ShopProduct } from "@/lib/shop";

/*
 * The public pages are the hand-built designs in src/html, served as they are so they
 * look exactly as designed. Business details come from Admin > Settings, the client
 * story from Admin > Testimonials (src/lib/site-content.ts), and each page's form posts
 * to the matching /api route.
 */

const HTML_DIR = path.join(process.cwd(), "src", "html");

export type PageFile =
  | "index.html"
  | "about.html"
  | "one-on-one-coaching.html"
  | "coaching-for-your-gym.html"
  | "blog.html"
  | "post.html"
  | "power-press-machine.html"
  | "contact.html"
  | "schedule-an-appointment.html"
  | "shop.html"
  | "product.html"
  | "checkout.html";

/* The details written into the designs, swapped for the admin settings */
const DESIGN = {
  phone: "(317) 496-6244",
  phoneHref: "+13174966244",
  phoneLd: "+1-317-496-6244",
  street: "14701 Cumberland Rd Ste 430",
  cityLine: "Noblesville, IN 46060",
  postalCode: "46060",
  mapQuery: "14701+Cumberland+Rd+Ste+430,+Noblesville,+IN+46060",
  city: "Noblesville",
};

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function replaceAll(html: string, from: string, to: string) {
  return from === to ? html : html.split(from).join(to);
}

/* Replaces what sits between two markers; inner null keeps the design's own content */
export function replaceBetween(html: string, start: string, end: string, inner: string | null) {
  const a = html.indexOf(start);
  const b = html.indexOf(end, a);
  if (a < 0 || b < 0) return html;
  const keep = inner === null ? html.slice(a + start.length, b) : inner;
  return html.slice(0, a) + keep + html.slice(b + end.length);
}

export async function readPage(file: PageFile) {
  const [raw, s, stories] = await Promise.all([
    readFile(path.join(HTML_DIR, file), "utf8"),
    getPublicSiteSettings(),
    getPublishedTestimonials(),
  ]);
  let html = applyTestimonial(raw, file, stories);

  const digits = s.phoneHref.replace(/[^\d]/g, "");
  const phoneLd =
    digits.length === 11 ? `+${digits[0]}-${digits.slice(1, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}` : s.phoneHref;
  html = replaceAll(html, DESIGN.phone, escapeHtml(s.phone));
  html = replaceAll(html, DESIGN.phoneHref, escapeHtml(s.phoneHref));
  html = replaceAll(html, DESIGN.phoneLd, phoneLd);
  html = replaceAll(html, DESIGN.street, escapeHtml(s.streetAddress));
  html = replaceAll(html, DESIGN.cityLine, escapeHtml(`${s.city}, ${s.state} ${s.postalCode}`));
  html = replaceAll(html, `"postalCode": "${DESIGN.postalCode}"`, `"postalCode": "${escapeHtml(s.postalCode)}"`);
  html = replaceAll(html, DESIGN.mapQuery, encodeURIComponent(s.mapQuery).replace(/%20/g, "+"));
  html = replaceAll(html, DESIGN.city, escapeHtml(s.city));
  html = applySettingsText(html, s);
  // Light frosted glass on the header, menus, cart and photo badges (public/css/glass.css)
  html = html.replace("</head>", '<link rel="stylesheet" href="/css/glass.css">\n</head>');
  return applyShopChrome(html, await getShopProducts());
}

let cartPartial: string | null = null;
async function readCartPartial() {
  if (cartPartial === null || process.env.NODE_ENV !== "production") {
    cartPartial = await readFile(path.join(HTML_DIR, "partials", "cart.html"), "utf8");
  }
  return cartPartial;
}

export function productPrice(p: ShopProduct) {
  return p.priceCents == null ? "Price on request" : formatMoney(p.priceCents);
}

/*
 * Every page: the Shop menu lists the published products from Admin > Products,
 * Shop links go to /shop, and the header gets the cart button and cart drawer.
 */
async function applyShopChrome(html: string, products: ShopProduct[]) {
  const items = products
    .slice(0, 4)
    .map(
      (p) => `          <a class="drop-item" href="/shop/${escapeHtml(p.slug)}">
            <img src="${escapeHtml(p.imageUrl)}" alt="" width="64" height="64" loading="lazy">
            <div><strong>${escapeHtml(p.name)}</strong><span>${escapeHtml(p.category)} · ${escapeHtml(productPrice(p))}</span></div>
          </a>`
    )
    .join("\n");
  const all = `          <a class="drop-item drop-all" href="/shop">
            <span class="drop-all-ico"><i data-lucide="store"></i></span>
            <div><strong>View all products</strong><span>${products.length} ${products.length === 1 ? "product" : "products"} in the shop</span></div>
          </a>`;
  html = html.replace(
    /(<div class="drop-panel" id="shopPanel">)[\s\S]*?(<\/div>\s*<\/div>)/,
    (_m, open: string, close: string) => `${open}\n${items}${items ? "\n" : ""}${all}\n        ${close}`
  );
  // Mobile menu and footer
  html = html.replace(/<a href="\/shop\/power-press-machine"( aria-current="page")?>Shop<\/a>/g, '<a href="/shop"$1>Shop</a>');
  html = html.replace(
    /<li><a href="\/shop\/power-press-machine">Power Press Machine<\/a><\/li>/,
    '<li><a href="/shop">All products</a></li>\n          <li><a href="/shop/checkout">Your cart</a></li>'
  );
  // Breadcrumb on the Power Press page
  html = replaceAll(html, '<a href="/shop/power-press-machine">Shop</a><i data-lucide="chevron-right"></i>', '<a href="/shop">Shop</a><i data-lucide="chevron-right"></i>');

  // Cart button beside the menu button, then the drawer before </body>
  const cartBtn =
    '<button class="cart-btn" type="button" aria-label="Open cart" data-cart-open><i data-lucide="shopping-bag"></i><span class="cart-count">0</span></button>\n      ';
  html = html.replace(/(<button class="menu-btn")/, cartBtn + "$1");
  const partial = await readCartPartial();
  const extraCss =
    "<style>.drop-all-ico{width:64px;height:64px;border-radius:12px;display:grid;place-items:center;flex:none;background:var(--red-tint);color:var(--red)}.drop-all-ico .lucide{width:24px;height:24px}.drop-all{border-top:1px solid #F0F0F0;margin-top:4px}#shopPanel .drop-item img{mix-blend-mode:multiply}</style>\n";
  const at = html.lastIndexOf("</body>");
  if (at >= 0) html = html.slice(0, at) + extraCss + partial + "\n" + html.slice(at);
  return html;
}

export function htmlResponse(html: string, status = 200) {
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export async function servePage(file: PageFile) {
  return htmlResponse(await readPage(file));
}
