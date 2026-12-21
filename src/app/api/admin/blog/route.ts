import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";
import { estimateReadTime, slugify } from "@/lib/slug";
import { blogPostSchema } from "@/lib/validations/admin";

export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);

    const posts = await prisma.blogPost.findMany({
      orderBy: [{ updatedAt: "desc" }],
      include: { _count: { select: { comments: true } } },
    });
    return ok(posts);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);

    const body = blogPostSchema.parse(await request.json());
    const slug = slugify(body.slug || body.title);
    if (!slug) return fail("Could not generate a valid slug from the title.", 400);

    const post = await prisma.blogPost.create({
      data: {
        title: body.title,
        slug,
        excerpt: body.excerpt,
        content: body.content,
        pullQuote: body.pullQuote || null,
        coverImage: body.coverImage,
        coverAlt: body.coverAlt || body.title,
        category: body.category,
        readTimeMinutes: estimateReadTime(body.content),
        published: body.published,
        publishedAt: body.published ? new Date() : null,
        authorId: admin.userId,
        authorName: admin.name,
      },
    });
    return ok(post, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
