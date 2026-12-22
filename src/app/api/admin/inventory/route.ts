import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";

/* Every product's stock, plus the latest stock changes */
export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);

    const [products, movements] = await Promise.all([
      prisma.product.findMany({
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          sku: true,
          category: true,
          imageUrl: true,
          priceCents: true,
          costCents: true,
          stockQuantity: true,
          lowStockThreshold: true,
          published: true,
        },
      }),
      prisma.stockMovement.findMany({
        orderBy: { createdAt: "desc" },
        take: 40,
        include: { product: { select: { name: true } } },
      }),
    ]);
    return ok({ products, movements });
  } catch (err) {
    return handleApiError(err);
  }
}
