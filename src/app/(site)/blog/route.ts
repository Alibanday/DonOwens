import { escapeHtml as e, htmlResponse, readPage } from "@/lib/html-pages";
import {
  SITE,
  categoryIcon,
  excerptOf,
  getPublishedPosts,
  isoDay,
  jsonLd,
  longDate,
  postCard,
  postDate,
} from "@/lib/blog";

/*
 * The blog, in the design of src/html/blog.html, built from the published posts in Admin > Blog:
 * the newest post opens the page, its pull quote follows, then every post as a card.
 */
export const dynamic = "force-dynamic";

const FALLBACK_IMAGE = "/images/don-owens.jpg";

export async function GET() {
  const [page, posts] = await Promise.all([readPage("blog.html"), getPublishedPosts()]);
  const latest = posts[0];

  /* ---------- Top feature: the newest post ---------- */
  let featImg: string, featBand: string, featInfo: string, quoteText: string, quoteFrom: string;
  if (latest) {
    const d = postDate(latest);
    featImg = `<img class="cine" id="winImg" src="${e(latest.coverImage)}" alt="${e(latest.coverAlt || latest.title)}" fetchpriority="high">`;
    featBand = `<i data-lucide="book-open"></i>Latest post: ${e(latest.title)}`;
    featInfo = `        <div class="chips fi-item">
          <span class="chip chip-red"><i data-lucide="star"></i>Latest post</span>
          <span class="chip"><i data-lucide="${categoryIcon(latest.category)}"></i>${e(latest.category)}</span>
          <span class="chip"><i data-lucide="calendar"></i><time datetime="${isoDay(d)}">${longDate(d)}</time></span>
          <span class="chip"><i data-lucide="clock"></i>${latest.readTimeMinutes} min read</span>
        </div>
        <h2 class="feature-title fi-item" id="featureTitle">${e(latest.title)}</h2>
        <p class="feature-excerpt fi-item">${excerptOf(latest, 40)}</p>
        <div class="feature-row fi-item">
          <div class="byline">
            <img src="/images/don-owens-avatar.png" alt="" width="48" height="48" loading="lazy">
            <div><strong>${e(latest.authorName)}</strong><span>Founder and coach</span></div>
          </div>
          <a class="btn btn-red-on-dark magnetic" href="/blog/${e(latest.slug)}">Read the post
            <span class="btn-ico"><i data-lucide="arrow-up-right"></i><i data-lucide="arrow-up-right"></i></span></a>
        </div>`;
    quoteText = e(latest.pullQuote || latest.excerpt);
    quoteFrom = `From <a href="/blog/${e(latest.slug)}">${e(latest.title)}</a>`;
  } else {
    featImg = `<img class="cine" id="winImg" src="${FALLBACK_IMAGE}" alt="Coach Don Owens in his gym" fetchpriority="high">`;
    featBand = `<i data-lucide="book-open"></i>New posts coming soon`;
    featInfo = `        <div class="chips fi-item"><span class="chip chip-red"><i data-lucide="pencil"></i>Coming soon</span></div>
        <h2 class="feature-title fi-item" id="featureTitle">The first posts are on the way</h2>
        <p class="feature-excerpt fi-item">Don is writing up his training notes on health, nutrition and a balanced and happy lifestyle. Check back soon.</p>
        <div class="feature-row fi-item">
          <div class="byline">
            <img src="/images/don-owens-avatar.png" alt="" width="48" height="48" loading="lazy">
            <div><strong>Don Owens</strong><span>Founder and coach</span></div>
          </div>
          <a class="btn btn-red-on-dark magnetic" href="/schedule-an-appointment">Book a consultation
            <span class="btn-ico"><i data-lucide="arrow-up-right"></i><i data-lucide="arrow-up-right"></i></span></a>
        </div>`;
    quoteText = "Everyone should enjoy health, nutrition and a balanced and happy lifestyle.";
    quoteFrom = "Founder and coach";
  }

  /* ---------- Cards ---------- */
  const cards = posts.map((p, i) => postCard(p, { wide: i === 0, latest: i === 0 })).join("\n");
  const noPosts = posts.length
    ? ""
    : `    <div class="no-posts" data-reveal>
      <span class="ico-box"><i data-lucide="pencil"></i></span>
      <div><h3>No posts yet</h3><p>New posts from Don will show here as soon as they are published.</p></div>
    </div>`;

  /* ---------- Search engines ---------- */
  const ld = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "Don Owens Fitness blog",
    description: "Training notes from Don Owens, a personal trainer in Noblesville, Indiana.",
    url: `${SITE}/blog`,
    publisher: { "@type": "Organization", name: "Don Owens Fitness" },
    blogPost: posts.slice(0, 20).map((p) => ({
      "@type": "BlogPosting",
      headline: p.title,
      url: `${SITE}/blog/${p.slug}`,
      datePublished: postDate(p).toISOString(),
      dateModified: p.updatedAt.toISOString(),
      author: { "@type": "Person", name: p.authorName },
      image: p.coverImage.startsWith("/") ? SITE + p.coverImage : p.coverImage,
      articleSection: p.category,
    })),
  };
  const heroImage = latest?.coverImage ?? FALLBACK_IMAGE;

  const html = page
    .split("__OG_IMAGE__").join(e(heroImage.startsWith("/") ? SITE + heroImage : heroImage))
    .split("__PRELOAD__").join(`<link rel="preload" as="image" href="${e(heroImage)}">`)
    .split("__LD__").join(jsonLd(ld))
    .split("<!--FEAT_IMG-->").join(featImg)
    .split("<!--FEAT_BAND-->").join(featBand)
    .split("<!--FEAT_INFO-->").join(featInfo)
    .split("<!--QUOTE_TEXT-->").join(quoteText)
    .split("<!--QUOTE_FROM-->").join(quoteFrom)
    .split("<!--POSTS-->").join(cards)
    .split("<!--NO_POSTS-->").join(noPosts);
  return htmlResponse(html);
}
