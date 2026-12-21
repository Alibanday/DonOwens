"use client";

import { use, useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  CalendarCheck,
  CreditCard,
  Dumbbell,
  NotebookPen,
  Ruler,
  Salad,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { api, dateInput, label, money, PROGRAMS, today } from "@/components/admin/admin-ui";
import { formatShortDate } from "@/lib/slug";

interface Log {
  id: string;
  type: string;
  title: string;
  details: string | null;
  weightLbs: number | null;
  loggedAt: string;
}

interface ClientDetail {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  program: string;
  status: string;
  startDate: string | null;
  goals: string | null;
  notes: string | null;
  createdAt: string;
  logs: Log[];
  orders: Array<{ id: string; number: string; status: string; totalCents: number; createdAt: string; items: Array<{ name: string; quantity: number }> }>;
  inquiries: Array<{ id: string; type: string; subject: string | null; message: string; createdAt: string; status: string }>;
  appointments: Array<{ id: string; service: string; status: string; createdAt: string }>;
  quotes: Array<{ id: string; productName: string; quantity: number; status: string; createdAt: string }>;
}

const LOG_TYPES: Array<[string, string, typeof Dumbbell]> = [
  ["SESSION", "Training session", Dumbbell],
  ["CHECK_IN", "Check-in", Activity],
  ["MEASUREMENT", "Measurement", Ruler],
  ["NUTRITION", "Nutrition", Salad],
  ["PAYMENT", "Payment", CreditCard],
  ["NOTE", "Note", NotebookPen],
];
const ICONS = Object.fromEntries(LOG_TYPES.map(([k, , i]) => [k, i]));

export default function AdminClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [client, setClient] = useState<ClientDetail | null>(null);
  const [missing, setMissing] = useState(false);
  const [info, setInfo] = useState({ name: "", email: "", phone: "", program: "", status: "ACTIVE", startDate: "", goals: "", notes: "" });
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [log, setLog] = useState({ type: "SESSION", title: "", details: "", weightLbs: "", loggedAt: today() });
  const [logError, setLogError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState("ALL");

  const load = useCallback(async () => {
    const res = await api<ClientDetail>(`/api/admin/clients/${id}`);
    if (!res.ok) return setMissing(true);
    const c = res.data;
    setClient(c);
    setInfo({
      name: c.name,
      email: c.email ?? "",
      phone: c.phone ?? "",
      program: c.program,
      status: c.status,
      startDate: dateInput(c.startDate),
      goals: c.goals ?? "",
      notes: c.notes ?? "",
    });
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveInfo(e: FormEvent) {
    e.preventDefault();
    const res = await api(`/api/admin/clients/${id}`, "PATCH", info);
    setInfoMsg(res.ok ? "Saved." : res.error);
    if (res.ok) load();
  }

  async function addLog(e: FormEvent) {
    e.preventDefault();
    setLogError(null);
    const res = await api(`/api/admin/clients/${id}/logs`, "POST", log);
    if (!res.ok) return setLogError(res.error);
    setLog({ type: log.type, title: "", details: "", weightLbs: "", loggedAt: today() });
    load();
  }

  async function removeLog(logId: string) {
    if (!confirm("Delete this log entry?")) return;
    await api(`/api/admin/clients/${id}/logs/${logId}`, "DELETE");
    load();
  }

  async function removeClient() {
    if (!client || !confirm(`Delete ${client.name} and their whole log? Their orders are kept.`)) return;
    const res = await api(`/api/admin/clients/${id}`, "DELETE");
    if (res.ok) router.push("/admin/clients");
  }

  if (missing) {
    return (
      <div className="admin-card">
        <p className="empty-note">This client was not found.</p>
        <Link href="/admin/clients" className="btn btn-sm btn-outline">Back to clients</Link>
      </div>
    );
  }
  if (!client) return <p className="empty-note">Loading client...</p>;

  const weights = client.logs.filter((l) => l.weightLbs != null).sort((a, b) => a.loggedAt.localeCompare(b.loggedAt));
  const sessions = client.logs.filter((l) => l.type === "SESSION").length;
  const spent = client.orders.filter((o) => ["PAID", "FULFILLED"].includes(o.status)).reduce((s, o) => s + o.totalCents, 0);
  const shownLogs = client.logs.filter((l) => typeFilter === "ALL" || l.type === typeFilter);
  const websiteActivity = [
    ...client.inquiries.map((i) => ({ id: i.id, date: i.createdAt, text: `${label(i.type)} inquiry${i.subject ? `: ${i.subject}` : ""}`, status: i.status, href: "/admin/inquiries" })),
    ...client.appointments.map((a) => ({ id: a.id, date: a.createdAt, text: `Appointment request: ${a.service}`, status: a.status, href: "/admin/appointments" })),
    ...client.quotes.map((q) => ({ id: q.id, date: q.createdAt, text: `Quote request: ${q.productName} × ${q.quantity}`, status: q.status, href: "/admin/quotes" })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div>
      <div className="admin-header">
        <div>
          <Link href="/admin/clients" className="muted" style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
            <ArrowLeft size={14} /> All clients
          </Link>
          <h1>{client.name}</h1>
          <p>
            {client.program} · <span className={`status-badge status-${client.status}`}>{client.status}</span>
            {client.startDate ? ` · since ${formatShortDate(client.startDate)}` : ""}
          </p>
        </div>
        <Link href={`/admin/orders?client=${client.id}`} className="btn btn-sm btn-outline"><ShoppingBag size={15} /> New order for {client.name.split(" ")[0]}</Link>
      </div>

      <div className="mini-stats">
        <div className="mini-stat"><span>Sessions logged</span><strong>{sessions}</strong></div>
        <div className="mini-stat">
          <span>Weight</span>
          <strong>
            {weights.length === 0
              ? "—"
              : weights.length === 1
                ? `${weights[0].weightLbs} lbs`
                : `${weights[weights.length - 1].weightLbs} lbs (${(weights[weights.length - 1].weightLbs! - weights[0].weightLbs!) > 0 ? "+" : ""}${(weights[weights.length - 1].weightLbs! - weights[0].weightLbs!).toFixed(1)})`}
          </strong>
        </div>
        <div className="mini-stat"><span>Paid orders</span><strong>{money(spent, "$0")}</strong></div>
      </div>

      <div className="detail-grid">
        <div style={{ display: "grid", gap: 20 }}>
          <form className="admin-card" onSubmit={addLog}>
            <h2 className="admin-form-title">Add to the client log</h2>
            <div className="form-row-3">
              <div className="field">
                <label>Type</label>
                <select value={log.type} onChange={(e) => setLog({ ...log, type: e.target.value })}>
                  {LOG_TYPES.map(([k, text]) => <option key={k} value={k}>{text}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Date</label>
                <input type="date" value={log.loggedAt} onChange={(e) => setLog({ ...log, loggedAt: e.target.value })} />
              </div>
              <div className="field">
                <label>Weight (lbs, optional)</label>
                <input type="number" step="0.1" min="0" value={log.weightLbs} onChange={(e) => setLog({ ...log, weightLbs: e.target.value })} />
              </div>
            </div>
            <div className="field">
              <label>Title *</label>
              <input required value={log.title} onChange={(e) => setLog({ ...log, title: e.target.value })} placeholder="Leg day: squats 3×8 at 185" />
            </div>
            <div className="field">
              <label>Details</label>
              <textarea style={{ height: 80 }} value={log.details} onChange={(e) => setLog({ ...log, details: e.target.value })} placeholder="How it went, what to change next time" />
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-sm">Add entry</button>
              {logError && <span className="form-error">{logError}</span>}
            </div>
          </form>

          <section className="admin-card">
            <div className="admin-toolbar">
              <h2 className="admin-form-title" style={{ margin: 0 }}>Client log</h2>
              <select className="inline-select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                <option value="ALL">All entries</option>
                {LOG_TYPES.map(([k, text]) => <option key={k} value={k}>{text}</option>)}
              </select>
            </div>
            {shownLogs.length === 0 ? (
              <p className="empty-note">Nothing logged yet.</p>
            ) : (
              <div className="timeline">
                {shownLogs.map((l) => {
                  const Icon = ICONS[l.type] ?? NotebookPen;
                  return (
                    <div className="timeline-item" key={l.id}>
                      <span className="timeline-ico"><Icon size={18} /></span>
                      <div>
                        <strong>{l.title}</strong>
                        <span className="muted">
                          {label(l.type)} · {formatShortDate(l.loggedAt)}
                          {l.weightLbs != null ? ` · ${l.weightLbs} lbs` : ""}
                        </span>
                        {l.details && <p>{l.details}</p>}
                      </div>
                      <button type="button" className="icon-btn danger" title="Delete entry" onClick={() => removeLog(l.id)}><Trash2 size={15} /></button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <div style={{ display: "grid", gap: 20 }}>
          <form className="admin-card" onSubmit={saveInfo}>
            <h2 className="admin-form-title">Details</h2>
            <div className="field"><label>Name</label><input required value={info.name} onChange={(e) => setInfo({ ...info, name: e.target.value })} /></div>
            <div className="field"><label>Email</label><input type="email" value={info.email} onChange={(e) => setInfo({ ...info, email: e.target.value })} /></div>
            <div className="field"><label>Phone</label><input value={info.phone} onChange={(e) => setInfo({ ...info, phone: e.target.value })} /></div>
            <div className="field">
              <label>Programme</label>
              <input list="programs-d" value={info.program} onChange={(e) => setInfo({ ...info, program: e.target.value })} />
              <datalist id="programs-d">{PROGRAMS.map((p) => <option key={p} value={p} />)}</datalist>
            </div>
            <div className="form-row">
              <div className="field">
                <label>Status</label>
                <select value={info.status} onChange={(e) => setInfo({ ...info, status: e.target.value })}>
                  {["LEAD", "ACTIVE", "PAUSED", "PAST"].map((s) => <option key={s} value={s}>{label(s)}</option>)}
                </select>
              </div>
              <div className="field"><label>Start date</label><input type="date" value={info.startDate} onChange={(e) => setInfo({ ...info, startDate: e.target.value })} /></div>
            </div>
            <div className="field"><label>Goals</label><textarea style={{ height: 70 }} value={info.goals} onChange={(e) => setInfo({ ...info, goals: e.target.value })} /></div>
            <div className="field"><label>Private notes</label><textarea style={{ height: 70 }} value={info.notes} onChange={(e) => setInfo({ ...info, notes: e.target.value })} /></div>
            <div className="form-actions">
              <button type="submit" className="btn btn-sm">Save details</button>
              {infoMsg && <span className={infoMsg === "Saved." ? "muted" : "form-error"}>{infoMsg}</span>}
            </div>
          </form>

          <section className="admin-card">
            <h2 className="admin-form-title">Orders</h2>
            {client.orders.length === 0 ? (
              <p className="empty-note">No orders yet.</p>
            ) : (
              client.orders.map((o) => (
                <Link key={o.id} href="/admin/orders" style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "10px 0", borderBottom: "1px solid #F0F2F5" }}>
                  <div>
                    <strong>{o.number}</strong>
                    <div className="muted">{o.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <strong>{money(o.totalCents)}</strong>
                    <div><span className={`status-badge status-${o.status}`}>{o.status}</span></div>
                  </div>
                </Link>
              ))
            )}
          </section>

          <section className="admin-card">
            <h2 className="admin-form-title">From the website</h2>
            {!client.email ? (
              <p className="empty-note">Add an email to see their inquiries and requests.</p>
            ) : websiteActivity.length === 0 ? (
              <p className="empty-note">Nothing sent from {client.email}.</p>
            ) : (
              websiteActivity.map((a) => (
                <Link key={a.id} href={a.href} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "10px 0", borderBottom: "1px solid #F0F2F5" }}>
                  <div>
                    {a.text}
                    <div className="muted"><CalendarCheck size={12} /> {formatShortDate(a.date)}</div>
                  </div>
                  <span className={`status-badge status-${a.status}`}>{a.status}</span>
                </Link>
              ))
            )}
          </section>

          <button type="button" onClick={removeClient} className="muted" style={{ color: "var(--red)", textAlign: "left" }}>
            Delete this client
          </button>
        </div>
      </div>
    </div>
  );
}
