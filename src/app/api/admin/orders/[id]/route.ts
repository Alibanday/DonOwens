import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";
import { updateOrderSchema } from "@/lib/validations/admin";
import { ACTIVE_ORDER_STATUSES, AdminError, applyOrderStock, blankToNull } from "@/lib/admin-data";

/* Change an order's status, payment method or notes. Cancelling or refunding puts the stock back. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);
    const { id } = await params;
    const body = updateOrderSchema.parse(await request.json());

    const updated = await prisma.$transaction(async (tx) => {
      const before = await tx.order.findUnique({ where: { id } });
      if (!before) throw new AdminError("Order not found.", 404);
      const order = await tx.order.update({
        where: { id },
        data: {
          ...(body.status ? { status: body.status } : {}),
          ...(body.paymentMethod !== undefined ? { paymentMethod: blankToNull(body.paymentMethod) } : {}),
          ...(body.notes !== undefined ? { notes: blankToNull(body.notes) } : {}),
        },
        include: { items: true },
      });
      const wasActive = ACTIVE_ORDER_STATUSES.includes(before.status);
      const isActive = ACTIVE_ORDER_STATUSES.includes(order.status);
      if (wasActive && !isActive) await applyOrderStock(tx, id, "return");
      if (!wasActive && isActive) await applyOrderStock(tx, id, "take");
      return order;
    });
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);
    const { id } = await params;
    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id } });
      if (!order) return;
      if (ACTIVE_ORDER_STATUSES.includes(order.status)) await applyOrderStock(tx, id, "return");
      await tx.order.delete({ where: { id } });
    });
    return ok({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
