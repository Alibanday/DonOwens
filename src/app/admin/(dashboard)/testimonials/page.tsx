"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";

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
  published: boolean;
}

export default function AdminTestimonialsPage() {
  const [rows, setRows] = useState<TestimonialRow[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [authorName, setAuthorName] = useState("");
  const [authorRole, setAuthorRole] = useState("One on one client");
  const [initials, setInitials] = useState("");
  const [quote, setQuote] = useState("");
  const [metricVal, setMetricVal] = useState("");
  const [metricUnit, setMetricUnit] = useState("lbs");
  const [metricDesc, setMetricDesc] = useState("");
  const [featured, setFeatured] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/testimonials");
    const json = await res.json();
    if (json.ok) setRows(json.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function create(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/testimonials", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        authorName,
        authorRole,
        initials: initials || authorName.slice(0, 2).toUpperCase(),
        quote,
        metricVal,
        metricUnit,
        metricDesc,
        featured,
        published: true,
      }),
    });
    if (res.ok) {
      setAuthorName("");
      setInitials("");
      setQuote("");
      setMetricVal("");
      setMetricDesc("");
      setFeatured(false);
      setShowForm(false);
      load();
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this testimonial?")) return;
    await fetch(`/api/admin/testimonials/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Testimonials</h1>
          <p>Client stories and results displayed on the public website.</p>
        </div>
        <button type="button" className="btn btn-sm" onClick={() => setShowForm((v) => !v)}>
          <Plus size={15} /> {showForm ? "Cancel" : "Add testimonial"}
        </button>
      </div>

      {showForm && (
        <form className="admin-card" onSubmit={create} style={{ marginBottom: 20 }}>
          <div className="form-row">
            <div className="field">
              <label>Client name *</label>
              <input required value={authorName} onChange={(e) => setAuthorName(e.target.value)} />
            </div>
            <div className="field">
              <label>Role</label>
              <input value={authorRole} onChange={(e) => setAuthorRole(e.target.value)} />
            </div>
          </div>
          <div className="form-row">
            <div className="field">
              <label>Initials (2 letters)</label>
              <input maxLength={4} value={initials} onChange={(e) => setInitials(e.target.value)} placeholder="DW" />
            </div>
            <div className="field">
              <label>Metric value (optional)</label>
              <input value={metricVal} onChange={(e) => setMetricVal(e.target.value)} placeholder="125" />
            </div>
          </div>
          <div className="form-row">
            <div className="field">
              <label>Metric unit</label>
              <input value={metricUnit} onChange={(e) => setMetricUnit(e.target.value)} placeholder="lbs" />
            </div>
            <div className="field">
              <label>Metric caption</label>
              <input value={metricDesc} onChange={(e) => setMetricDesc(e.target.value)} placeholder="Lost with Don's coaching" />
            </div>
          </div>
          <div className="field">
            <label>Quote *</label>
            <textarea required style={{ height: 96 }} value={quote} onChange={(e) => setQuote(e.target.value)} />
          </div>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 8, marginBottom: 16, fontWeight: 600 }}>
            <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
            Feature on home page
          </label>
          <div>
            <button type="submit" className="btn btn-sm">Save testimonial</button>
          </div>
        </form>
      )}

      <div className="admin-card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Client</th>
                <th>Quote</th>
                <th>Metric</th>
                <th>Featured</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <strong>{r.authorName}</strong>
                    <div style={{ fontSize: 12.5, color: "var(--steel)" }}>{r.authorRole}</div>
                  </td>
                  <td style={{ maxWidth: 420, fontSize: 13.5 }}>{r.quote}</td>
                  <td>{r.metricVal ? `${r.metricVal} ${r.metricUnit || ""}` : "—"}</td>
                  <td>{r.featured ? <span className="status-badge status-APPROVED">FEATURED</span> : "—"}</td>
                  <td>
                    <button type="button" onClick={() => remove(r.id)} style={{ color: "var(--red)" }}>
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
