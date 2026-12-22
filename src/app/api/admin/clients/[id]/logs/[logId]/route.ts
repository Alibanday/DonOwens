import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string; logId: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);
    const { id, logId } = await params;
    await prisma.clientLog.delete({ where: { id: logId, clientId: id } });
    return ok({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
