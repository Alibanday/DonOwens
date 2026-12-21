import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";
import { testimonialSchema } from "@/lib/validations/admin";

export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);
    const rows = await prisma.testimonial.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
    return ok(rows);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);
    const body = testimonialSchema.parse(await request.json());

    const created = await prisma.testimonial.create({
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
    return ok(created, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
