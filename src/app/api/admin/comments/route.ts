import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";

export async function GET(request: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");

    const rows = await prisma.blogComment.findMany({
      where: status && status !== "ALL" ? { status } : undefined,
      include: { post: { select: { id: true, title: true, slug: true } } },
      orderBy: { createdAt: "desc" },
    });
    return ok(rows);
  } catch (err) {
    return handleApiError(err);
  }
}
