"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, ShieldAlert, Trash2 } from "lucide-react";
import { formatShortDate } from "@/lib/slug";

interface CommentRow {
  id: string;
  authorName: string;
  authorEmail: string;
  content: string;
  status: string;
  createdAt: string;
  post: { id: string; title: string; slug: string };
}

const TABS = ["ALL", "PENDING", "APPROVED", "SPAM"];

export default function AdminCommentsPage() {
  const [rows, setRows] = useState<CommentRow[]>([]);
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/admin/comments?status=${filter}`);
    const json = await res.json();
    if (json.ok) setRows(json.data);
    setLoading(false);
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(id: string, status: string) {
    await fetch(`/api/admin/comments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  }

  async function remove(id: string) {
    if (!confirm("Delete this comment?")) return;
    await fetch(`/api/admin/comments/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Comment Moderation</h1>
          <p>Approve legitimate blog comments or mark spam before they appear publicly.</p>
        </div>
      </div>

      <div className="filter-tabs">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            className={`filter-tab${filter === tab ? " active" : ""}`}
            onClick={() => setFilter(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="admin-card">
        {loading ? (
          <p style={{ color: "var(--steel)" }}>Loading comments...</p>
        ) : rows.length === 0 ? (
          <p style={{ color: "var(--steel)" }}>No comments found.</p>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Author</th>
                  <th>Post</th>
                  <th>Comment</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.authorName}</strong>
                      <div style={{ fontSize: 12.5, color: "var(--steel)" }}>{row.authorEmail}</div>
                    </td>
                    <td>{row.post.title}</td>
                    <td style={{ maxWidth: 320, fontSize: 13.5 }}>{row.content}</td>
                    <td><span className={`status-badge status-${row.status}`}>{row.status}</span></td>
                    <td style={{ whiteSpace: "nowrap" }}>{formatShortDate(row.createdAt)}</td>
                    <td>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button type="button" onClick={() => setStatus(row.id, "APPROVED")} title="Approve" style={{ color: "var(--success)" }}>
                          <Check size={16} />
                        </button>
                        <button type="button" onClick={() => setStatus(row.id, "SPAM")} title="Mark spam" style={{ color: "var(--warn)" }}>
                          <ShieldAlert size={16} />
                        </button>
                        <button type="button" onClick={() => remove(row.id)} title="Delete" style={{ color: "var(--red)" }}>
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
