"use client";

import { useCallback, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { formatShortDate, safeJsonParse } from "@/lib/slug";

interface AppointmentRow {
  id: string;
  service: string;
  preferredDays: string;
  preferredTimes: string;
  name: string;
  email: string;
  phone: string | null;
  message: string | null;
  status: string;
  createdAt: string;
}

const STATUS_TABS = ["ALL", "PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"];

export default function AdminAppointmentsPage() {
  const [rows, setRows] = useState<AppointmentRow[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/admin/appointments?status=${statusFilter}`);
    const json = await res.json();
    if (json.ok) setRows(json.data);
    setLoading(false);
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  async function updateStatus(id: string, status: string) {
    await fetch(`/api/admin/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  }

  async function remove(id: string) {
    if (!confirm("Delete this appointment request?")) return;
    await fetch(`/api/admin/appointments/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Appointments</h1>
          <p>Review and confirm consultation requests from the booking page.</p>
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
          <p style={{ color: "var(--steel)" }}>Loading appointments...</p>
        ) : rows.length === 0 ? (
          <p style={{ color: "var(--steel)" }}>No appointment requests found.</p>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Service</th>
                  <th>Preferences</th>
                  <th>Notes</th>
                  <th>Status</th>
                  <th>Requested</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const days = safeJsonParse<string[]>(row.preferredDays, []);
                  const times = safeJsonParse<string[]>(row.preferredTimes, []);
                  return (
                    <tr key={row.id}>
                      <td>
                        <strong>{row.name}</strong>
                        <div style={{ fontSize: 12.5, color: "var(--steel)" }}>{row.email}</div>
                        {row.phone && <div style={{ fontSize: 12.5, color: "var(--steel)" }}>{row.phone}</div>}
                      </td>
                      <td>{row.service}</td>
                      <td style={{ fontSize: 13 }}>
                        <div><strong>Days:</strong> {days.length ? days.join(", ") : "Flexible"}</div>
                        <div><strong>Time:</strong> {times.length ? times.join(", ") : "Flexible"}</div>
                      </td>
                      <td style={{ maxWidth: 260, fontSize: 13.5, color: "var(--slate)" }}>
                        {row.message || "—"}
                      </td>
                      <td>
                        <select
                          value={row.status}
                          onChange={(e) => updateStatus(row.id, e.target.value)}
                          style={{ padding: "5px 8px", borderRadius: 8, border: "1px solid var(--border)", fontSize: 13 }}
                        >
                          <option value="PENDING">PENDING</option>
                          <option value="CONFIRMED">CONFIRMED</option>
                          <option value="COMPLETED">COMPLETED</option>
                          <option value="CANCELLED">CANCELLED</option>
                        </select>
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>{formatShortDate(row.createdAt)}</td>
                      <td>
                        <button type="button" onClick={() => remove(row.id)} style={{ color: "var(--red)", padding: 6 }}>
                          <Trash2 size={16} />
                        </button>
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
