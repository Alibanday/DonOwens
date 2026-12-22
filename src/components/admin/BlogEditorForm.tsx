"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Bold,
  CheckCircle2,
  ExternalLink,
  Eye,
  Heading2,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  PenLine,
  Quote,
  Trash2,
  Upload,
} from "lucide-react";
import { readMinutes, renderContent, wordCount } from "@/lib/blog-format";

interface BlogPostData {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  pullQuote: string | null;
  coverImage: string;
  coverAlt: string | null;
  category: string;
  published: boolean;
}

const SUGGESTED_CATEGORIES = ["Fitness", "Nutrition", "Mental discipline", "One on one coaching", "Coaching for your gym", "Equipment"];

async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.append("files", file);
  body.append("folder", "blog");
  const res = await fetch("/api/admin/uploads", { method: "POST", body });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.ok) throw new Error(json.error || "Upload failed. Please try again.");
  return json.data.urls[0] as string;
}

export function BlogEditorForm({ initial }: { initial?: BlogPostData }) {
  const router = useRouter();
  const isEditing = Boolean(initial?.id);

  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [category, setCategory] = useState(initial?.category ?? "Fitness");
  const [coverImage, setCoverImage] = useState(initial?.coverImage ?? "");
  const [coverAlt, setCoverAlt] = useState(initial?.coverAlt ?? "");
  const [excerpt, setExcerpt] = useState(initial?.excerpt ?? "");
  const [pullQuote, setPullQuote] = useState(initial?.pullQuote ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [published, setPublished] = useState(initial?.published ?? false);
  const [savedSlug, setSavedSlug] = useState(initial?.published ? initial.slug : "");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<"cover" | "inline" | null>(null);
  const [message, setMessage] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [categories, setCategories] = useState<string[]>(SUGGESTED_CATEGORIES);

  const editor = useRef<HTMLTextAreaElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const inlineInput = useRef<HTMLInputElement>(null);

  /* Topics already used on the blog, for the category list */
  useEffect(() => {
    fetch("/api/admin/blog")
      .then((r) => r.json())
      .then((j) => {
        if (!j.ok) return;
        const used = (j.data as { category: string }[]).map((p) => p.category);
        setCategories(Array.from(new Set([...used, ...SUGGESTED_CATEGORIES])));
      })
      .catch(() => {});
  }, []);

  const words = useMemo(() => wordCount(content), [content]);
  const minutes = useMemo(() => readMinutes(content), [content]);
  const preview = useMemo(() => (tab === "preview" ? renderContent(content).html : ""), [tab, content]);

  /* ---------- Formatting buttons: wrap the selection, or start the line ---------- */
  function wrap(before: string, after = before, placeholder = "text") {
    const el = editor.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: t } = el;
    const picked = content.slice(s, t) || placeholder;
    const next = content.slice(0, s) + before + picked + after + content.slice(t);
    setContent(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + before.length, s + before.length + picked.length);
    });
  }
  function block(prefix: string, placeholder: string) {
    const el = editor.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: t } = el;
    const picked = content.slice(s, t);
    const lines = (picked || placeholder).split("\n").map((l, i) => (prefix === "1. " ? `${i + 1}. ` : prefix) + l.replace(/^(#{2,3}|>|-|\d+\.)\s+/, ""));
    const lead = s === 0 || content.slice(0, s).endsWith("\n\n") ? "" : content.slice(0, s).endsWith("\n") ? "\n" : "\n\n";
    const tail = content.slice(t).startsWith("\n\n") || t === content.length ? "" : "\n\n";
    const insert = lead + lines.join("\n") + tail;
    setContent(content.slice(0, s) + insert + content.slice(t));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + lead.length, s + lead.length + lines.join("\n").length);
    });
  }
  function addLink() {
    const url = window.prompt("Link address (https://...)");
    if (!url) return;
    wrap("[", `](${url.trim()})`, "link text");
  }
  async function addInlineImage(file: File) {
    setUploading("inline");
    try {
      const url = await uploadImage(file);
      const alt = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
      block("", `![${alt}](${url})`);
    } catch (err) {
      setMessage({ kind: "error", text: (err as Error).message });
    } finally {
      setUploading(null);
    }
  }
  async function setCover(file: File) {
    setUploading("cover");
    try {
      setCoverImage(await uploadImage(file));
    } catch (err) {
      setMessage({ kind: "error", text: (err as Error).message });
    } finally {
      setUploading(null);
    }
  }

  async function handleSubmit(e: FormEvent, publish?: boolean) {
    e.preventDefault();
    const willPublish = publish ?? published;
    const form = (e.currentTarget as HTMLElement).closest("form");
    if (form && !form.reportValidity()) return;
    if (!coverImage) {
      setMessage({ kind: "error", text: "Add a cover photo. It shows on the blog and at the top of the post." });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const url = isEditing ? `/api/admin/blog/${initial!.id}` : "/api/admin/blog";
      const res = await fetch(url, {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, slug: slug || undefined, category, coverImage, coverAlt, excerpt, pullQuote, content, published: willPublish }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setMessage({ kind: "error", text: json.error || "Could not save the post." });
        return;
      }
      setPublished(willPublish);
      setSlug(json.data.slug);
      setSavedSlug(willPublish ? json.data.slug : "");
      if (!isEditing) {
        router.push(`/admin/blog/${json.data.id}?saved=1`);
        return;
      }
      setMessage({ kind: "success", text: willPublish ? "Saved. The post is live on the blog." : "Saved as a draft. Only you can see it." });
      router.refresh();
    } catch {
      setMessage({ kind: "error", text: "Network error while saving." });
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("saved")) {
      setMessage({ kind: "success", text: initial?.published ? "Post created and published." : "Draft created. Publish it when it's ready." });
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [initial?.published]);

  const tools: { icon: ReactNode; label: string; run: () => void }[] = [
    { icon: <Heading2 size={16} />, label: "Heading", run: () => block("## ", "Heading") },
    { icon: <Bold size={16} />, label: "Bold", run: () => wrap("**", "**", "bold text") },
    { icon: <Italic size={16} />, label: "Italic", run: () => wrap("*", "*", "italic text") },
    { icon: <Link2 size={16} />, label: "Link", run: addLink },
    { icon: <List size={16} />, label: "Bullet list", run: () => block("- ", "First point\nSecond point") },
    { icon: <ListOrdered size={16} />, label: "Numbered list", run: () => block("1. ", "First step\nSecond step") },
    { icon: <Quote size={16} />, label: "Quote", run: () => block("> ", "A line worth remembering") },
  ];

  return (
    <div className="be">
      <div className="admin-header">
        <div>
          <Link href="/admin/blog" className="be-back">
            <ArrowLeft size={14} /> All blog posts
          </Link>
          <h1>{isEditing ? "Edit post" : "New post"}</h1>
        </div>
        {savedSlug && (
          <a className="btn btn-sm btn-outline be-view" href={`/blog/${savedSlug}`} target="_blank" rel="noreferrer">
            <ExternalLink size={14} /> View on website
          </a>
        )}
      </div>

      <form className="be-grid" onSubmit={(e) => handleSubmit(e)}>
        {/* ---------- Writing ---------- */}
        <div className="be-main">
          <div className="admin-card be-card">
            <input
              className="be-title"
              required
              minLength={2}
              maxLength={180}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Post title"
              aria-label="Title"
            />
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="post-excerpt">
                Summary * <span className="muted">shown on the blog cards and in Google ({excerpt.length}/600)</span>
              </label>
              <textarea
                id="post-excerpt"
                required
                minLength={10}
                maxLength={600}
                style={{ height: 76 }}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="One or two sentences on what the reader will get from this post."
              />
            </div>
          </div>

          <div className="admin-card be-card be-write">
            <div className="be-bar">
              <div className="be-tabs" role="tablist">
                <button type="button" role="tab" aria-selected={tab === "write"} onClick={() => setTab("write")}>
                  <PenLine size={15} /> Write
                </button>
                <button type="button" role="tab" aria-selected={tab === "preview"} onClick={() => setTab("preview")}>
                  <Eye size={15} /> Preview
                </button>
              </div>
              {tab === "write" && (
                <div className="be-tools">
                  {tools.map((t) => (
                    <button key={t.label} type="button" title={t.label} aria-label={t.label} onClick={t.run}>
                      {t.icon}
                    </button>
                  ))}
                  <button type="button" title="Add a picture" aria-label="Add a picture" onClick={() => inlineInput.current?.click()} disabled={uploading === "inline"}>
                    {uploading === "inline" ? <Loader2 size={16} className="spin" /> : <ImagePlus size={16} />}
                  </button>
                  <input
                    ref={inlineInput}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) addInlineImage(f);
                    }}
                  />
                </div>
              )}
            </div>

            {tab === "write" ? (
              <textarea
                ref={editor}
                className="be-editor"
                required
                minLength={10}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={"Start writing...\n\nLeave a blank line between paragraphs. Use the buttons above for headings, bold text, lists, links and pictures."}
                aria-label="Post text"
              />
            ) : (
              <div className="be-preview">
                {content.trim() ? (
                  <article className="be-prose" dangerouslySetInnerHTML={{ __html: preview }} />
                ) : (
                  <p className="muted">Nothing to preview yet.</p>
                )}
              </div>
            )}
            <div className="be-foot">
              <span>
                {words} {words === 1 ? "word" : "words"} · about {minutes} min read
              </span>
              <span className="muted">## heading · **bold** · *italic* · - list · &gt; quote · [text](link)</span>
            </div>
          </div>
        </div>

        {/* ---------- Settings ---------- */}
        <aside className="be-side">
          <div className="admin-card be-card">
            <div className="be-status">
              <span className={`be-dot${published ? " on" : ""}`} />
              <div>
                <strong>{published ? "Published" : "Draft"}</strong>
                <span>{published ? "Visible on the blog" : "Only you can see it"}</span>
              </div>
            </div>
            <div className="be-actions">
              {published ? (
                <>
                  <button type="submit" className="btn btn-sm" disabled={saving}>
                    {saving ? <Loader2 size={15} className="spin" /> : null} Update post
                  </button>
                  <button type="button" className="btn btn-sm btn-outline" disabled={saving} onClick={(e) => handleSubmit(e, false)}>
                    Unpublish
                  </button>
                </>
              ) : (
                <>
                  <button type="button" className="btn btn-sm" disabled={saving} onClick={(e) => handleSubmit(e, true)}>
                    {saving ? <Loader2 size={15} className="spin" /> : null} Publish
                  </button>
                  <button type="submit" className="btn btn-sm btn-outline" disabled={saving}>
                    Save draft
                  </button>
                </>
              )}
            </div>
            {message && (
              <div className={`form-alert ${message.kind}`} style={{ marginTop: 14 }}>
                {message.kind === "success" ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
                <span>{message.text}</span>
              </div>
            )}
          </div>

          <div className="admin-card be-card">
            <h3 className="be-h">Cover photo *</h3>
            {coverImage ? (
              <figure className="be-cover">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={coverImage} alt="" />
                <div className="be-cover-actions">
                  <button type="button" onClick={() => coverInput.current?.click()} disabled={uploading === "cover"}>
                    {uploading === "cover" ? <Loader2 size={14} className="spin" /> : <Upload size={14} />} Replace
                  </button>
                  <button type="button" className="danger" onClick={() => setCoverImage("")} aria-label="Remove cover photo">
                    <Trash2 size={14} />
                  </button>
                </div>
              </figure>
            ) : (
              <button type="button" className="img-drop wide" onClick={() => coverInput.current?.click()} disabled={uploading === "cover"}>
                {uploading === "cover" ? <Loader2 size={22} className="spin" /> : <Upload size={22} />}
                <strong>{uploading === "cover" ? "Uploading..." : "Upload a cover photo"}</strong>
                <span>Landscape works best, at least 1600 px wide</span>
              </button>
            )}
            <input
              ref={coverInput}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) setCover(f);
              }}
            />
            <div className="field" style={{ marginTop: 12 }}>
              <label htmlFor="post-cover">Or paste an image link</label>
              <input id="post-cover" value={coverImage} onChange={(e) => setCoverImage(e.target.value)} placeholder="https://..." />
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="post-alt">Describe the photo</label>
              <input id="post-alt" value={coverAlt} onChange={(e) => setCoverAlt(e.target.value)} placeholder="For screen readers and Google" maxLength={240} />
            </div>
          </div>

          <div className="admin-card be-card">
            <div className="field">
              <label htmlFor="post-cat">Category</label>
              <input id="post-cat" list="post-cats" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Fitness" required minLength={2} maxLength={60} />
              <datalist id="post-cats">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div className="field">
              <label htmlFor="post-quote">Highlighted quote <span className="muted">(optional)</span></label>
              <textarea id="post-quote" style={{ height: 70 }} value={pullQuote} onChange={(e) => setPullQuote(e.target.value)} maxLength={400} placeholder="A line from the post, shown large on the blog and in the post" />
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="post-slug">Web address</label>
              <div className="be-slug">
                <span>/blog/</span>
                <input id="post-slug" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="made-from-the-title" />
              </div>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
