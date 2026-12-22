import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";
import { inventorySettingsSchema, stockAdjustSchema } from "@/lib/validations/admin";
import { adjustStock, blankToNull, dollarsToCents } from "@/lib/admin-data";

/* Add or remove stock for one product (id = product id) */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);
    const { id } = await params;
    const body = stockAdjustSchema.parse(await request.json());
    const balance = await prisma.$transaction((tx) => adjustStock(tx, id, body.change, body.reason, body.note));
    return ok({ stockQuantity: balance });
  } catch (err) {
    return handleApiError(err);
  }
}

/* SKU, low-stock level and unit cost */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);
    const { id } = await params;
    const body = inventorySettingsSchema.parse(await request.json());
    const updated = await prisma.product.update({
      where: { id },
      data: {
        ...(body.sku !== undefined ? { sku: blankToNull(body.sku) } : {}),
        ...(body.lowStockThreshold !== undefined ? { lowStockThreshold: body.lowStockThreshold } : {}),
        ...(body.costDollars !== undefined ? { costCents: dollarsToCents(body.costDollars) } : {}),
      },
    });
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
