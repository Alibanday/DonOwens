import { prisma } from "@/lib/db";
import {
  applyPost,
  DESIGN_POST,
  escapeHtml,
  htmlResponse,
  longDate,
  plainText,
  readPage,
  replaceAll,
  replaceBetween,
} from "@/lib/html-pages";

/*
 * A blog post, served from src/html/post-seize-the-day.html, the original design,
 * filled with the post from Admin > Blog. Approved comments show above the reply form.
 */
export const dynamic = "force-dynamic";

async function notFound() {
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Post not found | Don Owens Fitness</title></head>
<body style="font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;background:#FAFAFA;color:#222">
<div style="text-align:center"><h1>Post not found</h1><p><a href="/blog" style="color:#E84F4A">Back to the blog</a></p></div></body></html>`;
  return htmlResponse(html, 404);
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await prisma.blogPost.findFirst({
    where: { slug, published: true },
    include: {
      comments: { where: { status: "APPROVED" }, orderBy: { createdAt: "asc" } },
    },
  });
  if (!post) return notFound();

  let html = await readPage("post-seize-the-day.html");

  // The post's own words
  const paragraphs = post.content
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) =>
      p.startsWith("##")
        ? `      <h2 class="prose-kicker" data-reveal>${escapeHtml(p.replace(/^##\s*/, ""))}</h2>`
        : `      <p class="prose-body" data-reveal>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`
    )
    .join("\n");
  html = replaceBetween(html, "<!--PROSE_START-->", "<!--PROSE_END-->", paragraphs + "\n");
  html = replaceBetween(html, "<!--PULL_START-->", "<!--PULL_END-->", post.pullQuote ? null : "");

  // Title, link, picture, date, category (the design's own post keeps its written-out details)
  const isDesignPost = post.slug === DESIGN_POST.slug && post.title === DESIGN_POST.title;
  if (!isDesignPost) {
    const words = plainText(post.content).split(/\s+/).filter(Boolean);
    html = html.replace(/"wordCount": \d+/, `"wordCount": ${words.length}`);
    html = html.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${escapeHtml(post.excerpt)}">`);
    html = html.replace(/("@type": "BlogPosting",\r?\n  "headline": "[^"]*",\r?\n  "description": )"[^"]*"/, (m, a) => a + JSON.stringify(post.excerpt));
    html = html.replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${escapeHtml(post.pullQuote || post.excerpt)}">`);
  }
  // The big title is written over two lines
  const t = post.title.split(/\s+/);
  const half = Math.max(1, Math.ceil(t.length / 3));
  const lines = t.length > 1 ? [t.slice(0, half).join(" "), t.slice(half).join(" ")] : [post.title];
  html = html.replace(
    /<h1 class="p-title" id="postTitle" aria-label="[^"]*">[\s\S]*?<\/h1>/,
    `<h1 class="p-title" id="postTitle" aria-label="${escapeHtml(post.title)}">\n` +
      lines.map((l) => `        <span class="hl" aria-hidden="true"><span class="hl-in">${escapeHtml(l)}</span></span>`).join("\n") +
      "\n      </h1>"
  );
  html = applyPost(html, post);
  html = html.replace('var POST_SLUG = "seize-the-day";', `var POST_SLUG = ${JSON.stringify(post.slug).replace(/</g, "\\u003c")};`);

  // Approved comments
  const n = post.comments.length;
  if (n > 0) {
    const list = post.comments
      .map(
        (c) => `      <div class="no-comments" data-reveal>
        <span class="ico-box"><i data-lucide="message-circle"></i></span>
        <div><strong>${escapeHtml(c.authorName)} <small style="font-weight:500;opacity:.7">${longDate(c.createdAt)}</small></strong><span>${escapeHtml(c.content).replace(/\n/g, "<br>")}</span></div>
      </div>
`
      )
      .join("");
    html = replaceBetween(html, "<!--COMMENTS_START-->", "<!--COMMENTS_END-->", list);
    html = replaceAll(html, "<span>Comments</span><strong>Be the first</strong>", `<span>Comments</span><strong>${n} ${n === 1 ? "comment" : "comments"}</strong>`);
  }

  return htmlResponse(html);
}
