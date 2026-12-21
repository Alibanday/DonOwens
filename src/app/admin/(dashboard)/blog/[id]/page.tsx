import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { BlogEditorForm } from "@/components/admin/BlogEditorForm";

export const dynamic = "force-dynamic";

export default async function EditBlogPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) notFound();

  return (
    <BlogEditorForm
      initial={{
        id: post.id,
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt,
        content: post.content,
        pullQuote: post.pullQuote,
        coverImage: post.coverImage,
        coverAlt: post.coverAlt,
        category: post.category,
        published: post.published,
      }}
    />
  );
}
