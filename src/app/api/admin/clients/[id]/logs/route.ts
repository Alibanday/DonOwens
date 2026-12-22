import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";
import { clientLogSchema } from "@/lib/validations/admin";
import { blankToNull, parseDate } from "@/lib/admin-data";

/* Add an entry to a client's log: a session, check-in, measurement, payment or note */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);
    const { id } = await params;
    const body = clientLogSchema.parse(await request.json());
    const log = await prisma.clientLog.create({
      data: {
        clientId: id,
        type: body.type,
        title: body.title,
        details: blankToNull(body.details),
        weightLbs: body.weightLbs ?? null,
        loggedAt: parseDate(body.loggedAt) ?? new Date(),
      },
    });
    await prisma.client.update({ where: { id }, data: { updatedAt: new Date() } });
    return ok(log, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
