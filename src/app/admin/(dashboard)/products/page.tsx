"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { ExternalLink, Images, Loader2, Pencil, Plus, SlidersHorizontal, Tag, Trash2, Eye, FileText } from "lucide-react";
import { api, centsToInput, money } from "@/components/admin/admin-ui";
import ProductImagesField from "@/components/admin/ProductImagesField";

function Section({ n, icon, title, hint, children }: { n: number; icon: ReactNode; title: string; hint: string; children: ReactNode }) {
  return (
    <section className="pf-section">
      <header className="pf-head">
        <span className="pf-num">{n}</span>
        <div>
          <h3>
            {icon} {title}
          </h3>
          <p>{hint}</p>
        </div>
      </header>
      <div className="pf-body">{children}</div>
    </section>
  );
}

function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint: string }) {
  return (
    <label className="pf-switch">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="pf-track" aria-hidden="true" />
      <span className="pf-switch-text">
        <strong>{label}</strong>
        <span>{hint}</span>
      </span>
    </label>
  );
}

interface ProductRow {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  category: string;
  subtitle: string | null;
  description: string;
  priceCents: number | null;
  priceLabel: string;
  priceNote: string | null;
  costCents: number | null;
  imageUrl: string;
  stockQuantity: number;
  lowStockThreshold: number;
  featured: boolean;
  published: boolean;
  trackStock: boolean;
  galleryJson: string | null;
  bannerUrl: string | null;
  specsJson: string | null;
  optionsJson: string | null;
}

/* ---------- Plain-text editors for photos, specs and options ---------- */

function parseList<T>(json: string | null): T[] {
  if (!json) return [];
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/* One option per line: "Colour: Red, Green, Black +150" (+150 adds $150) */
function optionsToText(json: string | null) {
  return parseList<{ name: string; values: { label: string; extraCents: number }[] }>(json)
    .map((o) => `${o.name}: ${o.values.map((v) => (v.extraCents ? `${v.label} +${v.extraCents / 100}` : v.label)).join(", ")}`)
    .join("\n");
}
function textToOptions(text: string) {
  const options = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const i = line.indexOf(":");
      if (i < 1) return null;
      const name = line.slice(0, i).trim();
      const values = line
        .slice(i + 1)
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean)
        .map((v) => {
          const m = v.match(/^(.*?)\s*\+\s*\$?(\d+(?:\.\d{1,2})?)$/);
          return m ? { label: m[1].trim(), extraCents: Math.round(parseFloat(m[2]) * 100) } : { label: v, extraCents: 0 };
        })
        .filter((v) => v.label);
      return values.length ? { name, values } : null;
    })
    .filter(Boolean);
  return options.length ? JSON.stringify(options) : null;
}

/* One spec per line: "Weight: 120 lbs"; add "(to confirm)" to mark it unconfirmed */
function specsToText(json: string | null) {
  return parseList<{ label: string; value: string; confirmed?: boolean }>(json)
    .map((s) => `${s.label}: ${s.value}${s.confirmed === false ? " (to confirm)" : ""}`)
    .join("\n");
}
function textToSpecs(text: string) {
  const specs = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const i = line.indexOf(":");
      if (i < 1) return null;
      let value = line.slice(i + 1).trim();
      const unconfirmed = /\(to confirm\)$/i.test(value);
      if (unconfirmed) value = value.replace(/\s*\(to confirm\)$/i, "");
      return value ? { label: line.slice(0, i).trim(), value, confirmed: !unconfirmed } : null;
    })
    .filter(Boolean);
  return specs.length ? JSON.stringify(specs) : null;
}


const EMPTY = {
  name: "",
  sku: "",
  category: "Weight machines",
  subtitle: "",
  description: "",
  priceDollars: "",
  priceLabel: "Price",
  priceNote: "",
  costDollars: "",
  stockQuantity: "0",
  lowStockThreshold: "2",
  featured: false,
  published: true,
  trackStock: true,
  images: [] as string[],
  banner: "",
  specs: "",
  options: "",
};

export default function AdminProductsPage() {
  const [rows, setRows] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await api<ProductRow[]>("/api/admin/products");
    if (res.ok) setRows(res.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function set<K extends keyof typeof EMPTY>(key: K, value: (typeof EMPTY)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function startNew() {
    setForm(EMPTY);
    setError(null);
    setEditing("new");
    scrollToForm();
  }

  const formRef = useRef<HTMLFormElement>(null);
  function scrollToForm() {
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
  }

  function startEdit(p: ProductRow) {
    scrollToForm();
    setForm({
      name: p.name,
      sku: p.sku ?? "",
      category: p.category,
      subtitle: p.subtitle ?? "",
      description: p.description,
      priceDollars: centsToInput(p.priceCents),
      priceLabel: p.priceLabel,
      priceNote: p.priceNote ?? "",
      costDollars: centsToInput(p.costCents),
      stockQuantity: String(p.stockQuantity),
      lowStockThreshold: String(p.lowStockThreshold),
      featured: p.featured,
      published: p.published,
      trackStock: p.trackStock,
      images: [p.imageUrl, ...parseList<string>(p.galleryJson).filter((u) => u && u !== p.imageUrl)].filter(Boolean),
      banner: p.bannerUrl ?? "",
      specs: specsToText(p.specsJson),
      options: optionsToText(p.optionsJson),
    });
    setError(null);
    setEditing(p.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    if (form.images.length === 0) {
      setSaving(false);
      return setError("Add at least one product photo.");
    }
    const { images, banner, specs, options, ...rest } = form;
    const body = {
      ...rest,
      imageUrl: images[0],
      bannerUrl: banner || null,
      priceDollars: form.priceDollars === "" ? null : form.priceDollars,
      costDollars: form.costDollars === "" ? null : form.costDollars,
      galleryJson: images.length > 1 ? JSON.stringify(images.slice(1)) : null,
      specsJson: textToSpecs(specs),
      optionsJson: textToOptions(options),
    };
    const res =
      editing === "new"
        ? await api("/api/admin/products", "POST", body)
        : await api(`/api/admin/products/${editing}`, "PATCH", body);
    setSaving(false);
    if (!res.ok) return setError(res.error);
    setEditing(null);
    load();
  }

  async function remove(p: ProductRow) {
    if (!confirm(`Delete "${p.name}"? Its stock history goes with it. Past orders keep the product's name.`)) return;
    const res = await api(`/api/admin/products/${p.id}`, "DELETE");
    if (!res.ok) alert(res.error);
    load();
  }

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Products</h1>
          <p>Equipment and products you sell. Stock is counted on the Inventory page.</p>
        </div>
        <button type="button" className="btn btn-sm" onClick={() => (editing ? setEditing(null) : startNew())}>
          <Plus size={15} /> {editing ? "Cancel" : "Add product"}
        </button>
      </div>

      {editing && (
        <form ref={formRef} className="admin-card pf" onSubmit={save} style={{ marginBottom: 20 }}>
          <div className="pf-top">
            <div>
              <h2 className="admin-form-title" style={{ margin: 0 }}>{editing === "new" ? "New product" : `Edit ${form.name || "product"}`}</h2>
              <p className="muted">Fields marked * are required. Changes show on the website as soon as you save.</p>
            </div>
            {editing !== "new" && rows.find((r) => r.id === editing) && (
              <a className="btn btn-sm btn-outline" href={`/shop/${rows.find((r) => r.id === editing)!.slug}`} target="_blank" rel="noreferrer">
                <ExternalLink size={14} /> View on website
              </a>
            )}
          </div>

          <Section n={1} icon={<FileText size={16} />} title="Product details" hint="What customers read on the shop and the product page.">
            <div className="form-row-3">
              <div className="field">
                <label>Product name *</label>
                <input required value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Power Press Machine" />
              </div>
              <div className="field">
                <label>Category</label>
                <input value={form.category} onChange={(e) => set("category", e.target.value)} placeholder="Weight machines" />
              </div>
              <div className="field">
                <label>SKU (your stock code)</label>
                <input value={form.sku} onChange={(e) => set("sku", e.target.value)} placeholder="PPM-001" />
              </div>
            </div>
            <div className="field">
              <label>Short line under the name</label>
              <input value={form.subtitle} onChange={(e) => set("subtitle", e.target.value)} placeholder="One sentence that sells it" maxLength={200} />
            </div>
            <div className="field">
              <label>Description *</label>
              <textarea required style={{ height: 120 }} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Leave a blank line between paragraphs." />
            </div>
          </Section>

          <Section n={2} icon={<Images size={16} />} title="Photos" hint="A main photo, 3 or more extra angles, and an optional wide banner.">
            <ProductImagesField
              images={form.images}
              banner={form.banner}
              onImages={(images) => set("images", images)}
              onBanner={(url) => set("banner", url)}
            />
          </Section>

          <Section n={3} icon={<Tag size={16} />} title="Price and stock" hint="Leave the price blank to show “Price on request” with a quote button.">
            <div className="form-row-4">
              <div className="field">
                <label>Selling price (USD)</label>
                <div className="pf-money"><span>$</span><input type="number" step="0.01" min="0" value={form.priceDollars} onChange={(e) => set("priceDollars", e.target.value)} placeholder="Blank = quote" /></div>
              </div>
              <div className="field">
                <label>Cost to you per unit</label>
                <div className="pf-money"><span>$</span><input type="number" step="0.01" min="0" value={form.costDollars} onChange={(e) => set("costDollars", e.target.value)} placeholder="Only you see this" /></div>
              </div>
              <div className="field">
                <label>{editing === "new" ? "Opening stock" : "Stock (change on Inventory)"}</label>
                <input type="number" min="0" disabled={editing !== "new" || !form.trackStock} value={form.stockQuantity} onChange={(e) => set("stockQuantity", e.target.value)} />
              </div>
              <div className="field">
                <label>Low stock warning at</label>
                <input type="number" min="0" disabled={!form.trackStock} value={form.lowStockThreshold} onChange={(e) => set("lowStockThreshold", e.target.value)} />
              </div>
            </div>
            <div className="form-row">
              <div className="field">
                <label>Price label</label>
                <input value={form.priceLabel} onChange={(e) => set("priceLabel", e.target.value)} placeholder="Price" />
              </div>
              <div className="field">
                <label>Price note</label>
                <input value={form.priceNote} onChange={(e) => set("priceNote", e.target.value)} placeholder="Delivery and setup quoted separately" />
              </div>
            </div>
            <Switch
              checked={!form.trackStock}
              onChange={(v) => set("trackStock", !v)}
              label="Made to order"
              hint="Always available to order. Stock isn't counted."
            />
          </Section>

          <Section n={4} icon={<SlidersHorizontal size={16} />} title="Options and specifications" hint="Choices customers pick, and the facts shown under “About this product”.">
            <div className="form-row">
              <div className="field">
                <label>Options customers choose <span className="muted">(one per line)</span></label>
                <textarea className="pf-mono" style={{ height: 110 }} value={form.options} onChange={(e) => set("options", e.target.value)} placeholder={"Colour: Red, Green, Black\nSize: Standard, Large +150"} />
                <span className="muted" style={{ fontSize: 12.5 }}>Name, a colon, then the choices. Add +150 after a choice to charge $150 more for it.</span>
              </div>
              <div className="field">
                <label>Specifications <span className="muted">(one per line)</span></label>
                <textarea className="pf-mono" style={{ height: 110 }} value={form.specs} onChange={(e) => set("specs", e.target.value)} placeholder={"Weight: 120 lbs\nDimensions: 60 x 40 x 70 in (to confirm)"} />
                <span className="muted" style={{ fontSize: 12.5 }}>Label, a colon, then the value. End with (to confirm) and the website marks it with an asterisk.</span>
              </div>
            </div>
          </Section>

          <Section n={5} icon={<Eye size={16} />} title="Visibility" hint="Where this product appears on the website.">
            <div className="pf-switches">
              <Switch checked={form.published} onChange={(v) => set("published", v)} label="Show in the shop" hint="Turn off to hide it while you work on it." />
              <Switch checked={form.featured} onChange={(v) => set("featured", v)} label="Featured" hint="Shown first, with a Featured label." />
            </div>
          </Section>

          <div className="pf-actions">
            {error ? <span className="form-error">{error}</span> : <span className="muted">{form.images.length} {form.images.length === 1 ? "photo" : "photos"}{form.banner ? " · banner" : ""}</span>}
            <div className="pf-actions-btns">
              <button type="button" className="btn btn-sm btn-outline" onClick={() => setEditing(null)} disabled={saving}>Cancel</button>
              <button type="submit" className="btn btn-sm" disabled={saving}>
                {saving ? <><Loader2 size={15} className="spin" /> Saving...</> : editing === "new" ? "Create product" : "Save changes"}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="admin-card">
        {loading ? (
          <p className="empty-note">Loading products...</p>
        ) : rows.length === 0 ? (
          <p className="empty-note">No products yet. Add your first one.</p>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Shop</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => {
                  const stock = !p.trackStock ? "LIVE" : p.stockQuantity <= 0 ? "OUT" : p.stockQuantity <= p.lowStockThreshold ? "LOW" : "IN_STOCK";
                  return (
                    <tr key={p.id}>
                      <td style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <img src={p.imageUrl} alt="" className="pf-row-img" />
                        <div>
                          <strong>{p.name}</strong>
                          <div className="muted">{(() => { const n = 1 + parseList<string>(p.galleryJson).length; return `${n} ${n === 1 ? "photo" : "photos"} · `; })()}{p.sku ? `SKU ${p.sku} · ` : ""}<a href={`/shop/${p.slug}`} target="_blank" rel="noreferrer">/shop/{p.slug}</a></div>
                        </div>
                      </td>
                      <td>{p.category}</td>
                      <td><strong>{money(p.priceCents, "Call for quote")}</strong></td>
                      <td>
                        <Link href="/admin/inventory" className={`status-badge status-${stock}`}>
                          {!p.trackStock ? "Made to order" : <>{p.stockQuantity} {stock === "OUT" ? "· OUT" : stock === "LOW" ? "· LOW" : "in stock"}</>}
                        </Link>
                      </td>
                      <td><span className={`status-badge status-${p.published ? "LIVE" : "HIDDEN"}`}>{p.published ? "LIVE" : "HIDDEN"}</span></td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <button type="button" className="icon-btn" title="Edit" onClick={() => startEdit(p)}><Pencil size={16} /></button>
                        <button type="button" className="icon-btn danger" title="Delete" onClick={() => remove(p)}><Trash2 size={16} /></button>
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
