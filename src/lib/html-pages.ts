import { readFile } from "node:fs/promises";
import path from "node:path";
import { getPublicSiteSettings } from "@/lib/site-data";
import { formatMoney, getShopProducts, type ShopProduct } from "@/lib/shop";

/*
 * The public pages are the hand-built designs in src/html, served as they are so they
 * look exactly as designed. Business details come from Admin > Settings, and each
 * page's form posts to the matching /api route.
 */

const HTML_DIR = path.join(process.cwd(), "src", "html");

export type PageFile =
  | "index.html"
  | "about.html"
  | "one-on-one-coaching.html"
  | "coaching-for-your-gym.html"
  | "blog.html"
  | "post-seize-the-day.html"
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
  let html = await readFile(path.join(HTML_DIR, file), "utf8");
  const s = await getPublicSiteSettings();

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

/* Blog helpers shared by /blog and /blog/[slug] */

export interface PostView {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  pullQuote: string | null;
  coverImage: string;
  coverAlt: string | null;
  category: string;
  readTimeMinutes: number;
  publishedAt: Date | null;
  updatedAt: Date;
  createdAt: Date;
  authorName: string;
}

/* The values the design shows for its post, "Seize the Day" */
export const DESIGN_POST = {
  slug: "seize-the-day",
  title: "Seize the Day",
  excerpt:
    "The older we get in life the more we realize that success is received from your environment. So control your thoughts and your ideas inside yourself.",
  image: "https://www.donowensfitness.com/wp-content/uploads/2021/10/gr_c-2.jpg",
  imageSmall: "https://www.donowensfitness.com/wp-content/uploads/2021/10/gr_c-2-1024x1024.jpg",
  alt: "Two people standing on red rocks at the Grand Canyon under a bright blue sky",
  date: "2021-10-09",
  dateText: "October 9, 2021",
  readTime: "1 min read",
  pullQuote: "Use your five senses as a guidepost, because only you can get results for you.",
  liveUrl: "https://www.donowensfitness.com/2021/10/09/seize-the-day/",
  published: "2021-10-09T17:00:47+00:00",
  modified: "2021-10-09T17:50:55+00:00",
};

export function postDate(post: PostView) {
  return post.publishedAt ?? post.createdAt;
}

export function isoDay(d: Date) {
  return d.toISOString().slice(0, 10);
}

export function longDate(d: Date) {
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/* Swaps the design post's details for another post's, in a piece of page */
export function applyPost(html: string, post: PostView) {
  if (post.slug === DESIGN_POST.slug && post.title === DESIGN_POST.title) {
    // Same post as the design: only the details an admin may have edited
    html = replaceAll(html, DESIGN_POST.image, escapeHtml(post.coverImage));
    if (post.coverImage !== DESIGN_POST.image) html = replaceAll(html, DESIGN_POST.imageSmall, escapeHtml(post.coverImage));
    return html;
  }
  const d = postDate(post);
  const title = escapeHtml(post.title);
  const url = `https://www.donowensfitness.com/blog/${post.slug}`;
  html = replaceAll(html, DESIGN_POST.liveUrl, url);
  html = replaceAll(html, encodeURIComponent(DESIGN_POST.liveUrl), encodeURIComponent(url));
  html = replaceAll(html, encodeURIComponent(DESIGN_POST.title), encodeURIComponent(post.title));
  html = replaceAll(html, `/blog/${DESIGN_POST.slug}`, `/blog/${post.slug}`);
  html = replaceAll(html, DESIGN_POST.excerpt, escapeHtml(post.excerpt));
  html = replaceAll(html, DESIGN_POST.title, title);
  html = replaceAll(html, DESIGN_POST.imageSmall, escapeHtml(post.coverImage));
  html = replaceAll(html, DESIGN_POST.image, escapeHtml(post.coverImage));
  html = replaceAll(html, DESIGN_POST.alt, escapeHtml(post.coverAlt || post.title));
  html = replaceAll(html, DESIGN_POST.published, d.toISOString());
  html = replaceAll(html, DESIGN_POST.modified, post.updatedAt.toISOString());
  html = replaceAll(html, DESIGN_POST.dateText, longDate(d));
  html = replaceAll(html, DESIGN_POST.date, isoDay(d));
  html = replaceAll(html, DESIGN_POST.readTime, `${post.readTimeMinutes} min read`);
  html = replaceAll(html, DESIGN_POST.pullQuote, escapeHtml(post.pullQuote || post.excerpt));
  html = html.replace(/(<i data-lucide="dumbbell"><\/i>)Fitness</g, `$1${escapeHtml(post.category)}<`);
  html = html.replace(/<strong>Fitness<\/strong>/g, `<strong>${escapeHtml(post.category)}</strong>`);
  html = replaceAll(html, `"articleSection": "Fitness"`, `"articleSection": ${JSON.stringify(post.category)}`);
  html = replaceAll(html, `<meta property="article:section" content="Fitness">`, `<meta property="article:section" content="${escapeHtml(post.category)}">`);
  return html;
}

/* Post text as plain words: "## " marks a heading line */
export function plainText(content: string) {
  return content
    .split(/\n{2,}/)
    .map((p) => p.trim().replace(/^##\s*/, ""))
    .filter(Boolean)
    .join(" ");
}
