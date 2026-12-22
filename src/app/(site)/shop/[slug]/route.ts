import { escapeHtml as e, htmlResponse, readPage } from "@/lib/html-pages";
import { formatMoney, getShopProduct, getShopProducts } from "@/lib/shop";
import { AVAILABILITY_TEXT, jsonForScript, lowestPrice, paragraphs, productCards } from "@/lib/shop-html";

/*
 * One product, from Admin > Products, in the site's design: photos, price, options,
 * quantity and add to cart, then the description, specifications and related products.
 * (The Power Press keeps its own showcase page at /shop/power-press-machine.)
 */
export const dynamic = "force-dynamic";

const arrow = (icon = "arrow-right") => `<span class="btn-ico"><i data-lucide="${icon}"></i><i data-lucide="${icon}"></i></span>`;

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getShopProduct(slug);
  if (!product) {
    return new Response(null, { status: 307, headers: { Location: "/shop" } });
  }
  const p = product;
  const [page, all] = await Promise.all([readPage("product.html"), getShopProducts()]);

  const images = [p.imageUrl, ...p.gallery.filter((u) => u !== p.imageUrl)];
  const fromPrice = lowestPrice(p);
  const priceText = p.priceCents == null ? "On request" : formatMoney(fromPrice ?? p.priceCents);

  /* ---------- Breadcrumb ---------- */
  const crumbs = `<nav class="crumbs h-fade" aria-label="Breadcrumb">
      <a href="/">Home</a><i data-lucide="chevron-right"></i><a href="/shop">Shop</a><i data-lucide="chevron-right"></i><span aria-current="page">${e(p.name)}</span>
    </nav>`;

  /* ---------- Gallery ---------- */
  const many = images.length > 1;
  const gallery = `<div class="pd-stage" id="pdStage" tabindex="0" role="region" aria-roledescription="carousel" aria-label="Photos of ${e(p.name)}. Press Enter to view full screen.">
          <img id="pdImg" src="${e(images[0])}" alt="${e(p.name)}${many ? `, photo 1 of ${images.length}` : ""}" fetchpriority="high" draggable="false">
          ${p.featured ? '<span class="p-feat pd-tag" style="left:18px;right:auto">Featured</span>' : ""}
          <button class="pd-expand" type="button" aria-label="View photos full screen"><i data-lucide="maximize-2"></i></button>
          ${many ? '<button class="pd-arrow prev" type="button" aria-label="Previous photo"><i data-lucide="chevron-left"></i></button><button class="pd-arrow next" type="button" aria-label="Next photo"><i data-lucide="chevron-right"></i></button>' : ""}
          <div class="pd-stage-foot" aria-hidden="true">
            <span class="pd-hint"><i data-lucide="zoom-in"></i>Hover to zoom, click to expand</span>
            ${many ? `<span class="pd-counter"><b id="pdIdx">1</b> / ${images.length}</span>` : ""}
          </div>
        </div>
        ${many ? `<div class="pd-thumbs" role="group" aria-label="Photos">${images.map((src, i) => `<button class="pd-thumb" type="button" aria-label="Photo ${i + 1}" aria-current="${i === 0}"><img src="${e(src)}" alt="" loading="lazy"></button>`).join("")}</div>` : ""}`;

  /* ---------- Buy box ---------- */
  const stockText =
    p.availability === "IN_STOCK"
      ? `In stock${p.stockQuantity <= 10 ? `, ${p.stockQuantity} left` : ""}`
      : p.availability === "LOW"
        ? `Only ${p.stockQuantity} left`
        : p.availability === "MADE_TO_ORDER"
          ? "Made to order"
          : p.availability === "OUT"
            ? "Sold out"
            : "Price on request";
  const stockIcon = p.availability === "OUT" ? "circle-x" : p.availability === "QUOTE" ? "message-circle" : p.availability === "MADE_TO_ORDER" ? "hammer" : "circle-check";

  const optionsHtml = p.buyable
    ? p.options
        .map(
          (o, oi) => `<fieldset class="pd-opt">
          <legend>${e(o.name)}: <b id="optPick${oi}">${e(o.values[0].label)}</b></legend>
          <div class="pd-vals">${o.values
            .map(
              (v, vi) =>
                `<label class="pd-val"><input type="radio" name="opt${oi}" value="${vi}"${vi === 0 ? " checked" : ""}><span>${e(v.label)}${v.extraCents ? ` <small>+${formatMoney(v.extraCents)}</small>` : ""}</span></label>`
            )
            .join("")}</div>
        </fieldset>`
        )
        .join("\n")
    : "";

  let actions: string;
  if (p.buyable) {
    actions = `<div class="pd-qty-row">
          <div class="qty"><button type="button" id="qtyDown" aria-label="One fewer"><i data-lucide="minus"></i></button><input id="pdQty" type="number" min="1" max="${p.maxQuantity ?? 99}" value="1" inputmode="numeric" aria-label="Quantity"><button type="button" id="qtyUp" aria-label="One more"><i data-lucide="plus"></i></button></div>
          <button class="btn magnetic" type="button" data-pd-add><span class="btn-label">Add to cart</span>${arrow("shopping-bag")}</button>
        </div>
        <button class="btn btn-outline" type="button" id="pdBuy">Buy now${arrow()}</button>
        <p class="pd-msg" id="pdMsg" role="alert"></p>
        <ul class="pd-trust">
          <li><i data-lucide="shield-check"></i>No payment online. You pay once Don confirms.</li>
          <li><i data-lucide="badge-check"></i>Every order reviewed personally by Don</li>
        </ul>`;
  } else if (p.availability === "QUOTE") {
    actions = `<div class="pd-qty-row" style="grid-template-columns:1fr">
          <a class="btn magnetic" href="/contact">Request a quote${arrow()}</a>
        </div>
        <a class="btn btn-outline" href="tel:+13174966244">Call (317) 496-6244${arrow("phone")}</a>`;
  } else {
    actions = `<div class="pd-qty-row" style="grid-template-columns:1fr">
          <button class="btn" type="button" disabled>Sold out</button>
        </div>
        <a class="btn btn-outline" href="/contact">Ask when it's back${arrow()}</a>`;
  }

  const info = `<div class="pd-chips h-fade">
          <span class="tag"><i data-lucide="dumbbell"></i>${e(p.category)}</span>
          <span class="tag tag-plain is-${p.availability}">${AVAILABILITY_TEXT[p.availability]}</span>
          <button class="pd-share" type="button" id="pdShare" aria-label="Share this product"><i data-lucide="share-2"></i><span>Share</span></button>
        </div>
        <h1 class="page-title" aria-label="${e(p.name)}"><span class="hl" aria-hidden="true"><span class="hl-in">${e(p.name)}</span></span></h1>
        ${p.subtitle ? `<p class="pd-sub h-fade">${e(p.subtitle)}</p>` : ""}

        <div class="pd-buy h-fade">
          <div class="pd-price-row">
            <div><span class="pd-price-label">${e(p.priceCents == null ? "Price" : p.priceLabel || "Price")}</span><div class="pd-price" data-pd-price>${priceText}</div></div>
            <span class="pd-stock is-${p.availability}"><i data-lucide="${stockIcon}"></i>${e(stockText)}</span>
          </div>
          ${p.priceNote ? `<p class="pd-note"><i data-lucide="info"></i>${e(p.priceNote)}</p>` : ""}
          ${optionsHtml}
          ${actions}
        </div>

        <ul class="perks h-fade">
          <li><span class="ico-soft"><i data-lucide="store"></i></span><div><strong>Pick up in Noblesville</strong><span>Collect from the studio at no charge</span></div></li>
          <li><span class="ico-soft"><i data-lucide="truck"></i></span><div><strong>Delivery and setup</strong><span>Quoted by Don when he confirms your order</span></div></li>
          <li><a href="tel:+13174966244" style="display:flex;align-items:center;gap:14px;width:100%"><span class="ico-soft"><i data-lucide="phone"></i></span><div><span>Questions before you order?</span><strong>(317) 496-6244</strong></div></a></li>
        </ul>`;

  /* ---------- Banner ---------- */
  const banner = p.bannerUrl
    ? `<section class="pd-banner-sec" aria-label="${e(p.name)} in use">
  <div class="container">
    <figure class="pd-banner" data-reveal>
      <img src="${e(p.bannerUrl)}" alt="${e(p.name)}" loading="lazy">
      <figcaption><span class="ico-box"><i data-lucide="dumbbell"></i></span><div><strong>${e(p.name)}</strong><span>${e(p.category)}</span></div></figcaption>
    </figure>
  </div>
</section>`
    : "";

  /* ---------- Description and specifications ---------- */
  const specs = p.specs.length
    ? `<div class="pd-specs">${p.specs
        .map(
          (s) => `<article class="spec" data-reveal>
            <h3>${e(s.label)}</h3><p>${e(s.value)}${s.confirmed ? "" : '<sup class="spec-mark" aria-label="to be confirmed">*</sup>'}</p>
          </article>`
        )
        .join("\n")}${p.specs.some((s) => !s.confirmed) ? '<p class="spec-note">* To be confirmed with Don when you order.</p>' : ""}</div>`
    : "";
  const details = `<section class="pd-details" id="details" aria-labelledby="pdAbout">
  <div class="container">
    <div class="pd-details-grid${specs ? "" : " solo"}">
      <div class="pd-desc" data-reveal>
        <h2 class="t-l" id="pdAbout">About this product</h2>
        ${paragraphs(p.description)}
      </div>
      ${specs}
    </div>
  </div>
</section>`;

  /* ---------- Related ---------- */
  const others = all.filter((x) => x.id !== p.id);
  const related = [...others.filter((x) => x.category === p.category), ...others.filter((x) => x.category !== p.category)].slice(0, 3);
  const relatedHtml = related.length
    ? `<section class="related" aria-labelledby="relTitle">
  <div class="container">
    <div class="related-head">
      <h2 class="t-l" id="relTitle" data-reveal>You may also like</h2>
      <a class="btn btn-dark btn-sm magnetic" href="/shop" data-reveal>View all products${arrow()}</a>
    </div>
    <div class="p-grid">
${productCards(related)}
    </div>
  </div>
</section>`
    : "";

  /* ---------- Mobile bar ---------- */
  const bar = p.buyable
    ? `<span class="pd-bar-price" data-pd-price>${priceText}</span><button class="btn" type="button" data-pd-add><span class="btn-label">Add to cart</span>${arrow("shopping-bag")}</button>`
    : `<a class="call" href="tel:+13174966244" aria-label="Call (317) 496-6244"><i data-lucide="phone"></i></a><a class="btn" href="/contact">${p.availability === "QUOTE" ? "Request a quote" : "Ask about restock"}${arrow()}</a>`;

  /* ---------- Desktop buy bar, shown once the buy box scrolls away ---------- */
  const sticky = p.buyable
    ? `<div class="pd-sticky" id="pdSticky" aria-hidden="true">
  <div class="pd-sticky-in">
    <img src="${e(images[0])}" alt="">
    <div class="pd-sticky-name"><strong>${e(p.name)}</strong><span id="pdStickyOpts">${e(p.category)}</span></div>
    <span class="pd-sticky-price" data-pd-price>${priceText}</span>
    <button class="btn" type="button" data-pd-add tabindex="-1"><span class="btn-label">Add to cart</span>${arrow("shopping-bag")}</button>
  </div>
</div>`
    : "";

  /* ---------- Head: title, description, structured data, product data for the page ---------- */
  const url = `https://www.donowensfitness.com/shop/${p.slug}`;
  const desc = (p.subtitle || p.description).replace(/\s+/g, " ").slice(0, 155);
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description,
    image: images,
    category: p.category,
    url,
    ...(p.priceCents != null
      ? {
          offers: {
            "@type": "Offer",
            price: ((fromPrice ?? p.priceCents) / 100).toFixed(2),
            priceCurrency: "USD",
            availability: p.availability === "OUT" ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
            url,
            seller: { "@type": "Organization", name: "Don Owens Fitness" },
          },
        }
      : {}),
  };
  const data = {
    id: p.id,
    slug: p.slug,
    name: p.name,
    priceCents: p.priceCents,
    maxQuantity: p.maxQuantity,
    images,
    options: p.options,
  };
  const head = `<link rel="canonical" href="${e(url)}">
<meta property="og:type" content="product">
<meta property="og:title" content="${e(p.name)} | Don Owens Fitness">
<meta property="og:description" content="${e(desc)}">
<meta property="og:image" content="${e(p.imageUrl)}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${jsonForScript(ld)}</script>
<script type="application/json" id="pdData">${jsonForScript(data)}</script>`;

  const html = page
    .split("__PD_TITLE__").join(`${e(p.name)} | Shop | Don Owens Fitness`)
    .split("__PD_DESC__").join(e(desc))
    .split("<!--HEAD_EXTRA-->").join(head)
    .split("<!--PD_CRUMBS-->").join(crumbs)
    .split("<!--PD_GALLERY-->").join(gallery)
    .split("<!--PD_INFO-->").join(info)
    .split("<!--PD_BANNER-->").join(banner)
    .split("<!--PD_DETAILS-->").join(details)
    .split("<!--PD_RELATED-->").join(relatedHtml)
    .split("<!--PD_BAR-->").join(bar)
    .split("<!--PD_STICKY-->").join(sticky);
  return htmlResponse(html);
}
