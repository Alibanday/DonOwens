"use client";

import { useCallback, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { formatShortDate } from "@/lib/slug";

interface QuoteRow {
  id: string;
  productName: string;
  name: string;
  email: string;
  phone: string | null;
  organization: string | null;
  quantity: number;
  message: string | null;
  status: string;
  quotedPrice: number | null;
  createdAt: string;
}

const STATUS_TABS = ["ALL", "NEW", "QUOTED", "CLOSED"];

export default function AdminQuotesPage() {
  const [rows, setRows] = useState<QuoteRow[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/admin/quotes?status=${statusFilter}`);
    const json = await res.json();
    if (json.ok) setRows(json.data);
    setLoading(false);
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  async function updateStatus(id: string, status: string) {
    await fetch(`/api/admin/quotes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  }

  async function remove(id: string) {
    if (!confirm("Delete this quote request?")) return;
    await fetch(`/api/admin/quotes/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Equipment Quote Requests</h1>
          <p>Manage incoming pricing and delivery inquiries from the shop.</p>
        </div>
      </div>

      <div className="filter-tabs">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            className={`filter-tab${statusFilter === tab ? " active" : ""}`}
            onClick={() => setStatusFilter(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="admin-card">
        {loading ? (
          <p style={{ color: "var(--steel)" }}>Loading quote requests...</p>
        ) : rows.length === 0 ? (
          <p style={{ color: "var(--steel)" }}>No quote requests found.</p>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Requester</th>
                  <th>Product</th>
                  <th>Qty</th>
                  <th>Notes</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.name}</strong>
                      <div style={{ fontSize: 12.5, color: "var(--steel)" }}>{row.email}</div>
                      {row.phone && <div style={{ fontSize: 12.5, color: "var(--steel)" }}>{row.phone}</div>}
                      {row.organization && <div style={{ fontSize: 12, color: "var(--ink)" }}>{row.organization}</div>}
                    </td>
                    <td>{row.productName}</td>
                    <td><strong>{row.quantity}</strong></td>
                    <td style={{ maxWidth: 280, fontSize: 13.5 }}>{row.message || "—"}</td>
                    <td>
                      <select
                        value={row.status}
                        onChange={(e) => updateStatus(row.id, e.target.value)}
                        style={{ padding: "5px 8px", borderRadius: 8, border: "1px solid var(--border)", fontSize: 13 }}
                      >
                        <option value="NEW">NEW</option>
                        <option value="QUOTED">QUOTED</option>
                        <option value="CLOSED">CLOSED</option>
                      </select>
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>{formatShortDate(row.createdAt)}</td>
                    <td>
                      <button type="button" onClick={() => remove(row.id)} style={{ color: "var(--red)", padding: 6 }}>
                        <Trash2 size={16} />
                      </button>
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
