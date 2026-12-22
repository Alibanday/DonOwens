"use client";

import { useRef, useState, type DragEvent } from "react";
import { ArrowLeft, ArrowRight, GripVertical, ImagePlus, Link2, Loader2, Star, Trash2, Upload } from "lucide-react";

/*
 * Photos for one product: the first photo is the main one (shop card and product page),
 * the rest form the gallery. The banner is a separate wide photo across the product page.
 * Photos can be uploaded from the computer or added by link.
 */

export const MAX_PHOTOS = 10;
export const SUGGESTED_PHOTOS = 4;

async function uploadFiles(files: File[]): Promise<{ urls: string[] } | { error: string }> {
  const body = new FormData();
  files.forEach((f) => body.append("files", f));
  try {
    const res = await fetch("/api/admin/uploads", { method: "POST", body });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.ok) return { error: json.error || "Upload failed. Please try again." };
    return { urls: json.data.urls as string[] };
  } catch {
    return { error: "Upload failed. Check your connection and try again." };
  }
}

function isImageLink(value: string) {
  return /^https?:\/\/\S+$/i.test(value) || /^\/[\w\-./]+$/.test(value);
}

function DropArea({
  label,
  hint,
  multiple,
  busy,
  wide,
  onFiles,
}: {
  label: string;
  hint: string;
  multiple: boolean;
  busy: boolean;
  wide?: boolean;
  onFiles: (files: File[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  function drop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/"));
    if (files.length) onFiles(multiple ? files : files.slice(0, 1));
  }
  return (
    <button
      type="button"
      className={`img-drop${over ? " over" : ""}${wide ? " wide" : ""}`}
      onClick={() => input.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
      disabled={busy}
    >
      {busy ? <Loader2 size={22} className="spin" /> : <Upload size={22} />}
      <strong>{busy ? "Uploading..." : label}</strong>
      <span>{hint}</span>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        multiple={multiple}
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (files.length) onFiles(files);
        }}
      />
    </button>
  );
}

function LinkAdder({ placeholder, onAdd }: { placeholder: string; onAdd: (url: string) => string | null }) {
  const [value, setValue] = useState("");
  const [err, setErr] = useState<string | null>(null);
  function add() {
    const url = value.trim();
    if (!url) return;
    if (!isImageLink(url)) return setErr("Paste a full link starting with https://, or a site path like /images/photo.jpg");
    const problem = onAdd(url);
    if (problem) return setErr(problem);
    setValue("");
    setErr(null);
  }
  return (
    <div className="img-link">
      <div className="img-link-row">
        <Link2 size={16} />
        <input
          value={value}
          placeholder={placeholder}
          onChange={(e) => {
            setValue(e.target.value);
            setErr(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <button type="button" className="btn btn-sm btn-outline" onClick={add}>
          Add link
        </button>
      </div>
      {err && <span className="form-error">{err}</span>}
    </div>
  );
}

export default function ProductImagesField({
  images,
  banner,
  onImages,
  onBanner,
}: {
  images: string[];
  banner: string;
  onImages: (images: string[]) => void;
  onBanner: (url: string) => void;
}) {
  const [busy, setBusy] = useState<"photos" | "banner" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const room = MAX_PHOTOS - images.length;
  // Uploads finish later: add to the list as it is then, not as it was when the upload started
  const latest = useRef(images);
  latest.current = images;
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);

  async function addPhotos(files: File[]) {
    setError(null);
    if (room <= 0) return setError(`A product can have up to ${MAX_PHOTOS} photos. Remove one to add another.`);
    const picked = files.slice(0, room);
    setBusy("photos");
    const res = await uploadFiles(picked);
    setBusy(null);
    if ("error" in res) return setError(res.error);
    onImages([...latest.current, ...res.urls].slice(0, MAX_PHOTOS));
    if (files.length > picked.length) setError(`Only ${picked.length} added: a product can have up to ${MAX_PHOTOS} photos.`);
  }

  async function addBanner(files: File[]) {
    setError(null);
    setBusy("banner");
    const res = await uploadFiles(files.slice(0, 1));
    setBusy(null);
    if ("error" in res) return setError(res.error);
    onBanner(res.urls[0]);
  }

  function move(i: number, to: number) {
    if (to < 0 || to >= images.length) return;
    const next = [...images];
    const [item] = next.splice(i, 1);
    next.splice(to, 0, item);
    onImages(next);
  }

  return (
    <div className="img-field">
      <div className="img-field-head">
        <div>
          <label>Product photos *</label>
          <p className="muted">
            The first photo is the main one, on the shop and at the top of the product page. Add {SUGGESTED_PHOTOS - 1} or more from
            other angles, and drag photos to change their order. Square photos on a plain white background look best.
          </p>
        </div>
        <span className={`img-count${images.length < SUGGESTED_PHOTOS ? " low" : ""}`}>
          {images.length} / {MAX_PHOTOS}
        </span>
      </div>

      <div className="img-grid">
        {images.map((src, i) => (
          <figure
            key={`${src}-${i}`}
            className={`img-tile${i === 0 ? " main" : ""}${dragFrom === i ? " dragging" : ""}${dragOver === i && dragFrom !== i ? " drop-here" : ""}`}
            draggable
            onDragStart={(e) => {
              setDragFrom(i);
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", String(i));
            }}
            onDragOver={(e) => {
              if (dragFrom === null) return;
              e.preventDefault();
              setDragOver(i);
            }}
            onDragLeave={() => setDragOver((v) => (v === i ? null : v))}
            onDrop={(e) => {
              if (dragFrom === null) return;
              e.preventDefault();
              e.stopPropagation();
              move(dragFrom, i);
              setDragFrom(null);
              setDragOver(null);
            }}
            onDragEnd={() => {
              setDragFrom(null);
              setDragOver(null);
            }}
          >
            <span className="img-grip" aria-hidden="true"><GripVertical size={14} /></span>
            <img src={src} alt="" draggable={false} />
            {i === 0 ? (
              <span className="img-badge">
                <Star size={12} /> Main photo
              </span>
            ) : (
              <span className="img-num">{i + 1}</span>
            )}
            <div className="img-actions">
              <button type="button" title="Move left" onClick={() => move(i, i - 1)} disabled={i === 0}>
                <ArrowLeft size={15} />
              </button>
              {i !== 0 && (
                <button type="button" title="Make this the main photo" onClick={() => move(i, 0)}>
                  <Star size={15} />
                </button>
              )}
              <button type="button" title="Move right" onClick={() => move(i, i + 1)} disabled={i === images.length - 1}>
                <ArrowRight size={15} />
              </button>
              <button type="button" title="Remove photo" className="danger" onClick={() => onImages(images.filter((_, n) => n !== i))}>
                <Trash2 size={15} />
              </button>
            </div>
          </figure>
        ))}
        {room > 0 && (
          <DropArea
            label={images.length ? "Add more photos" : "Upload photos"}
            hint="Click or drag images here. JPG, PNG or WebP, up to 8 MB each"
            multiple
            busy={busy === "photos"}
            onFiles={addPhotos}
          />
        )}
      </div>
      {images.length > 0 && images.length < SUGGESTED_PHOTOS && (
        <p className="img-nudge">
          <ImagePlus size={15} /> Add {SUGGESTED_PHOTOS - images.length} more {SUGGESTED_PHOTOS - images.length === 1 ? "photo" : "photos"} so this product
          has a full gallery like the others.
        </p>
      )}
      {room > 0 && (
        <LinkAdder
          placeholder="Or paste an image link"
          onAdd={(url) => {
            if (images.includes(url)) return "That photo is already added.";
            onImages([...images, url]);
            return null;
          }}
        />
      )}

      <div className="img-field-head" style={{ marginTop: 22 }}>
        <div>
          <label>Banner photo</label>
          <p className="muted">A wide photo shown across the product page, such as the product in a gym. Landscape works best (about 2400 × 1000).</p>
        </div>
      </div>
      {banner ? (
        <figure className="img-banner">
          <img src={banner} alt="" />
          <div className="img-actions">
            <button type="button" title="Remove banner" className="danger" onClick={() => onBanner("")}>
              <Trash2 size={15} />
            </button>
          </div>
        </figure>
      ) : (
        <DropArea
          label="Upload a banner"
          hint="Click or drag one wide image here"
          multiple={false}
          wide
          busy={busy === "banner"}
          onFiles={addBanner}
        />
      )}
      {!banner && (
        <LinkAdder
          placeholder="Or paste a banner image link"
          onAdd={(url) => {
            onBanner(url);
            return null;
          }}
        />
      )}

      {error && <p className="form-error" style={{ marginTop: 10 }}>{error}</p>}
    </div>
  );
}
