"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Edit3, Plus, Trash2 } from "lucide-react";

interface TestimonialRow {
  id: string;
  authorName: string;
  authorRole: string;
  initials: string;
  quote: string;
  metricVal: string | null;
  metricUnit: string | null;
  metricDesc: string | null;
  featured: boolean;
  sortOrder: number;
  published: boolean;
  createdAt: string;
}

/*
 * The website has one client story on each of these pages. Shown stories are dealt
 * out in this order (featured first, then by order number), repeating if there are
 * fewer stories than pages. Same order as src/lib/site-content.ts.
 */
const STORY_PAGES = ["Home", "About", "One on one coaching", "Schedule an appointment"];

const EMPTY = {
  authorName: "",
  authorRole: "One on one client",
  initials: "",
  quote: "",
  metricVal: "",
  metricUnit: "lbs",
  metricDesc: "",
  featured: false,
  sortOrder: "0",
  published: true,
};

function websiteOrder(a: TestimonialRow, b: TestimonialRow) {
  return Number(b.featured) - Number(a.featured) || a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt);
}

export default function AdminTestimonialsPage() {
  const [rows, setRows] = useState<TestimonialRow[]>([]);
  const [editing, setEditing] = useState<string | null>(null); // "new", an id, or closed
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/testimonials");
    const json = await res.json();
    if (json.ok) setRows([...json.data].sort(websiteOrder));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const set = (patch: Partial<typeof EMPTY>) => setForm((f) => ({ ...f, ...patch }));

  function openNew() {
    setForm(EMPTY);
    setEditing("new");
    setError("");
  }
  function openEdit(r: TestimonialRow) {
    setForm({
      authorName: r.authorName,
      authorRole: r.authorRole,
      initials: r.initials,
      quote: r.quote,
      metricVal: r.metricVal ?? "",
      metricUnit: r.metricUnit ?? "",
      metricDesc: r.metricDesc ?? "",
      featured: r.featured,
      sortOrder: String(r.sortOrder),
      published: r.published,
    });
    setEditing(r.id);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function payload(f: typeof EMPTY) {
    const initials =
      f.initials.trim() ||
      f.authorName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0]!.toUpperCase())
        .join("");
    return { ...f, initials: initials || "CO", sortOrder: Number(f.sortOrder) || 0 };
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await fetch(editing === "new" ? "/api/admin/testimonials" : `/api/admin/testimonials/${editing}`, {
      method: editing === "new" ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload(form)),
    });
    const json = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok || !json.ok) {
      setError(json.error || "Could not save. The quote needs at least 10 characters.");
      return;
    }
    setEditing(null);
    load();
  }

  async function togglePublished(r: TestimonialRow) {
    await fetch(`/api/admin/testimonials/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        payload({
          authorName: r.authorName,
          authorRole: r.authorRole,
          initials: r.initials,
          quote: r.quote,
          metricVal: r.metricVal ?? "",
          metricUnit: r.metricUnit ?? "",
          metricDesc: r.metricDesc ?? "",
          featured: r.featured,
          sortOrder: String(r.sortOrder),
          published: !r.published,
        })
      ),
    });
    load();
  }

  async function remove(id: string) {
    if (!confirm("Delete this testimonial?")) return;
    await fetch(`/api/admin/testimonials/${id}`, { method: "DELETE" });
    if (editing === id) setEditing(null);
    load();
  }

  // Which page(s) each shown story lands on
  const shown = rows.filter((r) => r.published);
  const pagesFor = (id: string) => {
    const i = shown.findIndex((r) => r.id === id);
    if (i < 0) return [];
    return STORY_PAGES.filter((_, slot) => slot % shown.length === i);
  };

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Testimonials</h1>
          <p>Client stories on the website: one each on Home, About, One on one coaching and Schedule an appointment.</p>
        </div>
        <button type="button" className="btn btn-sm" onClick={() => (editing ? setEditing(null) : openNew())}>
          <Plus size={15} /> {editing ? "Cancel" : "Add testimonial"}
        </button>
      </div>

      {editing && (
        <form className="admin-card" onSubmit={save} style={{ marginBottom: 20 }}>
          <h2 className="admin-form-title">{editing === "new" ? "New testimonial" : "Edit testimonial"}</h2>
          <div className="form-row">
            <div className="field">
              <label htmlFor="t-name">Client name *</label>
              <input id="t-name" required minLength={2} maxLength={120} value={form.authorName} onChange={(e) => set({ authorName: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="t-role">Role</label>
              <input id="t-role" maxLength={120} value={form.authorRole} onChange={(e) => set({ authorRole: e.target.value })} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="t-quote">Quote *</label>
            <textarea id="t-quote" required minLength={10} maxLength={1200} style={{ height: 96 }} value={form.quote} onChange={(e) => set({ quote: e.target.value })} />
          </div>
          <div className="form-row">
            <div className="field">
              <label htmlFor="t-val">Result number <span className="muted">(whole number counts up)</span></label>
              <input id="t-val" maxLength={20} value={form.metricVal} onChange={(e) => set({ metricVal: e.target.value })} placeholder="125" />
            </div>
            <div className="field">
              <label htmlFor="t-unit">Result unit</label>
              <input id="t-unit" maxLength={20} value={form.metricUnit} onChange={(e) => set({ metricUnit: e.target.value })} placeholder="lbs" />
            </div>
          </div>
          <div className="form-row">
            <div className="field">
              <label htmlFor="t-desc">Result caption</label>
              <input id="t-desc" maxLength={200} value={form.metricDesc} onChange={(e) => set({ metricDesc: e.target.value })} placeholder="Lost by Donald W with Don's coaching" />
            </div>
            <div className="field">
              <label htmlFor="t-ini">Initials <span className="muted">(blank: from the name)</span></label>
              <input id="t-ini" maxLength={4} value={form.initials} onChange={(e) => set({ initials: e.target.value })} placeholder="DW" />
            </div>
          </div>
          <div className="form-row">
            <div className="field">
              <label htmlFor="t-order">Order <span className="muted">(lowest first)</span></label>
              <input id="t-order" type="number" min={0} max={999} value={form.sortOrder} onChange={(e) => set({ sortOrder: e.target.value })} />
            </div>
            <div className="field" style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 10 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, margin: 0 }}>
                <input type="checkbox" checked={form.featured} onChange={(e) => set({ featured: e.target.checked })} />
                Featured (goes first, on the home page)
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, margin: 0 }}>
                <input type="checkbox" checked={form.published} onChange={(e) => set({ published: e.target.checked })} />
                Show on the website
              </label>
            </div>
          </div>
          {error && <div className="form-alert error" style={{ marginBottom: 14 }}>{error}</div>}
          <button type="submit" className="btn btn-sm" disabled={saving}>{saving ? "Saving..." : "Save testimonial"}</button>
        </form>
      )}

      <div className="admin-card">
        {rows.length === 0 ? (
          <p className="muted">No testimonials yet. Until you add one, the pages show the original Donald W story.</p>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Quote</th>
                  <th>Result</th>
                  <th>Shows on</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const pages = pagesFor(r.id);
                  return (
                    <tr key={r.id}>
                      <td>
                        <strong>{r.authorName}</strong>
                        <div style={{ fontSize: 12.5, color: "var(--steel)" }}>{r.authorRole}</div>
                        {r.featured && <span className="status-badge status-APPROVED" style={{ marginTop: 6, display: "inline-block" }}>FEATURED</span>}
                      </td>
                      <td style={{ maxWidth: 380, fontSize: 13.5 }}>{r.quote}</td>
                      <td style={{ whiteSpace: "nowrap" }}>{r.metricVal ? `${r.metricVal} ${r.metricUnit || ""}` : "—"}</td>
                      <td style={{ fontSize: 13.5 }}>{pages.length ? pages.join(", ") : <span className="muted">Not shown</span>}</td>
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
