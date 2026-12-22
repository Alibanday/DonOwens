import { prisma } from "@/lib/db";
import { fail, getClientIp, handleApiError, ok } from "@/lib/api";
import { checkRateLimit } from "@/lib/rate-limit";
import { appointmentSchema } from "@/lib/validations/public";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`appointment:${ip}`, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      return fail("Too many requests. Please try again shortly or call us directly.", 429);
    }

    const body = await request.json();
    const parsed = appointmentSchema.parse(body);

    const appt = await prisma.appointment.create({
      data: {
        service: parsed.service,
        preferredDays: JSON.stringify(parsed.preferredDays),
        preferredTimes: JSON.stringify(parsed.preferredTimes),
        name: parsed.name,
        email: parsed.email,
        phone: parsed.phone || null,
        message: parsed.message || null,
      },
      select: { id: true, createdAt: true },
    });

    return ok(
      { id: appt.id, message: "Request received. Don will reach out to confirm your time." },
      201
    );
  } catch (err) {
    return handleApiError(err);
  }
}
