"use client";

import { Fragment, useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Boxes, PackageX, Plus, TriangleAlert } from "lucide-react";
import { api, centsToInput, label, money } from "@/components/admin/admin-ui";
import { formatShortDate } from "@/lib/slug";

interface StockRow {
  id: string;
  name: string;
  sku: string | null;
  category: string;
  imageUrl: string;
  priceCents: number | null;
  costCents: number | null;
  stockQuantity: number;
  lowStockThreshold: number;
  published: boolean;
}

interface Movement {
  id: string;
  change: number;
  reason: string;
  note: string | null;
  balance: number;
  createdAt: string;
  product: { name: string };
}

const REASONS = ["RESTOCK", "SALE", "RETURN", "ADJUSTMENT", "DAMAGED"];

function level(p: StockRow) {
  if (p.stockQuantity <= 0) return "OUT";
  if (p.stockQuantity <= p.lowStockThreshold) return "LOW";
  return "IN_STOCK";
}

export default function AdminInventoryPage() {
  const [products, setProducts] = useState<StockRow[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");
  const [open, setOpen] = useState<string | null>(null);
  const [change, setChange] = useState("");
  const [direction, setDirection] = useState<"add" | "remove">("add");
  const [reason, setReason] = useState("RESTOCK");
  const [note, setNote] = useState("");
  const [threshold, setThreshold] = useState("");
  const [cost, setCost] = useState("");
  const [sku, setSku] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await api<{ products: StockRow[]; movements: Movement[] }>("/api/admin/inventory");
    if (res.ok) {
      setProducts(res.data.products);
      setMovements(res.data.movements);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function openRow(p: StockRow) {
    if (open === p.id) return setOpen(null);
    setOpen(p.id);
    setChange("");
    setDirection("add");
    setReason("RESTOCK");
    setNote("");
    setThreshold(String(p.lowStockThreshold));
    setCost(centsToInput(p.costCents));
    setSku(p.sku ?? "");
    setError(null);
  }

  async function submit(e: FormEvent, p: StockRow) {
    e.preventDefault();
    setError(null);
    const n = parseInt(change, 10) || 0;
    if (n > 0) {
      const res = await api(`/api/admin/inventory/${p.id}`, "POST", { change: direction === "add" ? n : -n, reason, note });
      if (!res.ok) return setError(res.error);
    }
    const settingsChanged =
      threshold !== String(p.lowStockThreshold) || cost !== centsToInput(p.costCents) || sku !== (p.sku ?? "");
    if (settingsChanged) {
      const res = await api(`/api/admin/inventory/${p.id}`, "PATCH", {
        sku,
        lowStockThreshold: threshold === "" ? undefined : threshold,
        costDollars: cost === "" ? null : cost,
      });
      if (!res.ok) return setError(res.error);
    }
    setOpen(null);
    load();
  }

  const units = products.reduce((s, p) => s + p.stockQuantity, 0);
  const value = products.reduce((s, p) => s + p.stockQuantity * (p.costCents ?? p.priceCents ?? 0), 0);
  const low = products.filter((p) => level(p) === "LOW").length;
  const out = products.filter((p) => level(p) === "OUT").length;
  const shown = products.filter((p) => filter === "ALL" || level(p) === filter);

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Inventory</h1>
          <p>Stock on hand for every product. Every change is logged with a reason.</p>
        </div>
        <Link href="/admin/products" className="btn btn-sm btn-outline"><Plus size={15} /> Add a product</Link>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Units in stock <Boxes size={16} color="#E84F4A" /></div>
          <div className="kpi-value">{units}</div>
          <div className="kpi-sub">Across {products.length} products</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Stock value</div>
          <div className="kpi-value" style={{ fontSize: 30 }}>{money(value, "$0")}</div>
          <div className="kpi-sub">At unit cost (or price where no cost is set)</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Running low <TriangleAlert size={16} color="#B45309" /></div>
          <div className="kpi-value">{low}</div>
          <div className="kpi-sub">At or below their warning level</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Out of stock <PackageX size={16} color="#E84F4A" /></div>
          <div className="kpi-value">{out}</div>
          <div className="kpi-sub">Need restocking</div>
        </div>
      </div>

      <div className="filter-tabs">
        {[["ALL", "All"], ["LOW", "Running low"], ["OUT", "Out of stock"], ["IN_STOCK", "In stock"]].map(([key, text]) => (
          <button key={key} type="button" className={`filter-tab${filter === key ? " active" : ""}`} onClick={() => setFilter(key)}>
            {text}
          </button>
        ))}
      </div>

      <div className="admin-card" style={{ marginBottom: 20 }}>
        {loading ? (
          <p className="empty-note">Loading inventory...</p>
        ) : shown.length === 0 ? (
          <p className="empty-note">{products.length === 0 ? "No products yet." : "Nothing in this view."}</p>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>In stock</th>
                  <th>Warn at</th>
                  <th>Unit cost</th>
                  <th>Value</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {shown.map((p) => {
                  const l = level(p);
                  return (
                    <Fragment key={p.id}>
                      <tr>
                        <td style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          <img src={p.imageUrl} alt="" style={{ width: 40, height: 40, objectFit: "cover", borderRadius: 8, background: "#f3f4f6" }} />
                          <div>
                            <strong>{p.name}</strong>
                            <div className="muted">{p.category}{p.published ? "" : " · hidden from shop"}</div>
                          </div>
                        </td>
                        <td>{p.sku || <span className="muted">—</span>}</td>
                        <td>
                          <strong style={{ fontSize: 16, marginRight: 8 }}>{p.stockQuantity}</strong>
                          <span className={`status-badge status-${l}`}>{l === "IN_STOCK" ? "OK" : l}</span>
                        </td>
                        <td>{p.lowStockThreshold}</td>
                        <td>{money(p.costCents)}</td>
                        <td>{money(p.stockQuantity * (p.costCents ?? p.priceCents ?? 0), "$0")}</td>
                        <td>
                          <button type="button" className="btn btn-sm btn-outline" style={{ height: 34 }} onClick={() => openRow(p)}>
                            {open === p.id ? "Close" : "Update stock"}
                          </button>
                        </td>
                      </tr>
                      {open === p.id && (
                        <tr>
                          <td colSpan={7} style={{ background: "#FAFBFD" }}>
                            <form onSubmit={(e) => submit(e, p)}>
                              <div className="form-row-4">
                                <div className="field">
                                  <label>Add or remove</label>
                                  <select
                                    value={direction}
                                    onChange={(e) => {
                                      const d = e.target.value as "add" | "remove";
                                      setDirection(d);
                                      setReason(d === "add" ? "RESTOCK" : "SALE");
                                    }}
                                  >
                                    <option value="add">Add units</option>
                                    <option value="remove">Remove units</option>
                                  </select>
                                </div>
                                <div className="field">
                                  <label>How many</label>
                                  <input type="number" min="0" value={change} onChange={(e) => setChange(e.target.value)} placeholder="0" />
                                </div>
                                <div className="field">
                                  <label>Reason</label>
                                  <select value={reason} onChange={(e) => setReason(e.target.value)}>
                                    {REASONS.map((r) => <option key={r} value={r}>{label(r)}</option>)}
                                  </select>
                                </div>
                                <div className="field">
                                  <label>Note</label>
                                  <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Supplier, invoice..." />
                                </div>
                              </div>
                              <div className="form-row-3">
                                <div className="field">
                                  <label>SKU</label>
                                  <input value={sku} onChange={(e) => setSku(e.target.value)} />
                                </div>
                                <div className="field">
                                  <label>Warn me at or below</label>
                                  <input type="number" min="0" value={threshold} onChange={(e) => setThreshold(e.target.value)} />
                                </div>
                                <div className="field">
                                  <label>Unit cost (USD)</label>
                                  <input type="number" min="0" step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} />
                                </div>
                              </div>
                              <div className="form-actions">
                                <button type="submit" className="btn btn-sm">Save</button>
                                {error && <span className="form-error">{error}</span>}
                              </div>
                            </form>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <section className="admin-card">
        <h2 className="admin-form-title">Stock history</h2>
        {movements.length === 0 ? (
          <p className="empty-note">No stock changes yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Product</th>
                  <th>Change</th>
                  <th>Reason</th>
                  <th>Note</th>
                  <th>Stock after</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((m) => (
                  <tr key={m.id}>
                    <td style={{ whiteSpace: "nowrap" }}>{formatShortDate(m.createdAt)}</td>
                    <td>{m.product.name}</td>
                    <td style={{ color: m.change > 0 ? "var(--success)" : "var(--red)", fontWeight: 700, whiteSpace: "nowrap" }}>
                      {m.change > 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />} {m.change > 0 ? `+${m.change}` : m.change}
                    </td>
                    <td>{label(m.reason)}</td>
                    <td className="muted">{m.note || "—"}</td>
                    <td>{m.balance}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
