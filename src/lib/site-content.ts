import { prisma } from "@/lib/db";
import type { PublicSiteSettings } from "@/types";

/*
 * Dashboard content written into the hand-built designs in src/html:
 *   - Admin > Testimonials: the client story on Home, About, One on one coaching and Schedule
 *   - Admin > Settings: tagline, years of experience, monthly client limit, email (for Google)
 *   - Admin > FAQs: the questions on Home, One on one coaching and Coaching for your gym
 * Each swap looks for the exact words in the design, so the design stays as it is
 * until the dashboard says otherwise.
 */

function e(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function swap(html: string, from: string, to: string) {
  return html.split(from).join(to);
}
/* A JSON string for inside <script type="application/ld+json"> */
function ldString(value: string) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
export function numberWord(n: number) {
  if (!Number.isInteger(n) || n < 0 || n > 99) return String(n);
  if (n < 20) return ONES[n];
  return TENS[Math.floor(n / 10)] + (n % 10 ? "-" + ONES[n % 10] : "");
}
function capital(word: string) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/* ---------- Settings ---------- */

const DESIGN_TAGLINE = "Everyone should enjoy health, nutrition and a balanced and happy lifestyle.";
const DESIGN_YEARS = 40;
const DESIGN_LIMIT = 12;

export function applySettingsText(html: string, s: PublicSiteSettings) {
  if (s.tagline && s.tagline !== DESIGN_TAGLINE) html = swap(html, DESIGN_TAGLINE, e(s.tagline));

  // Google's business details (invisible on the page)
  if (s.email) html = html.replace(/"telephone": "/g, `"email": ${ldString(s.email)}, "telephone": "`);

  const years = s.yearsExperience;
  if (Number.isInteger(years) && years > 0 && years !== DESIGN_YEARS) {
    const word = numberWord(years);
    html = html
      .replace(/Forty years/g, `${capital(word)} years`)
      .replace(/forty years/g, `${word} years`)
      .replace(/(\s)40 years/g, `$1${years} years`)
      .replace(/(data-(?:roll|count))="40">40</g, `$1="${years}">${years}<`);
  }

  const limit = s.monthlyClientLimit;
  if (Number.isInteger(limit) && limit > 0 && limit !== DESIGN_LIMIT) {
    html = html
      .replace(/([\s>])12( customers monthly| clients a month)/g, `$1${limit}$2`)
      .replace(/(data-(?:roll|count))="12">12</g, `$1="${limit}">${limit}<`)
      .replace('id="dialPill"><strong>12</strong>', `id="dialPill"><strong>${limit}</strong>`)
      .replace("Twelve client seats", `${capital(numberWord(limit))} client seats`)
      .replace(/(<div class="seat" style="[^"]*">[\s\S]*?<\/div>\s*)+(?=<div class="dial-pill")/, seatsHtml(limit));
  }
  return html;
}

/* The seats around Don on the One on one coaching page: one per monthly place, on a ring */
function seatsHtml(count: number) {
  const n = Math.min(Math.max(count, 1), 24);
  const round = (v: number) => Math.round(v * 100) / 100;
  let out = "";
  for (let i = 0; i < n; i++) {
    const angle = (2 * Math.PI * i) / n;
    const left = round(50 + 42 * Math.sin(angle));
    const top = round(50 - 42 * Math.cos(angle));
    out += `<div class="seat" style="left:${left}%;top:${top}%"><span class="seat-off"><i data-lucide="user"></i></span><span class="seat-on"><i data-lucide="user"></i></span></div>\n      `;
  }
  return out;
}

/* ---------- Testimonials ---------- */

export interface StoryTestimonial {
  authorName: string;
  authorRole: string;
  initials: string;
  quote: string;
  metricVal: string | null;
  metricUnit: string | null;
  metricDesc: string | null;
}

export async function getPublishedTestimonials(): Promise<StoryTestimonial[]> {
  try {
    return await prisma.testimonial.findMany({
      where: { published: true },
      orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
      select: { authorName: true, authorRole: true, initials: true, quote: true, metricVal: true, metricUnit: true, metricDesc: true },
    });
  } catch {
    return [];
  }
}

/* Which story each page shows, so several testimonials spread across the site */
const STORY_SLOT: Record<string, number> = {
  "index.html": 0,
  "about.html": 1,
  "one-on-one-coaching.html": 2,
  "schedule-an-appointment.html": 3,
};

const DESIGN_STORY = {
  quote: "Don Owens was able to kickstart my weight loss of over 125 pounds. His stretches and regular workouts I found to be critical!",
  name: "Donald W",
  role: "One on one client",
  initials: "DW",
  desc: "Lost by Donald W with Don's coaching",
  homeStatDesc: "Lost by one client, kickstarted with Don's stretches and workouts",
};

export function applyTestimonial(html: string, file: string, stories: StoryTestimonial[]) {
  const slot = STORY_SLOT[file];
  if (slot === undefined || stories.length === 0 || !html.includes(DESIGN_STORY.quote)) return html;

  const t = stories[slot % stories.length];
  const name = e(t.authorName);
  html = swap(html, DESIGN_STORY.quote, e(t.quote));
  html = swap(html, `<strong>${DESIGN_STORY.name}</strong><span>${DESIGN_STORY.role}</span>`, `<strong>${name}</strong><span>${e(t.authorRole)}</span>`);
  html = swap(html, `</span>${DESIGN_STORY.name}</footer>`, `</span>${name}</footer>`);
  html = swap(html, `aria-hidden="true">${DESIGN_STORY.initials}</span>`, `aria-hidden="true">${e(t.initials || initialsOf(t.authorName))}</span>`);

  // The result figure: this story's, or else the first story that has one
  const m = t.metricVal ? t : stories.find((s) => s.metricVal);
  if (!m || !m.metricVal) return html;
  const val = m.metricVal.trim();
  const unit = e((m.metricUnit || "").trim());
  const counts = /^\d{1,6}$/.test(val);
  const shown = e(val);
  html = html
    .replace(/class="(roll|count)" data-(roll|count)="125">125<\/span><small>lbs<\/small>/g, (_all, cls: string, attr: string) =>
      counts ? `class="${cls}" data-${attr}="${val}">${val}</span><small>${unit}</small>` : `class="${cls}-static">${shown}</span><small>${unit}</small>`
    )
    .replace(/(id="results?Num">)125(<\/span><small>)lbs(<\/small>)/g, `$1${shown}$2${unit}$3`);
  const desc = m.metricDesc?.trim();
  if (desc) {
    html = swap(html, DESIGN_STORY.desc, e(desc));
    html = swap(html, DESIGN_STORY.homeStatDesc, e(desc));
  }
  return html;
}

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

/* ---------- FAQs ---------- */

interface Faq {
  question: string;
  answer: string;
}

/*
 * Fills the FAQ list between <!--FAQ_ITEMS_START/END--> and Google's FAQ data between
 * FAQ_LD_START/END. With no published questions the whole section and its FAQ data
 * (<!--FAQ_SECTION_START/END-->, <!--FAQ_LD_BLOCK_START/END-->) are left out.
 */
export function applyFaqs(html: string, faqs: Faq[], replaceBetween: (h: string, a: string, b: string, inner: string | null) => string) {
  if (faqs.length === 0) {
    html = cutBetween(html, "<!--FAQ_SECTION_START-->", "<!--FAQ_SECTION_END-->");
    html = cutBetween(html, "<!--FAQ_LD_BLOCK_START-->", "<!--FAQ_LD_BLOCK_END-->");
    return dropMarkers(html);
  }
  const items = faqs
    .map((faq, i) => {
      const n = i + 1;
      const open = i === 0;
      return `      <div class="faq-item${open ? " open" : ""}" data-reveal>
        <button class="faq-q" type="button" aria-expanded="${open}" aria-controls="fa${n}" id="fq${n}">${e(faq.question)}<span class="faq-ico"><i data-lucide="plus"></i></span></button>
        <div class="faq-a" id="fa${n}" role="region" aria-labelledby="fq${n}"><div><p>${e(faq.answer)}</p></div></div>
      </div>`;
    })
    .join("\n");
  const ld = faqs
    .map(
      (faq) =>
        "    " +
        JSON.stringify({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } }).replace(/</g, "\\u003c")
    )
    .join(",\n");
  html = replaceBetween(html, "<!--FAQ_ITEMS_START-->", "<!--FAQ_ITEMS_END-->", items);
  html = replaceBetween(html, "/*FAQ_LD_START*/", "/*FAQ_LD_END*/", ld);
  return dropMarkers(html);
}

function dropMarkers(html: string) {
  return html.replace(/<!--FAQ_(?:SECTION|LD_BLOCK)_(?:START|END)-->\r?\n?/g, "");
}

function cutBetween(html: string, start: string, end: string) {
  const a = html.indexOf(start);
  const b = html.indexOf(end, a);
  if (a === -1 || b === -1) return html;
  return html.slice(0, a) + html.slice(b + end.length);
}
