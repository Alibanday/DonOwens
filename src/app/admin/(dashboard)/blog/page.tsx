"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Edit3, ExternalLink, Plus, Trash2 } from "lucide-react";
import { formatShortDate } from "@/lib/slug";

interface PostRow {
  id: string;
  slug: string;
  title: string;
  category: string;
  coverImage: string;
  readTimeMinutes: number;
  published: boolean;
  publishedAt: string | null;
  updatedAt: string;
  _count: { comments: number };
}

export default function AdminBlogPage() {
  const [rows, setRows] = useState<PostRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/blog");
    const json = await res.json();
    if (json.ok) setRows(json.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function remove(id: string) {
    if (!confirm("Delete this blog post and all its comments?")) return;
    await fetch(`/api/admin/blog/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Blog Posts</h1>
          <p>Create, edit, publish and manage articles on the website.</p>
        </div>
        <Link href="/admin/blog/new" className="btn btn-sm">
          <Plus size={15} /> New post
        </Link>
      </div>

      <div className="admin-card">
        {loading ? (
          <p style={{ color: "var(--steel)" }}>Loading blog posts...</p>
        ) : rows.length === 0 ? (
          <div style={{ textAlign: "center", padding: "36px 12px" }}>
            <p style={{ fontWeight: 700, fontSize: 16, color: "var(--ink)" }}>No blog posts yet</p>
            <p style={{ color: "var(--steel)", margin: "6px 0 16px" }}>Write your first post. It shows on the website as soon as you publish it.</p>
            <Link href="/admin/blog/new" className="btn btn-sm"><Plus size={15} /> Write a post</Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Comments</th>
                  <th>Updated</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((post) => (
                  <tr key={post.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={post.coverImage} alt="" className="blog-row-img" />
                        <div>
                          <Link href={`/admin/blog/${post.id}`} style={{ color: "var(--ink)" }}><strong>{post.title}</strong></Link>
                          <div style={{ fontSize: 12.5, color: "var(--steel)" }}>/blog/{post.slug} · {post.readTimeMinutes} min read</div>
                        </div>
                      </div>
                    </td>
                    <td>{post.category}</td>
                    <td>
                      <span className={`status-badge ${post.published ? "status-PUBLISHED" : "status-DRAFT"}`}>
                        {post.published ? "PUBLISHED" : "DRAFT"}
                      </span>
                    </td>
                    <td>{post._count.comments}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{formatShortDate(post.updatedAt)}</td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <Link href={`/admin/blog/${post.id}`} title="Edit" style={{ color: "var(--ink)" }}>
                          <Edit3 size={16} />
                        </Link>
                        {post.published && (
                          <Link href={`/blog/${post.slug}`} target="_blank" title="View live" style={{ color: "var(--steel)" }}>
                            <ExternalLink size={16} />
                          </Link>
                        )}
                        <button type="button" onClick={() => remove(post.id)} title="Delete" style={{ color: "var(--red)" }}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
