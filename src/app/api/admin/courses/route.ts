import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";
import { courseSchema } from "@/lib/validations/admin";
import { ACTIVE_ORDER_STATUSES, courseData } from "@/lib/admin-data";

/* Courses, each with how many places are taken by open orders */
export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);
    const [courses, taken] = await Promise.all([
      prisma.course.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] }),
      prisma.orderItem.groupBy({
        by: ["courseId"],
        where: { kind: "COURSE", order: { status: { in: ACTIVE_ORDER_STATUSES } } },
        _sum: { quantity: true },
      }),
    ]);
    const byCourse = new Map(taken.map((t) => [t.courseId, t._sum.quantity ?? 0]));
    return ok(courses.map((c) => ({ ...c, enrolled: byCourse.get(c.id) ?? 0 })));
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);
    const body = courseSchema.parse(await request.json());
    const created = await prisma.course.create({ data: courseData(body) });
    return ok(created, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
