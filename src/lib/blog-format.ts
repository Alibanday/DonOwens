/*
 * Blog post text: plain text with a few simple marks, turned into safe HTML.
 * No server code here, so the dashboard editor can use it for its live preview.
 *
 *   blank line         new paragraph
 *   ## Heading         heading (### for a smaller one)
 *   - item             bullet list (1. item for a numbered list)
 *   > text             quote
 *   ![alt](image-url)  picture on its own line
 *   **bold**  *italic*  [link text](https://...)
 */

export const SITE = "https://www.donowensfitness.com";

function e(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export function categorySlug(category: string) {
  return category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "general";
}

export function readMinutes(content: string) {
  return Math.max(1, Math.round(wordCount(content) / 220));
}

function safeUrl(url: string) {
  const u = url.trim();
  if (/^https?:\/\/[^\s"'<>]+$/i.test(u) || /^\/[^\s"'<>]*$/.test(u) || /^mailto:[^\s"'<>]+$/i.test(u)) return u;
  return null;
}

/* Bold, italic and links inside a line. Input is already escaped. */
function inline(escaped: string) {
  return escaped
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, text: string, href: string) => {
      const url = safeUrl(href.replace(/&amp;/g, "&"));
      if (!url) return m;
      const external = /^https?:/i.test(url) && !url.startsWith(SITE);
      return `<a href="${e(url)}"${external ? ' target="_blank" rel="noopener"' : ""}>${text}</a>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
}

export function plainText(content: string) {
  return content
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s*(#{2,3}|>|-|\*|\d+\.)\s+/gm, "")
    .replace(/\*\*?([^*]+)\*\*?/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

export function wordCount(content: string) {
  return plainText(content).split(" ").filter(Boolean).length;
}

/* Post text as HTML for the article; headings get ids for the contents list */
export function renderContent(content: string) {
  const blocks = content.replace(/\r\n/g, "\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  const headings: { id: string; text: string }[] = [];
  const used = new Set<string>();
  const html = blocks
    .map((block) => {
      const lines = block.split("\n").map((l) => l.trim());
      const h = /^(#{2,3})\s+(.+)$/.exec(lines[0]);
      if (h && lines.length === 1) {
        const text = h[2].replace(/#+$/, "").trim();
        let id = categorySlug(text).slice(0, 60);
        while (used.has(id)) id += "-2";
        used.add(id);
        if (h[1] === "##") headings.push({ id, text });
        const tag = h[1] === "##" ? "h2" : "h3";
        return `      <${tag} class="prose-kicker${tag === "h3" ? " is-sub" : ""}" id="${id}" data-reveal>${inline(e(text))}</${tag}>`;
      }
      const img = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(block);
      if (img) {
        const src = safeUrl(img[2]);
        if (src)
          return `      <figure class="prose-figure" data-reveal><img src="${e(src)}" alt="${e(img[1])}" loading="lazy">${img[1] ? `<figcaption>${e(img[1])}</figcaption>` : ""}</figure>`;
      }
      if (lines.every((l) => /^[-*]\s+/.test(l)))
        return `      <ul class="prose-list" data-reveal>${lines.map((l) => `<li>${inline(e(l.replace(/^[-*]\s+/, "")))}</li>`).join("")}</ul>`;
      if (lines.every((l) => /^\d+[.)]\s+/.test(l)))
        return `      <ol class="prose-list" data-reveal>${lines.map((l) => `<li>${inline(e(l.replace(/^\d+[.)]\s+/, "")))}</li>`).join("")}</ol>`;
      if (lines.every((l) => /^>\s?/.test(l)))
        return `      <blockquote class="prose-quote" data-reveal>${lines.map((l) => inline(e(l.replace(/^>\s?/, "")))).join("<br>")}</blockquote>`;
      return `      <p class="prose-body" data-reveal>${lines.map((l) => inline(e(l))).join("<br>")}</p>`;
    })
    .join("\n");
  return { html, headings };
}

