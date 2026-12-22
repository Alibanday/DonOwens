import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";
import { faqSchema } from "@/lib/validations/admin";

export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);
    const rows = await prisma.faqItem.findMany({
      orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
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
    const body = faqSchema.parse(await request.json());

    const created = await prisma.faqItem.create({ data: body });
    return ok(created, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
