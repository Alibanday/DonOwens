import { prisma } from "@/lib/db";
import { escapeHtml as e } from "@/lib/html-pages";
import { SITE, categorySlug, plainText } from "@/lib/blog-format";

export { SITE, categorySlug, plainText, renderContent, wordCount } from "@/lib/blog-format";

/* Blog posts from Admin > Blog, and the HTML pieces the blog pages are built from (post text: blog-format.ts) */

export type BlogPost = Awaited<ReturnType<typeof getPublishedPosts>>[number];


export async function getPublishedPosts() {
  return prisma.blogPost.findMany({
    where: { published: true },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    include: { _count: { select: { comments: { where: { status: "APPROVED" } } } } },
  });
}

export function postDate(p: { publishedAt: Date | null; createdAt: Date }) {
  return p.publishedAt ?? p.createdAt;
}
export function longDate(d: Date) {
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}
export function isoDay(d: Date) {
  return d.toISOString().slice(0, 10);
}

/* An icon that fits the topic, from Lucide */
export function categoryIcon(category: string) {
  const c = category.toLowerCase();
  if (/nutri|diet|food|meal|eat/.test(c)) return "apple";
  if (/mind|mental|discipline|motivat|mindset/.test(c)) return "brain";
  if (/one.?on.?one|personal|client/.test(c)) return "user-round";
  if (/gym|owner|club|business|staff/.test(c)) return "building-2";
  if (/equip|gear|shop|machine|product/.test(c)) return "shopping-bag";
  if (/health|well|recover|sleep/.test(c)) return "heart-pulse";
  if (/news|update|event/.test(c)) return "megaphone";
  return "dumbbell";
}

/* ---------- Cards ---------- */

export function excerptOf(p: { excerpt: string; content: string }, words = 34) {
  const text = (p.excerpt || plainText(p.content)).trim();
  const w = text.split(/\s+/);
  return e(w.slice(0, words).join(" ")) + (w.length > words ? "&hellip;" : "");
}

export function postCard(p: BlogPost, opts: { wide?: boolean; latest?: boolean } = {}) {
  const d = postDate(p);
  const cat = categorySlug(p.category);
  const search = `${p.title} ${p.category} ${p.excerpt} ${plainText(p.content)}`.toLowerCase().replace(/\s+/g, " ").slice(0, 1500);
  return `      <a class="post-card${opts.wide ? " is-wide" : ""}" href="/blog/${e(p.slug)}" data-cat="${e(cat)}" data-label="${e(p.category)}" data-icon="${categoryIcon(p.category)}" data-text="${e(search)}">
        <div class="pc-inner">
          <div class="pc-media">
            <img src="${e(p.coverImage)}" alt="${e(p.coverAlt || p.title)}" loading="lazy">
            <div class="pc-tags">
${opts.latest ? `              <span class="tag tag-red"><i data-lucide="star"></i>Latest post</span>\n` : ""}              <span class="tag"><i data-lucide="${categoryIcon(p.category)}"></i>${e(p.category)}</span>
            </div>
          </div>
          <div class="pc-body">
            <h3 class="pc-title">${e(p.title)}</h3>
            <p class="pc-excerpt">${excerptOf(p, opts.wide ? 45 : 26)}</p>
            <div class="pc-foot">
              <div class="meta">
                <span><i data-lucide="calendar"></i><time datetime="${isoDay(d)}">${longDate(d)}</time></span>
                <span><i data-lucide="clock"></i>${p.readTimeMinutes} min read</span>
              </div>
              <span class="pc-go" aria-hidden="true"><i data-lucide="arrow-up-right"></i></span>
            </div>
          </div>
        </div>
      </a>`;
}

export function jsonLd(value: unknown) {
  return JSON.stringify(value, null, 2).replace(/</g, "\\u003c");
}
