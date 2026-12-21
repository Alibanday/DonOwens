import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";
import { estimateReadTime, slugify } from "@/lib/slug";
import { blogPostSchema } from "@/lib/validations/admin";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);
    const { id } = await params;

    const post = await prisma.blogPost.findUnique({ where: { id } });
    if (!post) return fail("Post not found.", 404);
    return ok(post);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail("Unauthorized", 401);
    const { id } = await params;

    const existing = await prisma.blogPost.findUnique({ where: { id } });
    if (!existing) return fail("Post not found.", 404);

    const body = blogPostSchema.parse(await request.json());
    const slug = slugify(body.slug || body.title);

    const updated = await prisma.blogPost.update({
      where: { id },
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
        publishedAt: body.published ? existing.publishedAt ?? new Date() : null,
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
    await prisma.blogPost.delete({ where: { id } });
    return ok({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
