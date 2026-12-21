import { prisma } from "@/lib/db";
import { fail, getClientIp, handleApiError, ok } from "@/lib/api";
import { checkRateLimit } from "@/lib/rate-limit";
import { applyOrderStock, nextOrderNumber } from "@/lib/admin-data";
import { formatMoney, priceCart } from "@/lib/shop";
import { checkoutSchema } from "@/lib/validations/public";

/*
 * Places an order from the website. Prices and stock are checked again here.
 * The order arrives in Admin > Orders as PENDING (stock is held for it) and
 * Don confirms payment and pickup or delivery with the customer.
 */
export async function POST(request: Request) {
  try {
    const limit = checkRateLimit(`order:${getClientIp(request)}`, 8, 15 * 60 * 1000);
    if (!limit.allowed) return fail("Too many orders from this connection. Please call us to finish your order.", 429);

    const body = checkoutSchema.parse(await request.json());
    if (body.fulfilment === "DELIVERY" && (!body.address || !body.city || !body.postalCode)) {
      return fail("Enter your delivery address, city and ZIP code.", 400);
    }

    const priced = await priceCart(body.items);
    const problem = priced.lines.find((l) => l.problem);
    if (problem) return fail(`${problem.name}: ${problem.problem}`, 409);
    if (!priced.ok) return fail("Your cart is empty.", 400);

    const email = body.email.toLowerCase();
    const where =
      body.fulfilment === "PICKUP"
        ? "Pickup at the studio in Noblesville"
        : `Delivery to ${body.address}, ${body.city}${body.state ? `, ${body.state}` : ""} ${body.postalCode}`;
    const notes = [
      "Placed on the website shop.",
      where + ".",
      body.notes ? `Customer note: ${body.notes}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const order = await prisma.$transaction(async (tx) => {
      const client = await tx.client.findFirst({ where: { email }, select: { id: true } });
      const created = await tx.order.create({
        data: {
          number: await nextOrderNumber(tx),
          clientId: client?.id ?? null,
          customerName: body.name,
          customerEmail: email,
          customerPhone: body.phone,
          status: "PENDING",
          paymentMethod: null,
          notes,
          totalCents: priced.subtotalCents,
          items: {
            create: priced.lines.map((l) => ({
              kind: "PRODUCT",
              productId: l.productId,
              name: l.label,
              unitPriceCents: l.unitPriceCents,
              quantity: l.quantity,
            })),
          },
        },
      });
      // Holds the stock; refuses if someone else bought the last one a moment ago
      await applyOrderStock(tx, created.id, "take");
      return created;
    });

    return ok(
      {
        number: order.number,
        totalCents: order.totalCents,
        total: formatMoney(order.totalCents),
        message: "Order received. Don will call or email you to confirm payment and pickup or delivery.",
      },
      201
    );
  } catch (err) {
    return handleApiError(err);
  }
}
