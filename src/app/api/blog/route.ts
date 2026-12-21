import { prisma } from "@/lib/db";
import { handleApiError, ok } from "@/lib/api";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim();

    const posts = await prisma.blogPost.findMany({
      where: {
        published: true,
        ...(q
          ? {
              OR: [
                { title: { contains: q } },
                { excerpt: { contains: q } },
                { content: { contains: q } },
                { category: { contains: q } },
              ],
            }
          : {}),
      },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        slug: true,
        title: true,
        excerpt: true,
        coverImage: true,
        coverAlt: true,
        category: true,
        readTimeMinutes: true,
        publishedAt: true,
        authorName: true,
      },
    });

    return ok(posts);
  } catch (err) {
    return handleApiError(err);
  }
}
