import { prisma } from "@/lib/db";
import { escapeHtml as e, htmlResponse, readPage, replaceBetween } from "@/lib/html-pages";
import {
  SITE,
  categoryIcon,
  getPublishedPosts,
  isoDay,
  jsonLd,
  longDate,
  postCard,
  postDate,
  renderContent,
  wordCount,
} from "@/lib/blog";

/*
 * One blog post from Admin > Blog, in the design of src/html/post.html:
 * the cover and title, the post text, a contents list for longer posts,
 * approved comments and up to three more posts.
 */
export const dynamic = "force-dynamic";

const abs = (url: string) => (url.startsWith("/") ? SITE + url : url);

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await prisma.blogPost.findFirst({
    where: { slug, published: true },
    include: { comments: { where: { status: "APPROVED" }, orderBy: { createdAt: "asc" } } },
  });
  if (!post) return new Response(null, { status: 307, headers: { Location: "/blog" } });

  const [page, all] = await Promise.all([readPage("post.html"), getPublishedPosts()]);
  const d = postDate(post);
  const url = `${SITE}/blog/${post.slug}`;
  const title = e(post.title);
  const icon = categoryIcon(post.category);
  const { html: prose, headings } = renderContent(post.content);
  const n = post.comments.length;

  /* ---------- Head ---------- */
  const headMeta = `<title>${title} | Don Owens Fitness Blog</title>
<meta name="description" content="${e(post.excerpt.slice(0, 300))}">
<link rel="canonical" href="${e(url)}">
<meta name="theme-color" content="#161616">
<meta property="og:type" content="article">
<meta property="og:title" content="${title} | Don Owens Fitness">
<meta property="og:description" content="${e(post.pullQuote || post.excerpt)}">
<meta property="og:url" content="${e(url)}">
<meta property="og:image" content="${e(abs(post.coverImage))}">
<meta property="article:published_time" content="${d.toISOString()}">
<meta property="article:modified_time" content="${post.updatedAt.toISOString()}">
<meta property="article:section" content="${e(post.category)}">
<meta name="twitter:card" content="summary_large_image">`;
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: post.excerpt,
      url,
      mainEntityOfPage: url,
      datePublished: d.toISOString(),
      dateModified: post.updatedAt.toISOString(),
      articleSection: post.category,
      wordCount: wordCount(post.content),
      image: abs(post.coverImage),
      author: { "@type": "Person", name: post.authorName },
      publisher: { "@type": "Organization", name: "Don Owens Fitness" },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE}/blog` },
        { "@type": "ListItem", position: 3, name: post.title, item: url },
      ],
    },
  ];

  /* ---------- Hero ---------- */
  const heroImg = `<img class="cine" id="pImg" src="${e(post.coverImage)}" alt="${e(post.coverAlt || post.title)}" fetchpriority="high">`;
  const chips = `        <span class="chip chip-red"><i data-lucide="${icon}"></i>${e(post.category)}</span>
        <span class="chip"><i data-lucide="calendar"></i><time datetime="${isoDay(d)}">${longDate(d)}</time></span>
        <span class="chip"><i data-lucide="clock"></i>${post.readTimeMinutes} min read</span>`;
  // The big title runs over two lines: about a third of the words on the first
  const words = post.title.split(/\s+/);
  const cut = Math.max(1, Math.ceil(words.length / 3));
  const lines = words.length > 1 ? [words.slice(0, cut).join(" "), words.slice(cut).join(" ")] : [post.title];
  const heroTitle = `<h1 class="p-title" id="postTitle" aria-label="${title}">
${lines.map((l) => `        <span class="hl" aria-hidden="true"><span class="hl-in">${e(l)}</span></span>`).join("\n")}
      </h1>`;

  /* ---------- Article ---------- */
  const pull = post.pullQuote
    ? `      <figure class="pull" data-reveal>
        <span class="quote-mark" aria-hidden="true"><i data-lucide="quote"></i></span>
        <blockquote id="pullText">${e(post.pullQuote)}</blockquote>
        <figcaption>
          <img src="/images/don-owens-avatar.png" alt="" width="44" height="44" loading="lazy">
          <span><strong>${e(post.authorName)}</strong>, Founder and coach</span>
        </figcaption>
      </figure>`
    : "";
  const filed = `<a class="pill-link" href="/blog#posts"><i data-lucide="${icon}"></i>${e(post.category)}</a>`;
  const mailto = `mailto:?subject=${encodeURIComponent(`${post.title} from Don Owens Fitness`)}&body=${encodeURIComponent(url)}`;
  const facts = `            <li class="fact"><span class="ico-soft"><i data-lucide="user-round"></i></span><div><span>Written by</span><strong>${e(post.authorName)}</strong></div></li>
            <li class="fact"><span class="ico-soft"><i data-lucide="calendar"></i></span><div><span>Published</span><strong><time datetime="${isoDay(d)}">${longDate(d)}</time></strong></div></li>
            <li class="fact"><span class="ico-soft"><i data-lucide="${icon}"></i></span><div><span>Category</span><strong>${e(post.category)}</strong></div></li>
            <li class="fact"><a href="#comments" style="display:flex;align-items:center;gap:14px;width:100%"><span class="ico-soft"><i data-lucide="message-circle"></i></span><div><span>Comments</span><strong>${n ? `${n} ${n === 1 ? "comment" : "comments"}` : "Be the first"}</strong></div></a></li>`;
  const toc =
    headings.length >= 2
      ? `        <nav class="toc" data-reveal aria-label="In this post">
          <h2>In this post</h2>
          <ol>${headings.map((h) => `<li><a href="#${h.id}">${e(h.text)}</a></li>`).join("")}</ol>
        </nav>`
      : "";

  /* ---------- More posts: same topic first, then the newest ---------- */
  const others = all.filter((p) => p.id !== post.id);
  const more = [...others.filter((p) => p.category === post.category), ...others.filter((p) => p.category !== post.category)]
    .slice(0, 3)
    .map((p) => postCard(p))
    .join("\n");

  let html = page
    .split("__HEAD_META__").join(headMeta)
    .split("__PRELOAD__").join(`<link rel="preload" as="image" href="${e(post.coverImage)}">`)
    .split("__LD__").join(jsonLd(ld))
    .split("<!--HERO_IMG-->").join(heroImg)
    .split("<!--HERO_CHIPS-->").join(chips)
    .split("<!--HERO_TITLE-->").join(heroTitle)
    .split("<!--PROSE-->").join(prose)
    .split("<!--PULL-->").join(pull)
    .split("<!--FILED-->").join(filed)
    .split("__MAILTO__").join(e(mailto))
    .split("<!--FACTS-->").join(facts)
    .split("<!--TOC-->").join(toc)
    .split("<!--MORE-->").join(more)
    .split("__POST_SLUG__").join(JSON.stringify(post.slug).replace(/</g, "\\u003c"));

  /* ---------- Approved comments ---------- */
  if (n > 0) {
    const list = post.comments
      .map(
        (c) => `      <div class="no-comments" data-reveal>
        <span class="ico-box"><i data-lucide="message-circle"></i></span>
        <div><strong>${e(c.authorName)} <small style="font-weight:500;opacity:.7">${longDate(c.createdAt)}</small></strong><span>${e(c.content).replace(/\n/g, "<br>")}</span></div>
      </div>
`
      )
      .join("");
    html = replaceBetween(html, "<!--COMMENTS_START-->", "<!--COMMENTS_END-->", list);
  }
  return htmlResponse(html);
}
