import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";
import { testimonialSchema } from "@/lib/validations/admin";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);
    const { id } = await params;
    const body = testimonialSchema.parse(await request.json());

    const updated = await prisma.testimonial.update({
      where: { id },
      data: {
        authorName: body.authorName,
        authorRole: body.authorRole,
        initials: body.initials.toUpperCase(),
        quote: body.quote,
        metricVal: body.metricVal || null,
        metricUnit: body.metricUnit || null,
        metricDesc: body.metricDesc || null,
        featured: body.featured,
        sortOrder: body.sortOrder,
        published: body.published,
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
    await prisma.testimonial.delete({ where: { id } });
    return ok({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
