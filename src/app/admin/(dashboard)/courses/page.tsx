"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { GraduationCap, Pencil, Plus, Trash2 } from "lucide-react";
import { api, centsToInput, dateInput, label, money } from "@/components/admin/admin-ui";
import { formatShortDate } from "@/lib/slug";

interface CourseRow {
  id: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  category: string;
  format: string;
  level: string;
  priceCents: number | null;
  durationWeeks: number | null;
  sessions: number | null;
  capacity: number | null;
  imageUrl: string | null;
  startDate: string | null;
  published: boolean;
  featured: boolean;
  sortOrder: number;
  enrolled: number;
}

const EMPTY = {
  title: "",
  summary: "",
  description: "",
  category: "Coaching",
  format: "IN_PERSON",
  level: "ALL",
  priceDollars: "",
  durationWeeks: "",
  sessions: "",
  capacity: "",
  imageUrl: "",
  startDate: "",
  published: true,
  featured: false,
  sortOrder: "0",
};

export default function AdminCoursesPage() {
  const [rows, setRows] = useState<CourseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await api<CourseRow[]>("/api/admin/courses");
    if (res.ok) setRows(res.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function set<K extends keyof typeof EMPTY>(key: K, value: (typeof EMPTY)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function startEdit(c: CourseRow) {
    setForm({
      title: c.title,
      summary: c.summary,
      description: c.description,
      category: c.category,
      format: c.format,
      level: c.level,
      priceDollars: centsToInput(c.priceCents),
      durationWeeks: c.durationWeeks?.toString() ?? "",
      sessions: c.sessions?.toString() ?? "",
      capacity: c.capacity?.toString() ?? "",
      imageUrl: c.imageUrl ?? "",
      startDate: dateInput(c.startDate),
      published: c.published,
      featured: c.featured,
      sortOrder: String(c.sortOrder),
    });
    setError(null);
    setEditing(c.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res =
      editing === "new"
        ? await api("/api/admin/courses", "POST", form)
        : await api(`/api/admin/courses/${editing}`, "PATCH", form);
    setSaving(false);
    if (!res.ok) return setError(res.error);
    setEditing(null);
    load();
  }

  async function remove(c: CourseRow) {
    if (!confirm(`Delete "${c.title}"? Past orders keep the course's name.`)) return;
    const res = await api(`/api/admin/courses/${c.id}`, "DELETE");
    if (!res.ok) alert(res.error);
    load();
  }

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Courses</h1>
          <p>Coaching programmes and courses you offer. Sell places on the Orders page.</p>
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            if (editing) return setEditing(null);
            setForm(EMPTY);
            setError(null);
            setEditing("new");
          }}
        >
          <Plus size={15} /> {editing ? "Cancel" : "Add course"}
        </button>
      </div>

      {editing && (
        <form className="admin-card" onSubmit={save} style={{ marginBottom: 20 }}>
          <h2 className="admin-form-title">{editing === "new" ? "New course" : "Edit course"}</h2>
          <div className="form-row">
            <div className="field">
              <label>Course title *</label>
              <input required value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="12-Week Strength Foundations" />
            </div>
            <div className="field">
              <label>Category</label>
              <input value={form.category} onChange={(e) => set("category", e.target.value)} />
            </div>
          </div>
          <div className="field">
            <label>Summary * (one or two lines)</label>
            <input required value={form.summary} onChange={(e) => set("summary", e.target.value)} />
          </div>
          <div className="field">
            <label>Description *</label>
            <textarea required style={{ height: 110 }} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="What clients do and get, week by week" />
          </div>
          <div className="form-row-4">
            <div className="field">
              <label>Format</label>
              <select value={form.format} onChange={(e) => set("format", e.target.value)}>
                <option value="IN_PERSON">In person</option>
                <option value="ONLINE">Online</option>
                <option value="HYBRID">Hybrid</option>
              </select>
            </div>
            <div className="field">
              <label>Level</label>
              <select value={form.level} onChange={(e) => set("level", e.target.value)}>
                <option value="ALL">All levels</option>
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </select>
            </div>
            <div className="field">
              <label>Price (USD)</label>
              <input type="number" min="0" step="0.01" value={form.priceDollars} onChange={(e) => set("priceDollars", e.target.value)} placeholder="Blank = call for price" />
            </div>
            <div className="field">
              <label>Start date</label>
              <input type="date" value={form.startDate} onChange={(e) => set("startDate", e.target.value)} />
            </div>
          </div>
          <div className="form-row-4">
            <div className="field">
              <label>Length (weeks)</label>
              <input type="number" min="1" value={form.durationWeeks} onChange={(e) => set("durationWeeks", e.target.value)} />
            </div>
            <div className="field">
              <label>Sessions</label>
              <input type="number" min="1" value={form.sessions} onChange={(e) => set("sessions", e.target.value)} />
            </div>
            <div className="field">
              <label>Places (blank = no limit)</label>
              <input type="number" min="1" value={form.capacity} onChange={(e) => set("capacity", e.target.value)} />
            </div>
            <div className="field">
              <label>Sort order</label>
              <input type="number" min="0" value={form.sortOrder} onChange={(e) => set("sortOrder", e.target.value)} />
            </div>
          </div>
          <div className="field">
            <label>Image URL</label>
            <input value={form.imageUrl} onChange={(e) => set("imageUrl", e.target.value)} placeholder="https://... or /images/..." />
          </div>
          <div className="check-row">
            <label><input type="checkbox" checked={form.published} onChange={(e) => set("published", e.target.checked)} /> Open for sign-ups</label>
            <label><input type="checkbox" checked={form.featured} onChange={(e) => set("featured", e.target.checked)} /> Featured</label>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-sm" disabled={saving}>{saving ? "Saving..." : "Save course"}</button>
            {error && <span className="form-error">{error}</span>}
          </div>
        </form>
      )}

      <div className="admin-card">
        {loading ? (
          <p className="empty-note">Loading courses...</p>
        ) : rows.length === 0 ? (
          <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "8px 0" }}>
            <span className="ico-soft"><GraduationCap size={20} /></span>
            <p className="empty-note">No courses yet. Add your first coaching programme.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Format</th>
                  <th>Length</th>
                  <th>Price</th>
                  <th>Enrolled</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td style={{ maxWidth: 360 }}>
                      <strong>{c.title}</strong>
                      <div className="muted">{c.summary}</div>
                      {c.startDate && <div className="muted">Starts {formatShortDate(c.startDate)}</div>}
                    </td>
                    <td>{label(c.format)}<div className="muted">{label(c.level)}</div></td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      {c.durationWeeks ? `${c.durationWeeks} weeks` : "—"}
                      {c.sessions ? <div className="muted">{c.sessions} sessions</div> : null}
                    </td>
                    <td><strong>{money(c.priceCents, "Call for price")}</strong></td>
                    <td>
                      {c.enrolled}
                      {c.capacity ? ` / ${c.capacity}` : ""}
                      {c.capacity && c.enrolled >= c.capacity ? <div><span className="status-badge status-OUT">FULL</span></div> : null}
                    </td>
                    <td><span className={`status-badge status-${c.published ? "LIVE" : "HIDDEN"}`}>{c.published ? "OPEN" : "HIDDEN"}</span></td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <button type="button" className="icon-btn" title="Edit" onClick={() => startEdit(c)}><Pencil size={16} /></button>
                      <button type="button" className="icon-btn danger" title="Delete" onClick={() => remove(c)}><Trash2 size={16} /></button>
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
