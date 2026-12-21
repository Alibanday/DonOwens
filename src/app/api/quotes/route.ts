import { prisma } from "@/lib/db";
import { fail, getClientIp, handleApiError, ok } from "@/lib/api";
import { checkRateLimit } from "@/lib/rate-limit";
import { quoteRequestSchema } from "@/lib/validations/public";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`quote:${ip}`, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      return fail("Too many quote requests. Please call us directly for immediate help.", 429);
    }

    const body = await request.json();
    const parsed = quoteRequestSchema.parse(body);

    let productId: string | null = null;
    if (parsed.productId) {
      const exists = await prisma.product.findUnique({
        where: { id: parsed.productId },
        select: { id: true },
      });
      if (exists) productId = exists.id;
    }

    const quote = await prisma.quoteRequest.create({
      data: {
        productId,
        productName: parsed.productName,
        name: parsed.name,
        email: parsed.email,
        phone: parsed.phone || null,
        organization: parsed.organization || null,
        quantity: parsed.quantity,
        message: parsed.message || null,
      },
      select: { id: true, createdAt: true },
    });

    return ok(
      { id: quote.id, message: "Quote request sent. Don will follow up with pricing and delivery details." },
      201
    );
  } catch (err) {
    return handleApiError(err);
  }
}
