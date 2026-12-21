import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";

/* People who contacted Don through the website and are not clients yet */
export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);

    const [inquiries, appointments, clients] = await Promise.all([
      prisma.inquiry.findMany({ where: { status: { not: "ARCHIVED" } }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.appointment.findMany({ where: { status: { not: "CANCELLED" } }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.client.findMany({ where: { email: { not: null } }, select: { email: true } }),
    ]);
    const known = new Set(clients.map((c) => (c.email || "").toLowerCase()));

    const leads = new Map<string, { name: string; email: string; phone: string | null; source: string; program: string; date: Date; message: string | null }>();
    for (const a of appointments) {
      const key = a.email.toLowerCase();
      if (known.has(key) || leads.has(key)) continue;
      leads.set(key, { name: a.name, email: key, phone: a.phone, source: "Appointment request", program: a.service, date: a.createdAt, message: a.message });
    }
    for (const i of inquiries) {
      const key = i.email.toLowerCase();
      if (known.has(key) || leads.has(key)) continue;
      const program = i.type === "GYM_COACHING" ? "Coaching for your gym" : "One on one coaching";
      leads.set(key, { name: i.name, email: key, phone: i.phone, source: `${i.type.replace(/_/g, " ").toLowerCase()} inquiry`, program, date: i.createdAt, message: i.message });
    }
    return ok([...leads.values()].sort((a, b) => b.date.getTime() - a.date.getTime()));
  } catch (err) {
    return handleApiError(err);
  }
}
