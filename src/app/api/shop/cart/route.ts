import { fail, getClientIp, handleApiError, ok } from "@/lib/api";
import { checkRateLimit } from "@/lib/rate-limit";
import { priceCart } from "@/lib/shop";
import { cartSchema } from "@/lib/validations/public";

/* Prices the visitor's cart with today's prices and stock, for the cart and checkout */
export async function POST(request: Request) {
  try {
    const limit = checkRateLimit(`cart:${getClientIp(request)}`, 120, 5 * 60 * 1000);
    if (!limit.allowed) return fail("Too many requests. Please wait a moment.", 429);
    const body = cartSchema.parse(await request.json());
    return ok(await priceCart(body.items));
  } catch (err) {
    return handleApiError(err);
  }
}
