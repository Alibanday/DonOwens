import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";
import { orderSchema } from "@/lib/validations/admin";
import { ACTIVE_ORDER_STATUSES, AdminError, applyOrderStock, blankToNull, dollarsToCents, nextOrderNumber } from "@/lib/admin-data";

export async function GET(request: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);
    const status = new URL(request.url).searchParams.get("status");
    const rows = await prisma.order.findMany({
      where: status && status !== "ALL" ? { status } : {},
      orderBy: { createdAt: "desc" },
      include: { items: true, client: { select: { id: true, name: true } } },
    });
    return ok(rows);
  } catch (err) {
    return handleApiError(err);
  }
}

/* New order: prices default to the product's or course's own price */
export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);
    const body = orderSchema.parse(await request.json());

    const order = await prisma.$transaction(async (tx) => {
      const items = [];
      for (const item of body.items) {
        if (item.kind === "PRODUCT") {
          if (!item.productId) throw new AdminError("Choose a product for each product line.");
          const p = await tx.product.findUnique({ where: { id: item.productId } });
          if (!p) throw new AdminError("A product on this order no longer exists.", 404);
          const price = dollarsToCents(item.unitPriceDollars) ?? p.priceCents;
          if (price == null) throw new AdminError(`"${p.name}" has no price. Enter the price for this order.`);
          items.push({ kind: "PRODUCT", productId: p.id, name: p.name, unitPriceCents: price, quantity: item.quantity });
        } else if (item.kind === "COURSE") {
          if (!item.courseId) throw new AdminError("Choose a course for each course line.");
          const c = await tx.course.findUnique({ where: { id: item.courseId } });
          if (!c) throw new AdminError("A course on this order no longer exists.", 404);
          const price = dollarsToCents(item.unitPriceDollars) ?? c.priceCents;
          if (price == null) throw new AdminError(`"${c.title}" has no price. Enter the price for this order.`);
          items.push({ kind: "COURSE", courseId: c.id, name: c.title, unitPriceCents: price, quantity: item.quantity });
        } else {
          if (!item.name) throw new AdminError("Describe each custom line.");
          const price = dollarsToCents(item.unitPriceDollars);
          if (price == null) throw new AdminError(`Enter a price for "${item.name}".`);
          items.push({ kind: "CUSTOM", name: item.name, unitPriceCents: price, quantity: item.quantity });
        }
      }
      const totalCents = items.reduce((sum, i) => sum + i.unitPriceCents * i.quantity, 0);

      const created = await tx.order.create({
        data: {
          number: await nextOrderNumber(tx),
          clientId: blankToNull(body.clientId),
          customerName: body.customerName,
          customerEmail: blankToNull(body.customerEmail),
          customerPhone: blankToNull(body.customerPhone),
          status: body.status,
          paymentMethod: blankToNull(body.paymentMethod),
          notes: blankToNull(body.notes),
          totalCents,
          items: { create: items },
        },
      });
      if (ACTIVE_ORDER_STATUSES.includes(created.status)) await applyOrderStock(tx, created.id, "take");
      return tx.order.findUniqueOrThrow({ where: { id: created.id }, include: { items: true } });
    });
    return ok(order, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
