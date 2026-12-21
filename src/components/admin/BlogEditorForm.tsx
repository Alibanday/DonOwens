"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2, Save } from "lucide-react";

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
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const url = isEditing ? `/api/admin/blog/${initial!.id}` : "/api/admin/blog";
      const method = isEditing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug: slug || undefined,
          category,
          coverImage,
          coverAlt,
          excerpt,
          pullQuote,
          content,
          published,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setMessage({ kind: "error", text: json.error || "Could not save blog post." });
        return;
      }
      setMessage({ kind: "success", text: isEditing ? "Post updated!" : "Post created!" });
      if (!isEditing) {
        router.push("/admin/blog");
        router.refresh();
      } else {
        router.refresh();
      }
    } catch {
      setMessage({ kind: "error", text: "Network error while saving." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="admin-header">
        <div>
          <Link
            href="/admin/blog"
            style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13.5, color: "var(--steel)", marginBottom: 8 }}
          >
            <ArrowLeft size={14} /> Back to blog posts
          </Link>
          <h1>{isEditing ? "Edit Blog Post" : "New Blog Post"}</h1>
        </div>
      </div>

      <form className="admin-card" onSubmit={handleSubmit} style={{ maxWidth: 880 }}>
        <div className="form-row">
          <div className="field">
            <label htmlFor="post-title">Title *</label>
            <input id="post-title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Seize the Day" />
          </div>
          <div className="field">
            <label htmlFor="post-slug">URL slug (optional)</label>
            <input id="post-slug" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="auto-generated-from-title" />
          </div>
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="post-cat">Category</label>
            <input id="post-cat" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Fitness" />
          </div>
          <div className="field">
            <label htmlFor="post-cover">Cover image URL *</label>
            <input id="post-cover" required value={coverImage} onChange={(e) => setCoverImage(e.target.value)} placeholder="https://..." />
          </div>
        </div>

        <div className="field">
          <label htmlFor="post-alt">Cover image alt text</label>
          <input id="post-alt" value={coverAlt} onChange={(e) => setCoverAlt(e.target.value)} placeholder="Describe the photo" />
        </div>

        <div className="field">
          <label htmlFor="post-excerpt">Excerpt *</label>
          <textarea
            id="post-excerpt"
            required
            style={{ height: 84 }}
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="Short summary shown on the blog index page..."
          />
        </div>

        <div className="field">
          <label htmlFor="post-quote">Pull quote (optional)</label>
          <input
            id="post-quote"
            value={pullQuote}
            onChange={(e) => setPullQuote(e.target.value)}
            placeholder="Featured quote highlighted inside the article"
          />
        </div>

        <div className="field">
          <label htmlFor="post-content">Content * (blank line = new paragraph, start line with ## for a heading)</label>
          <textarea
            id="post-content"
            required
            style={{ height: 260 }}
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </div>

        <label style={{ display: "inline-flex", alignItems: "center", gap: 10, fontWeight: 600, fontSize: 14.5, marginBottom: 22, cursor: "pointer" }}>
          <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
          Published (visible on the public blog)
        </label>

        <div style={{ display: "flex", gap: 12 }}>
          <button className="btn btn-sm" type="submit" disabled={saving}>
            <Save size={15} /> {saving ? "Saving..." : isEditing ? "Save changes" : "Create post"}
          </button>
          <Link href="/admin/blog" className="btn btn-outline btn-sm">
            Cancel
          </Link>
        </div>

        {message && (
          <div className={`form-alert ${message.kind}`}>
            {message.kind === "success" ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
            <span>{message.text}</span>
          </div>
        )}
      </form>
    </div>
  );
}
