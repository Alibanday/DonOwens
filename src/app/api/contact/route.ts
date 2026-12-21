import { prisma } from "@/lib/db";
import { fail, getClientIp, handleApiError, ok } from "@/lib/api";
import { checkRateLimit } from "@/lib/rate-limit";
import { inquirySchema } from "@/lib/validations/public";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`contact:${ip}`, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      return fail("Too many submissions. Please try again shortly or call us directly.", 429);
    }

    const body = await request.json();
    const parsed = inquirySchema.parse(body);

    const inquiry = await prisma.inquiry.create({
      data: {
        type: parsed.type,
        name: parsed.name,
        email: parsed.email,
        phone: parsed.phone || null,
        organization: parsed.organization || null,
        teamSize: parsed.teamSize || null,
        subject: parsed.subject || null,
        message: parsed.message,
      },
      select: { id: true, createdAt: true },
    });

    return ok({ id: inquiry.id, message: "Thank you. Don will get back to you soon." }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
