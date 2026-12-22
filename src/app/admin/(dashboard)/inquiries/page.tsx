"use client";

import { useCallback, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { formatShortDate } from "@/lib/slug";

interface InquiryRow {
  id: string;
  type: string;
  name: string;
  email: string;
  phone: string | null;
  organization: string | null;
  teamSize: string | null;
  subject: string | null;
  message: string;
  status: string;
  notes: string | null;
  createdAt: string;
}

const STATUS_TABS = ["ALL", "NEW", "CONTACTED", "ARCHIVED"];

export default function AdminInquiriesPage() {
  const [rows, setRows] = useState<InquiryRow[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/admin/inquiries?status=${statusFilter}`);
    const json = await res.json();
    if (json.ok) setRows(json.data);
    setLoading(false);
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  async function updateStatus(id: string, status: string) {
    await fetch(`/api/admin/inquiries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  }

  async function remove(id: string) {
    if (!confirm("Delete this inquiry permanently?")) return;
    await fetch(`/api/admin/inquiries/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Inquiries</h1>
          <p>Contact, one-on-one coaching, and gym staff coaching leads.</p>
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
          <p style={{ color: "var(--steel)" }}>Loading inquiries...</p>
        ) : rows.length === 0 ? (
          <p style={{ color: "var(--steel)" }}>No inquiries found for this filter.</p>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Sender</th>
                  <th>Type</th>
                  <th>Message</th>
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
                      {row.organization && (
                        <div style={{ fontSize: 12, color: "var(--ink)", marginTop: 4 }}>
                          {row.organization} {row.teamSize ? `(Team: ${row.teamSize})` : ""}
                        </div>
                      )}
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>{row.type.replace(/_/g, " ")}</td>
                    <td style={{ maxWidth: 360 }}>
                      {row.subject && <div style={{ fontWeight: 600, marginBottom: 4 }}>{row.subject}</div>}
                      <div style={{ fontSize: 13.5, color: "var(--slate)" }}>{row.message}</div>
                    </td>
                    <td>
                      <select
                        value={row.status}
                        onChange={(e) => updateStatus(row.id, e.target.value)}
                        style={{ padding: "5px 8px", borderRadius: 8, border: "1px solid var(--border)", fontSize: 13 }}
                      >
                        <option value="NEW">NEW</option>
                        <option value="CONTACTED">CONTACTED</option>
                        <option value="ARCHIVED">ARCHIVED</option>
                      </select>
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>{formatShortDate(row.createdAt)}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => remove(row.id)}
                        title="Delete inquiry"
                        style={{ color: "var(--red)", padding: 6 }}
                      >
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
