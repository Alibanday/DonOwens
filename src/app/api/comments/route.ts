import { prisma } from "@/lib/db";
import { fail, getClientIp, handleApiError, ok } from "@/lib/api";
import { checkRateLimit } from "@/lib/rate-limit";
import { commentSchema } from "@/lib/validations/public";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`comment:${ip}`, 8, 15 * 60 * 1000);
    if (!limit.allowed) {
      return fail("Too many comments submitted recently. Please try again later.", 429);
    }

    const body = await request.json();
    const parsed = commentSchema.parse(body);

    const post = await prisma.blogPost.findFirst({
      where: { slug: parsed.postSlug, published: true },
      select: { id: true },
    });
    if (!post) {
      return fail("Blog post not found.", 404);
    }

    const comment = await prisma.blogComment.create({
      data: {
        postId: post.id,
        authorName: parsed.authorName,
        authorEmail: parsed.authorEmail,
        website: parsed.website
          ? /^https?:\/\//i.test(parsed.website)
            ? parsed.website
            : `https://${parsed.website}`
          : null,
        content: parsed.content,
        status: "PENDING",
      },
      select: { id: true },
    });

    return ok(
      {
        id: comment.id,
        message: "Thank you for your reply. Your comment is awaiting moderation.",
      },
      201
    );
  } catch (err) {
    return handleApiError(err);
  }
}
