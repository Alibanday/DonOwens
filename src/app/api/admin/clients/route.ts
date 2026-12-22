import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";
import { clientSchema } from "@/lib/validations/admin";
import { blankToNull, parseDate } from "@/lib/admin-data";

/* Clients, with their latest log entry and how many entries and orders they have */
export async function GET(request: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const q = (url.searchParams.get("q") || "").trim();

    const rows = await prisma.client.findMany({
      where: {
        ...(status && status !== "ALL" ? { status } : {}),
        ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, { phone: { contains: q, mode: "insensitive" } }] } : {}),
      },
      orderBy: [{ updatedAt: "desc" }],
      include: {
        logs: { orderBy: { loggedAt: "desc" }, take: 1, select: { title: true, type: true, loggedAt: true } },
        _count: { select: { logs: true, orders: true } },
      },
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
    const body = clientSchema.parse(await request.json());
    const created = await prisma.client.create({
      data: {
        name: body.name,
        email: blankToNull(body.email?.toLowerCase()),
        phone: blankToNull(body.phone),
        program: body.program,
        status: body.status,
        startDate: parseDate(body.startDate),
        goals: blankToNull(body.goals),
        notes: blankToNull(body.notes),
      },
    });
    return ok(created, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
