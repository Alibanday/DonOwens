import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";
import { clientSchema } from "@/lib/validations/admin";
import { blankToNull, parseDate } from "@/lib/admin-data";

/* One client with their full log, orders, and what they sent through the website */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);
    const { id } = await params;
    const client = await prisma.client.findUnique({
      where: { id },
      include: {
        logs: { orderBy: { loggedAt: "desc" } },
        orders: { orderBy: { createdAt: "desc" }, include: { items: true } },
      },
    });
    if (!client) return fail("Client not found.", 404);

    const email = client.email;
    const [inquiries, appointments, quotes] = email
      ? await Promise.all([
          prisma.inquiry.findMany({ where: { email }, orderBy: { createdAt: "desc" } }),
          prisma.appointment.findMany({ where: { email }, orderBy: { createdAt: "desc" } }),
          prisma.quoteRequest.findMany({ where: { email }, orderBy: { createdAt: "desc" } }),
        ])
      : [[], [], []];
    return ok({ ...client, inquiries, appointments, quotes });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);
    const { id } = await params;
    const body = clientSchema.parse(await request.json());
    const updated = await prisma.client.update({
      where: { id },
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
    await prisma.client.delete({ where: { id } });
    return ok({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
