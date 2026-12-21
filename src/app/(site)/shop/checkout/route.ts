import { htmlResponse, readPage } from "@/lib/html-pages";

/* Checkout: the cart lives in the browser; the order is sent to /api/shop/orders */
export const dynamic = "force-dynamic";

export async function GET() {
  const page = await readPage("checkout.html");
  return htmlResponse(page.replace("<!--HEAD_EXTRA-->", ""));
}
