import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";

export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);

    const [
      newInquiries,
      totalInquiries,
      pendingAppointments,
      totalAppointments,
      newQuotes,
      pendingComments,
      publishedPosts,
      totalPosts,
      productsCount,
      settings,
      recentInquiries,
      recentAppointments,
    ] = await Promise.all([
      prisma.inquiry.count({ where: { status: "NEW" } }),
      prisma.inquiry.count(),
      prisma.appointment.count({ where: { status: "PENDING" } }),
      prisma.appointment.count(),
      prisma.quoteRequest.count({ where: { status: "NEW" } }),
      prisma.blogComment.count({ where: { status: "PENDING" } }),
      prisma.blogPost.count({ where: { published: true } }),
      prisma.blogPost.count(),
      prisma.product.count({ where: { published: true } }),
      prisma.siteSettings.findUnique({ where: { id: "default" } }),
      prisma.inquiry.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
      prisma.appointment.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
    ]);

    return ok({
      counts: {
        newInquiries,
        totalInquiries,
        pendingAppointments,
        totalAppointments,
        newQuotes,
        pendingComments,
        publishedPosts,
        totalPosts,
        productsCount,
        monthlyClientLimit: settings?.monthlyClientLimit ?? 12,
        activeClientsCount: settings?.activeClientsCount ?? 9,
      },
      recentInquiries,
      recentAppointments,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
