"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Plus, UserPlus } from "lucide-react";
import { api, label, PROGRAMS, today } from "@/components/admin/admin-ui";
import { formatShortDate } from "@/lib/slug";

interface ClientRow {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  program: string;
  status: string;
  startDate: string | null;
  updatedAt: string;
  logs: Array<{ title: string; type: string; loggedAt: string }>;
  _count: { logs: number; orders: number };
}

interface Lead {
  name: string;
  email: string;
  phone: string | null;
  source: string;
  program: string;
  date: string;
  message: string | null;
}

const STATUSES = ["ALL", "ACTIVE", "LEAD", "PAUSED", "PAST"];


const EMPTY = { name: "", email: "", phone: "", program: PROGRAMS[0], status: "ACTIVE", startDate: today(), goals: "", notes: "" };

export default function AdminClientsPage() {
  const [rows, setRows] = useState<ClientRow[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [status, setStatus] = useState("ALL");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [c, l] = await Promise.all([
      api<ClientRow[]>(`/api/admin/clients?status=${status}&q=${encodeURIComponent(q)}`),
      api<Lead[]>("/api/admin/clients/leads"),
    ]);
    if (c.ok) setRows(c.data);
    if (l.ok) setLeads(l.data);
    setLoading(false);
  }, [status, q]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  function set<K extends keyof typeof EMPTY>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function fromLead(lead: Lead) {
    setForm({
      ...EMPTY,
      name: lead.name,
      email: lead.email,
      phone: lead.phone ?? "",
      program: PROGRAMS.includes(lead.program) ? lead.program : PROGRAMS[0],
      goals: lead.message ?? "",
      notes: `From the website: ${lead.source}, ${formatShortDate(lead.date)}.`,
    });
    setError(null);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await api<{ id: string }>("/api/admin/clients", "POST", form);
    if (!res.ok) return setError(res.error);
    setShowForm(false);
    setForm(EMPTY);
    load();
  }

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Clients</h1>
          <p>Everyone you coach, with a log of their sessions, check-ins and progress.</p>
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            setForm(EMPTY);
            setError(null);
            setShowForm((v) => !v);
          }}
        >
          <Plus size={15} /> {showForm ? "Cancel" : "Add client"}
        </button>
      </div>

      {showForm && (
        <form className="admin-card" onSubmit={save} style={{ marginBottom: 20 }}>
          <h2 className="admin-form-title">New client</h2>
          <div className="form-row-3">
            <div className="field">
              <label>Name *</label>
              <input required value={form.name} onChange={(e) => set("name", e.target.value)} />
            </div>
            <div className="field">
              <label>Email</label>
              <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
            </div>
            <div className="field">
              <label>Phone</label>
              <input value={form.phone} onChange={(e) => set("phone", e.target.value)} />
            </div>
          </div>
          <div className="form-row-3">
            <div className="field">
              <label>Programme</label>
              <input list="programs" value={form.program} onChange={(e) => set("program", e.target.value)} />
              <datalist id="programs">{PROGRAMS.map((p) => <option key={p} value={p} />)}</datalist>
            </div>
            <div className="field">
              <label>Status</label>
              <select value={form.status} onChange={(e) => set("status", e.target.value)}>
                {STATUSES.slice(1).map((s) => <option key={s} value={s}>{label(s)}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Start date</label>
              <input type="date" value={form.startDate} onChange={(e) => set("startDate", e.target.value)} />
            </div>
          </div>
          <div className="form-row">
            <div className="field">
              <label>Goals</label>
              <textarea style={{ height: 80 }} value={form.goals} onChange={(e) => set("goals", e.target.value)} />
            </div>
            <div className="field">
              <label>Private notes</label>
              <textarea style={{ height: 80 }} value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Injuries, preferences, schedule..." />
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-sm">Save client</button>
            {error && <span className="form-error">{error}</span>}
          </div>
        </form>
      )}

      <div className="admin-toolbar">
        <div className="filter-tabs">
          {STATUSES.map((s) => (
            <button key={s} type="button" className={`filter-tab${status === s ? " active" : ""}`} onClick={() => setStatus(s)}>
              {s === "ALL" ? "All" : label(s)}
            </button>
          ))}
        </div>
        <input className="admin-search" type="search" placeholder="Search name, email or phone" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="admin-card" style={{ marginBottom: 20 }}>
        {loading && rows.length === 0 ? (
          <p className="empty-note">Loading clients...</p>
        ) : rows.length === 0 ? (
          <p className="empty-note">No clients here yet. Add one, or add someone from the website leads below.</p>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Programme</th>
                  <th>Status</th>
                  <th>Last log entry</th>
                  <th>Log</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/admin/clients/${c.id}`}><strong>{c.name}</strong></Link>
                      <div className="muted">{[c.email, c.phone].filter(Boolean).join(" · ") || "No contact details"}</div>
                    </td>
                    <td>
                      {c.program}
                      {c.startDate && <div className="muted">Since {formatShortDate(c.startDate)}</div>}
                    </td>
                    <td><span className={`status-badge status-${c.status}`}>{c.status}</span></td>
                    <td>
                      {c.logs[0] ? (
                        <>
                          {c.logs[0].title}
                          <div className="muted">{label(c.logs[0].type)} · {formatShortDate(c.logs[0].loggedAt)}</div>
                        </>
                      ) : (
                        <span className="muted">Nothing logged yet</span>
                      )}
                    </td>
                    <td className="muted" style={{ whiteSpace: "nowrap" }}>{c._count.logs} entries · {c._count.orders} orders</td>
                    <td>
                      <Link href={`/admin/clients/${c.id}`} className="icon-btn" title="Open client"><ArrowRight size={16} /></Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <section className="admin-card">
        <h2 className="admin-form-title">Website leads not yet clients</h2>
        <p className="muted" style={{ marginTop: -8, marginBottom: 12 }}>
          People who sent an inquiry or appointment request. Add them as a client once they sign up.
        </p>
        {leads.length === 0 ? (
          <p className="empty-note">No new leads.</p>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Person</th>
                  <th>Came from</th>
                  <th>Interested in</th>
                  <th>Date</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {leads.slice(0, 15).map((l) => (
                  <tr key={l.email}>
                    <td>
                      <strong>{l.name}</strong>
                      <div className="muted">{[l.email, l.phone].filter(Boolean).join(" · ")}</div>
                    </td>
                    <td>{label(l.source)}</td>
                    <td>{l.program}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{formatShortDate(l.date)}</td>
                    <td>
                      <button type="button" className="btn btn-sm btn-outline" style={{ height: 34 }} onClick={() => fromLead(l)}>
                        <UserPlus size={14} /> Add as client
                      </button>
                    </td>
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
