"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, KeyRound, Save } from "lucide-react";

interface SettingsData {
  businessName: string;
  tagline: string;
  phone: string;
  phoneHref: string;
  email: string;
  streetAddress: string;
  city: string;
  state: string;
  postalCode: string;
  mapQuery: string;
  yearsExperience: number;
  monthlyClientLimit: number;
  activeClientsCount: number;
}

export default function AdminSettingsPage() {
  const [form, setForm] = useState<SettingsData | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwStatus, setPwStatus] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) setForm(json.data);
      });
  }, []);

  async function saveSettings(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setStatus(null);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok || !json.ok) {
      setStatus({ kind: "error", text: json.error || "Could not update settings." });
      return;
    }
    setForm(json.data);
    setStatus({ kind: "success", text: "Site settings updated live across the website!" });
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    setPwStatus(null);
    const res = await fetch("/api/auth/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      setPwStatus({ kind: "error", text: json.error || "Could not change password." });
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setPwStatus({ kind: "success", text: "Password updated successfully." });
  }

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Settings & Security</h1>
          <p>Update contact info, location, monthly client capacity and your admin password.</p>
        </div>
      </div>

      {form ? (
        <form className="admin-card" onSubmit={saveSettings} style={{ marginBottom: 24, maxWidth: 880 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 18 }}>Business Information</h2>
          <div className="form-row">
            <div className="field">
              <label>Business name</label>
              <input value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} />
            </div>
            <div className="field">
              <label>Contact email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          </div>

          <div className="field">
            <label>Tagline</label>
            <input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
          </div>

          <div className="form-row">
            <div className="field">
              <label>Displayed phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="field">
              <label>Phone link (tel:)</label>
              <input value={form.phoneHref} onChange={(e) => setForm({ ...form, phoneHref: e.target.value })} />
            </div>
          </div>

          <div className="field">
            <label>Street address</label>
            <input value={form.streetAddress} onChange={(e) => setForm({ ...form, streetAddress: e.target.value })} />
          </div>

          <div className="form-row">
            <div className="field">
              <label>City</label>
              <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div className="field">
              <label>State / Postal code</label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
                <input value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} />
              </div>
            </div>
          </div>

          <div className="field">
            <label>Google Maps query</label>
            <input value={form.mapQuery} onChange={(e) => setForm({ ...form, mapQuery: e.target.value })} />
          </div>

          <div className="form-row">
            <div className="field">
              <label>Years experience</label>
              <input type="number" value={form.yearsExperience} onChange={(e) => setForm({ ...form, yearsExperience: Number(e.target.value) })} />
            </div>
            <div className="field">
              <label>Monthly limit / Active clients</label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <input type="number" value={form.monthlyClientLimit} onChange={(e) => setForm({ ...form, monthlyClientLimit: Number(e.target.value) })} />
                <input type="number" value={form.activeClientsCount} onChange={(e) => setForm({ ...form, activeClientsCount: Number(e.target.value) })} />
              </div>
            </div>
          </div>

          <button type="submit" className="btn btn-sm" disabled={saving}>
            <Save size={15} /> {saving ? "Saving..." : "Save settings"}
          </button>

          {status && (
            <div className={`form-alert ${status.kind}`}>
              {status.kind === "success" ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
              <span>{status.text}</span>
            </div>
          )}
        </form>
      ) : (
        <p style={{ color: "var(--steel)", marginBottom: 24 }}>Loading settings...</p>
      )}

      <form className="admin-card" onSubmit={changePassword} style={{ maxWidth: 540 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Change Admin Password</h2>
        <div className="field">
          <label>Current password</label>
          <input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
        </div>
        <div className="field">
          <label>New password (min 10 characters)</label>
          <input type="password" required minLength={10} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
        </div>
        <button type="submit" className="btn btn-dark btn-sm">
          <KeyRound size={15} /> Update password
        </button>
        {pwStatus && (
          <div className={`form-alert ${pwStatus.kind}`}>
            {pwStatus.kind === "success" ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
            <span>{pwStatus.text}</span>
          </div>
        )}
      </form>
    </div>
  );
}
