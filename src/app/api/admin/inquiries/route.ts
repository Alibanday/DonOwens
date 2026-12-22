import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";

export async function GET(request: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const type = searchParams.get("type");

    const rows = await prisma.inquiry.findMany({
      where: {
        ...(status && status !== "ALL" ? { status } : {}),
        ...(type && type !== "ALL" ? { type } : {}),
      },
      orderBy: { createdAt: "desc" },
    });

    return ok(rows);
  } catch (err) {
    return handleApiError(err);
  }
}
