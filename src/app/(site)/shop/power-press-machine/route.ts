import { escapeHtml, htmlResponse, readPage } from "@/lib/html-pages";
import { formatMoney, getShopProduct } from "@/lib/shop";
import { quickAddData } from "@/lib/shop-html";

/*
 * Served from src/html/power-press-machine.html, the original showcase design.
 * The price comes from Admin > Products, and the price card gets Add to cart.
 */
export const dynamic = "force-dynamic";

const SLUG = "power-press-machine";

export async function GET() {
  let html = await readPage("power-press-machine.html");
  const p = await getShopProduct(SLUG);
  if (!p) return htmlResponse(html);

  if (p.priceCents != null) {
    html = html.split('<div class="price">$2,495</div>').join(`<div class="price">${formatMoney(p.priceCents)}</div>`);
  }

  if (p.buyable && p.options.length === 0) {
    // Price card: Add to cart first, the quote request second (the phone number stays in the header and quote section)
    html = html.replace(
      '<a class="btn btn-block magnetic" href="#quote">Request a quote',
      `<button class="btn btn-block magnetic" type="button" data-quick-add="${escapeHtml(quickAddData(p))}">Add to cart
      <span class="btn-ico"><i data-lucide="shopping-bag"></i><i data-lucide="shopping-bag"></i></span></button>
    <a class="btn btn-glass btn-block magnetic" href="#quote">Request a quote`
    );
    html = html.replace(
      /\n\s*<a class="btn btn-glass btn-block magnetic" href="tel:[^"]+">Call [^\n]*\n\s*<span class="btn-ico"><i data-lucide="phone"><\/i><i data-lucide="phone"><\/i><\/span><\/a>/,
      ""
    );
  } else if (p.buyable) {
    // Has options: send them to the full product page to choose
    html = html.replace(
      '<a class="btn btn-block magnetic" href="#quote">Request a quote',
      `<a class="btn btn-block magnetic" href="/shop/${escapeHtml(p.slug)}?options">Choose options
      <span class="btn-ico"><i data-lucide="arrow-right"></i><i data-lucide="arrow-right"></i></span></a>
    <a class="btn btn-glass btn-block magnetic" href="#quote">Request a quote`
    );
  }

  const script = `<script>
document.addEventListener("DOMContentLoaded", function(){
  document.addEventListener("click", function(e){
    var b = e.target.closest("[data-quick-add]");
    if (!b || !window.DonCart) return;
    e.preventDefault();
    DonCart.add(JSON.parse(b.getAttribute("data-quick-add")));
  });
});
</script>
`;
  const at = html.lastIndexOf("</body>");
  html = html.slice(0, at) + script + html.slice(at);
  return htmlResponse(html);
}
