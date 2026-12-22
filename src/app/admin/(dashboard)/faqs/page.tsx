"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Edit3, ExternalLink, Plus, Trash2 } from "lucide-react";

interface FaqRow {
  id: string;
  question: string;
  answer: string;
  category: string;
  sortOrder: number;
  published: boolean;
}

/* Each group is the FAQ list of one website page */
const GROUPS = [
  { value: "GENERAL", label: "Home page", href: "/#faq" },
  { value: "ONE_ON_ONE", label: "One on one coaching", href: "/one-on-one-coaching#faq" },
  { value: "GYM_COACHING", label: "Coaching for your gym", href: "/coaching-for-your-gym#faq" },
  { value: "BOOKING", label: "Schedule an appointment", href: "/schedule-an-appointment#faq" },
];
const groupOf = (value: string) => GROUPS.find((g) => g.value === value) ?? GROUPS[0];

const EMPTY = { question: "", answer: "", category: "GENERAL", sortOrder: "0", published: true };

export default function AdminFaqsPage() {
  const [rows, setRows] = useState<FaqRow[]>([]);
  const [filter, setFilter] = useState("ALL");
  const [editing, setEditing] = useState<string | null>(null); // "new", an id, or closed
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/faqs");
    const json = await res.json();
    if (json.ok) setRows(json.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function openNew() {
    setForm({ ...EMPTY, category: filter === "ALL" ? "GENERAL" : filter });
    setEditing("new");
    setError("");
  }
  function openEdit(r: FaqRow) {
    setForm({ question: r.question, answer: r.answer, category: r.category, sortOrder: String(r.sortOrder), published: r.published });
    setEditing(r.id);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await fetch(editing === "new" ? "/api/admin/faqs" : `/api/admin/faqs/${editing}`, {
      method: editing === "new" ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, sortOrder: Number(form.sortOrder) || 0 }),
    });
    const json = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok || !json.ok) {
      setError(json.error || "Could not save. Questions and answers need at least 5 characters.");
      return;
    }
    setEditing(null);
    load();
  }

  async function togglePublished(r: FaqRow) {
    await fetch(`/api/admin/faqs/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: r.question, answer: r.answer, category: r.category, sortOrder: r.sortOrder, published: !r.published }),
    });
    load();
  }

  async function remove(id: string) {
    if (!confirm("Delete this FAQ item?")) return;
    await fetch(`/api/admin/faqs/${id}`, { method: "DELETE" });
    if (editing === id) setEditing(null);
    load();
  }

  const shown = filter === "ALL" ? rows : rows.filter((r) => r.category === filter);

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>FAQs</h1>
          <p>The questions on the website. Each group is the FAQ list of one page.</p>
        </div>
        <button type="button" className="btn btn-sm" onClick={() => (editing ? setEditing(null) : openNew())}>
          <Plus size={15} /> {editing ? "Cancel" : "Add FAQ"}
        </button>
      </div>

      {editing && (
        <form className="admin-card" onSubmit={save} style={{ marginBottom: 20 }}>
          <h2 className="admin-form-title">{editing === "new" ? "New question" : "Edit question"}</h2>
          <div className="field">
            <label htmlFor="faq-q">Question *</label>
            <input id="faq-q" required minLength={5} maxLength={300} value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="faq-a">Answer *</label>
            <textarea id="faq-a" required minLength={5} maxLength={2000} style={{ height: 96 }} value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} />
          </div>
          <div className="form-row">
            <div className="field">
              <label htmlFor="faq-group">Shows on</label>
              <select id="faq-group" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {GROUPS.map((g) => (
                  <option key={g.value} value={g.value}>{g.label}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="faq-order">Order <span className="muted">(lowest first)</span></label>
              <input id="faq-order" type="number" min={0} max={999} value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
            </div>
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, fontSize: 14 }}>
            <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
            Show on the website
          </label>
          {error && <div className="form-alert error" style={{ marginBottom: 14 }}>{error}</div>}
          <button type="submit" className="btn btn-sm" disabled={saving}>{saving ? "Saving..." : "Save FAQ"}</button>
        </form>
      )}

      <div className="admin-card">
        <div className="filter-tabs" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
          {[{ value: "ALL", label: "All pages" }, ...GROUPS].map((g) => {
            const count = g.value === "ALL" ? rows.length : rows.filter((r) => r.category === g.value).length;
            return (
              <button
                key={g.value}
                type="button"
                className={`btn btn-sm ${filter === g.value ? "" : "btn-outline"}`}
                onClick={() => setFilter(g.value)}
              >
                {g.label} ({count})
              </button>
            );
          })}
        </div>
        {shown.length === 0 ? (
          <p className="muted">No questions here yet. A page with no published questions hides its FAQ list.</p>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Question</th>
                  <th>Shows on</th>
                  <th>Order</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => {
                  const g = groupOf(r.category);
                  return (
                    <tr key={r.id}>
                      <td style={{ maxWidth: 520 }}>
                        <strong>{r.question}</strong>
                        <div style={{ fontSize: 13, color: "var(--steel)", marginTop: 4 }}>{r.answer}</div>
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <a href={g.href} target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 5, color: "var(--ink)" }}>
                          {g.label} <ExternalLink size={13} />
                        </a>
                      </td>
                      <td>{r.sortOrder}</td>
                      <td>
                        <button type="button" onClick={() => togglePublished(r)} title="Click to switch">
                          <span className={`status-badge ${r.published ? "status-PUBLISHED" : "status-DRAFT"}`}>{r.published ? "SHOWN" : "HIDDEN"}</span>
                        </button>
                      </td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <button type="button" onClick={() => openEdit(r)} title="Edit" style={{ color: "var(--ink)" }}>
                            <Edit3 size={16} />
                          </button>
                          <button type="button" onClick={() => remove(r.id)} title="Delete" style={{ color: "var(--red)" }}>
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
