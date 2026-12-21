import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";
import { slugify } from "@/lib/slug";
import { productEditSchema } from "@/lib/validations/admin";
import { blankToNull, dollarsToCents } from "@/lib/admin-data";

/* Stock is changed on the Inventory page, so every change is logged; editing a product leaves it as it is */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);
    const { id } = await params;
    const body = productEditSchema.parse(await request.json());

    const updated = await prisma.product.update({
      where: { id },
      data: {
        name: body.name,
        slug: slugify(body.slug || body.name),
        category: body.category,
        subtitle: body.subtitle || null,
        description: body.description,
        priceCents: dollarsToCents(body.priceDollars),
        priceLabel: body.priceLabel,
        priceNote: body.priceNote || null,
        imageUrl: body.imageUrl,
        specsJson: body.specsJson ?? undefined,
        bannerUrl: body.bannerUrl || null,
        galleryJson: body.galleryJson ?? null,
        optionsJson: body.optionsJson ?? undefined,
        trackStock: body.trackStock,
        featured: body.featured,
        published: body.published,
        sku: blankToNull(body.sku),
        lowStockThreshold: body.lowStockThreshold,
        costCents: dollarsToCents(body.costDollars),
      },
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
    await prisma.product.delete({ where: { id } });
    return ok({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
