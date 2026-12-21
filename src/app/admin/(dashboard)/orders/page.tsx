"use client";

import { Fragment, useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, Plus, Trash2, X } from "lucide-react";
import { api, centsToInput, label, money } from "@/components/admin/admin-ui";
import { formatShortDate } from "@/lib/slug";

interface OrderRow {
  id: string;
  number: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  status: string;
  paymentMethod: string | null;
  totalCents: number;
  notes: string | null;
  createdAt: string;
  client: { id: string; name: string } | null;
  items: Array<{ id: string; kind: string; name: string; unitPriceCents: number; quantity: number }>;
}

interface Option {
  id: string;
  name: string;
  priceCents: number | null;
  extra: string;
}

interface ClientOption {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
}

interface Line {
  kind: "PRODUCT" | "COURSE" | "CUSTOM";
  productId: string;
  courseId: string;
  name: string;
  unitPriceDollars: string;
  quantity: string;
}

const STATUSES = ["PENDING", "PAID", "FULFILLED", "CANCELLED", "REFUNDED"];
const NEW_LINE: Line = { kind: "PRODUCT", productId: "", courseId: "", name: "", unitPriceDollars: "", quantity: "1" };
const EMPTY = { clientId: "", customerName: "", customerEmail: "", customerPhone: "", status: "PENDING", paymentMethod: "", notes: "" };

export default function AdminOrdersPage() {
  const [rows, setRows] = useState<OrderRow[]>([]);
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [lines, setLines] = useState<Line[]>([NEW_LINE]);
  const [products, setProducts] = useState<Option[]>([]);
  const [courses, setCourses] = useState<Option[]>([]);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [rowError, setRowError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await api<OrderRow[]>(`/api/admin/orders?status=${filter}`);
    if (res.ok) setRows(res.data);
    setLoading(false);
  }, [filter]);

  const loadOptions = useCallback(async () => {
    const [p, c, cl] = await Promise.all([
      api<Array<{ id: string; name: string; priceCents: number | null; stockQuantity: number }>>("/api/admin/products"),
      api<Array<{ id: string; title: string; priceCents: number | null; capacity: number | null; enrolled: number }>>("/api/admin/courses"),
      api<ClientOption[]>("/api/admin/clients"),
    ]);
    if (p.ok) setProducts(p.data.map((x) => ({ id: x.id, name: x.name, priceCents: x.priceCents, extra: `${x.stockQuantity} in stock` })));
    if (c.ok)
      setCourses(c.data.map((x) => ({ id: x.id, name: x.title, priceCents: x.priceCents, extra: x.capacity ? `${Math.max(0, x.capacity - x.enrolled)} places left` : "open" })));
    if (cl.ok) setClients(cl.data);
    return cl.ok ? cl.data : [];
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /* Opened from a client's page: start an order for them */
  useEffect(() => {
    const clientId = new URLSearchParams(window.location.search).get("client");
    loadOptions().then((list) => {
      const c = clientId ? list.find((x) => x.id === clientId) : null;
      if (c) {
        setForm({ ...EMPTY, clientId: c.id, customerName: c.name, customerEmail: c.email ?? "", customerPhone: c.phone ?? "" });
        setShowForm(true);
      }
    });
  }, [loadOptions]);

  function pickClient(id: string) {
    const c = clients.find((x) => x.id === id);
    setForm((f) => ({
      ...f,
      clientId: id,
      ...(c ? { customerName: c.name, customerEmail: c.email ?? "", customerPhone: c.phone ?? "" } : {}),
    }));
  }

  function setLine(i: number, patch: Partial<Line>) {
    setLines((ls) =>
      ls.map((l, k) => {
        if (k !== i) return l;
        const next = { ...l, ...patch };
        // Fill in the price when a product or course is picked
        if (patch.productId !== undefined) next.unitPriceDollars = centsToInput(products.find((p) => p.id === patch.productId)?.priceCents);
        if (patch.courseId !== undefined) next.unitPriceDollars = centsToInput(courses.find((c) => c.id === patch.courseId)?.priceCents);
        if (patch.kind) Object.assign(next, { productId: "", courseId: "", name: "", unitPriceDollars: "" });
        return next;
      })
    );
  }

  const total = lines.reduce((s, l) => s + (parseFloat(l.unitPriceDollars) || 0) * (parseInt(l.quantity, 10) || 0), 0);

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await api("/api/admin/orders", "POST", { ...form, items: lines });
    setSaving(false);
    if (!res.ok) return setError(res.error);
    setShowForm(false);
    setForm(EMPTY);
    setLines([NEW_LINE]);
    window.history.replaceState(null, "", "/admin/orders");
    load();
    loadOptions();
  }

  async function setStatus(o: OrderRow, status: string) {
    setRowError(null);
    const res = await api(`/api/admin/orders/${o.id}`, "PATCH", { status });
    if (!res.ok) setRowError(`${o.number}: ${res.error}`);
    load();
    loadOptions();
  }

  async function remove(o: OrderRow) {
    if (!confirm(`Delete order ${o.number}? Any stock it holds goes back to inventory.`)) return;
    const res = await api(`/api/admin/orders/${o.id}`, "DELETE");
    if (!res.ok) setRowError(res.error);
    load();
    loadOptions();
  }

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Orders</h1>
          <p>Product sales and course sign-ups. Stock comes off inventory when an order is placed, and goes back if it is cancelled or refunded.</p>
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            setForm(EMPTY);
            setLines([NEW_LINE]);
            setError(null);
            setShowForm((v) => !v);
          }}
        >
          <Plus size={15} /> {showForm ? "Cancel" : "New order"}
        </button>
      </div>

      {showForm && (
        <form className="admin-card" onSubmit={save} style={{ marginBottom: 20 }}>
          <h2 className="admin-form-title">New order</h2>
          <div className="form-row-4">
            <div className="field">
              <label>Client</label>
              <select value={form.clientId} onChange={(e) => pickClient(e.target.value)}>
                <option value="">Not a client / walk-in</option>
                {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Customer name *</label>
              <input required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} />
            </div>
            <div className="field">
              <label>Email</label>
              <input type="email" value={form.customerEmail} onChange={(e) => setForm({ ...form, customerEmail: e.target.value })} />
            </div>
            <div className="field">
              <label>Phone</label>
              <input value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} />
            </div>
          </div>

          <label style={{ fontSize: 14, fontWeight: 600, display: "block", marginBottom: 8 }}>Items *</label>
          <div className="line-items">
            {lines.map((l, i) => (
              <div className="line-item" key={i}>
                <div className="field">
                  <select value={l.kind} onChange={(e) => setLine(i, { kind: e.target.value as Line["kind"] })}>
                    <option value="PRODUCT">Product</option>
                    <option value="COURSE">Course</option>
                    <option value="CUSTOM">Other</option>
                  </select>
                </div>
                <div className="field">
                  {l.kind === "PRODUCT" ? (
                    <select required value={l.productId} onChange={(e) => setLine(i, { productId: e.target.value })}>
                      <option value="">Choose a product</option>
                      {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.extra})</option>)}
                    </select>
                  ) : l.kind === "COURSE" ? (
                    <select required value={l.courseId} onChange={(e) => setLine(i, { courseId: e.target.value })}>
                      <option value="">Choose a course</option>
                      {courses.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.extra})</option>)}
                    </select>
                  ) : (
                    <input required value={l.name} onChange={(e) => setLine(i, { name: e.target.value })} placeholder="Personal training, 10-session pack" />
                  )}
                </div>
                <div className="field">
                  <input type="number" min="0" step="0.01" required value={l.unitPriceDollars} onChange={(e) => setLine(i, { unitPriceDollars: e.target.value })} placeholder="Price each" />
                </div>
                <div className="field">
                  <input type="number" min="1" required value={l.quantity} onChange={(e) => setLine(i, { quantity: e.target.value })} placeholder="Qty" />
                </div>
                <button type="button" className="icon-btn" title="Remove line" disabled={lines.length === 1} onClick={() => setLines((ls) => ls.filter((_, k) => k !== i))}>
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
          <div className="form-actions" style={{ justifyContent: "space-between", marginBottom: 8 }}>
            <button type="button" className="btn btn-sm btn-outline" style={{ height: 34 }} onClick={() => setLines((ls) => [...ls, NEW_LINE])}>
              <Plus size={14} /> Add item
            </button>
            <div className="total-row" style={{ margin: 0 }}>
              <span className="muted" style={{ fontSize: 14 }}>Total</span>
              <strong>{money(Math.round(total * 100), "$0")}</strong>
            </div>
          </div>

          <div className="form-row-3">
            <div className="field">
              <label>Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {STATUSES.slice(0, 3).map((s) => <option key={s} value={s}>{label(s)}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Payment method</label>
              <input list="pay-methods" value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })} />
              <datalist id="pay-methods">{["Card", "Cash", "Check", "Invoice", "Bank transfer"].map((m) => <option key={m} value={m} />)}</datalist>
            </div>
            <div className="field">
              <label>Notes</label>
              <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Delivery date, colour..." />
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-sm" disabled={saving}>{saving ? "Saving..." : "Create order"}</button>
            {error && <span className="form-error">{error}</span>}
          </div>
        </form>
      )}

      <div className="filter-tabs">
        {["ALL", ...STATUSES].map((s) => (
          <button key={s} type="button" className={`filter-tab${filter === s ? " active" : ""}`} onClick={() => setFilter(s)}>
            {s === "ALL" ? "All" : label(s)}
          </button>
        ))}
      </div>
      {rowError && <p className="form-error" style={{ marginBottom: 10 }}>{rowError}</p>}

      <div className="admin-card">
        {loading ? (
          <p className="empty-note">Loading orders...</p>
        ) : rows.length === 0 ? (
          <p className="empty-note">No orders here yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th></th>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((o) => (
                  <Fragment key={o.id}>
                    <tr>
                      <td>
                        <button type="button" className="icon-btn" title="Show items" onClick={() => setExpanded(expanded === o.id ? null : o.id)}>
                          {expanded === o.id ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                        </button>
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <strong>{o.number}</strong>
                        <div className="muted">{formatShortDate(o.createdAt)}</div>
                      </td>
                      <td>
                        {o.client ? <Link href={`/admin/clients/${o.client.id}`}><strong>{o.customerName}</strong></Link> : <strong>{o.customerName}</strong>}
                        <div className="muted">{[o.customerEmail, o.customerPhone].filter(Boolean).join(" · ")}</div>
                      </td>
                      <td style={{ maxWidth: 300 }}>{o.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}</td>
                      <td>
                        <strong>{money(o.totalCents)}</strong>
                        {o.paymentMethod && <div className="muted">{o.paymentMethod}</div>}
                      </td>
                      <td>
                        <select className="inline-select" value={o.status} onChange={(e) => setStatus(o, e.target.value)}>
                          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                      <td>
                        <button type="button" className="icon-btn danger" title="Delete order" onClick={() => remove(o)}><Trash2 size={16} /></button>
                      </td>
                    </tr>
                    {expanded === o.id && (
                      <tr>
                        <td></td>
                        <td colSpan={6} style={{ background: "#FAFBFD" }}>
                          <table className="admin-table" style={{ background: "transparent" }}>
                            <tbody>
                              {o.items.map((i) => (
                                <tr key={i.id}>
                                  <td>{i.name} <span className="muted">({label(i.kind)})</span></td>
                                  <td>{money(i.unitPriceCents)} × {i.quantity}</td>
                                  <td style={{ textAlign: "right" }}><strong>{money(i.unitPriceCents * i.quantity)}</strong></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          {o.notes && <p className="muted" style={{ marginTop: 8 }}>Notes: {o.notes}</p>}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
