import { prisma } from "@/lib/db";
import {
  applyPost,
  escapeHtml,
  htmlResponse,
  isoDay,
  longDate,
  plainText,
  postDate,
  readPage,
  replaceBetween,
  type PostView,
} from "@/lib/html-pages";

/*
 * Blog, served from src/html/blog.html, the original design.
 * The newest published post fills the top feature; every published post gets a card.
 */
export const dynamic = "force-dynamic";

function card(post: PostView, first: boolean) {
  const d = postDate(post);
  const words = plainText(post.content).split(/\s+/);
  const excerpt = escapeHtml(words.slice(0, 45).join(" ")) + (words.length > 45 ? "&hellip;" : "");
  const search = `${post.title} ${post.category} ${plainText(post.content)} ${post.authorName}`
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return `      <a class="post-card${first ? " is-wide" : ""}" href="/blog/${escapeHtml(post.slug)}" data-cat="${escapeHtml(post.category.toLowerCase())}"
         data-text="${escapeHtml(search)}">
        <div class="pc-inner">
          <div class="pc-media">
            <img src="${escapeHtml(post.coverImage)}" alt="${escapeHtml(post.coverAlt || post.title)}" width="1024" height="1024" loading="lazy">
            <div class="pc-tags">
${first ? `              <span class="tag tag-red"><i data-lucide="star"></i>Latest post</span>\n` : ""}              <span class="tag"><i data-lucide="dumbbell"></i>${escapeHtml(post.category)}</span>
            </div>
          </div>
          <div class="pc-body">
            <h3 class="pc-title">${escapeHtml(post.title)}</h3>
            <p class="pc-excerpt">${excerpt}</p>
            <div class="pc-foot">
              <div class="meta">
                <span><i data-lucide="user-round"></i>${escapeHtml(post.authorName)}</span>
                <span><i data-lucide="calendar"></i><time datetime="${isoDay(d)}">${longDate(d)}</time></span>
                <span><i data-lucide="clock"></i>${post.readTimeMinutes} min read</span>
              </div>
              <span class="pc-go" aria-hidden="true"><i data-lucide="arrow-up-right"></i></span>
            </div>
          </div>
        </div>
      </a>
`;
}

export async function GET() {
  const [page, posts] = await Promise.all([
    readPage("blog.html"),
    prisma.blogPost.findMany({
      where: { published: true },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    }),
  ]);
  let html = page;

  if (posts.length > 0) {
    // The top feature and the quote show the newest post
    const cut = html.indexOf('<section class="posts"');
    if (cut > 0) html = applyPost(html.slice(0, cut), posts[0]) + html.slice(cut);
    html = replaceBetween(html, "<!--POSTS_START-->", "<!--POSTS_END-->", posts.map((p, i) => card(p, i === 0)).join(""));
  } else {
    html = replaceBetween(html, "<!--POSTS_START-->", "<!--POSTS_END-->", "");
  }

  return htmlResponse(html);
}
