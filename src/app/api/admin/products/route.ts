import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";
import { slugify } from "@/lib/slug";
import { productEditSchema } from "@/lib/validations/admin";
import { adjustStock, blankToNull, dollarsToCents } from "@/lib/admin-data";

export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);
    const rows = await prisma.product.findMany({ orderBy: { createdAt: "desc" } });
    return ok(rows);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);

    const body = productEditSchema.parse(await request.json());
    const slug = slugify(body.slug || body.name);

    const created = await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          name: body.name,
          slug,
          category: body.category,
          subtitle: body.subtitle || null,
          description: body.description,
          priceCents: dollarsToCents(body.priceDollars),
          priceLabel: body.priceLabel,
          priceNote: body.priceNote || null,
          imageUrl: body.imageUrl,
          specsJson: body.specsJson || null,
          bannerUrl: body.bannerUrl || null,
          galleryJson: body.galleryJson || null,
          optionsJson: body.optionsJson || null,
          trackStock: body.trackStock,
          featured: body.featured,
          published: body.published,
          sku: blankToNull(body.sku),
          lowStockThreshold: body.lowStockThreshold,
          costCents: dollarsToCents(body.costDollars),
          stockQuantity: 0,
          inStock: !body.trackStock,
        },
      });
      if (body.stockQuantity > 0) {
        await adjustStock(tx, product.id, body.stockQuantity, "RESTOCK", "Opening stock");
      }
      return tx.product.findUniqueOrThrow({ where: { id: product.id } });
    });
    return ok(created, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
