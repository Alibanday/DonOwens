"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";

interface FaqRow {
  id: string;
  question: string;
  answer: string;
  category: string;
  sortOrder: number;
  published: boolean;
}

export default function AdminFaqsPage() {
  const [rows, setRows] = useState<FaqRow[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [category, setCategory] = useState("GENERAL");
  const [sortOrder, setSortOrder] = useState("0");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/faqs");
    const json = await res.json();
    if (json.ok) setRows(json.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function create(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/faqs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question,
        answer,
        category,
        sortOrder: Number(sortOrder) || 0,
        published: true,
      }),
    });
    if (res.ok) {
      setQuestion("");
      setAnswer("");
      setSortOrder("0");
      setShowForm(false);
      load();
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this FAQ item?")) return;
    await fetch(`/api/admin/faqs/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>FAQs</h1>
          <p>Update frequently asked questions displayed on the home page.</p>
        </div>
        <button type="button" className="btn btn-sm" onClick={() => setShowForm((v) => !v)}>
          <Plus size={15} /> {showForm ? "Cancel" : "Add FAQ"}
        </button>
      </div>

      {showForm && (
        <form className="admin-card" onSubmit={create} style={{ marginBottom: 20 }}>
          <div className="field">
            <label>Question *</label>
            <input required value={question} onChange={(e) => setQuestion(e.target.value)} />
          </div>
          <div className="field">
            <label>Answer *</label>
            <textarea required style={{ height: 96 }} value={answer} onChange={(e) => setAnswer(e.target.value)} />
          </div>
          <div className="form-row">
            <div className="field">
              <label>Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="GENERAL">GENERAL</option>
                <option value="ONE_ON_ONE">ONE_ON_ONE</option>
                <option value="GYM_COACHING">GYM_COACHING</option>
              </select>
            </div>
            <div className="field">
              <label>Sort order</label>
              <input type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
            </div>
          </div>
          <button type="submit" className="btn btn-sm">Save FAQ</button>
        </form>
      )}

      <div className="admin-card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Question</th>
                <th>Answer</th>
                <th>Order</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.question}</strong></td>
                  <td style={{ maxWidth: 460, fontSize: 13.5 }}>{r.answer}</td>
                  <td>{r.sortOrder}</td>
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
