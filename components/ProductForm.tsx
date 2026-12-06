"use client";
import { useState } from "react";

const CATS = ["Bracelets", "Rings", "Necklaces", "Earrings", "Watches", "Wallets", "Belts", "Bags", "Glasses", "Miscellaneous", "Combos"];
const TAGS = ["", "Bestseller", "New", "Limited"];
const AUDIENCES = [
  { value: "Men", label: "For: Men" },
  { value: "Women", label: "For: Women" },
  { value: "Both", label: "For: Both (Men + Women)" },
];

function coerceAudience(v: unknown): string {
  if (v === "Men" || v === "Women") return String(v);
  return "Both";
}

export default function ProductForm({
  initial,
  onSaved,
  onCancel,
}: {
  initial?: any;
  onSaved: (p: any) => void;
  onCancel: () => void;
}) {
  const [f, setF] = useState({
    name: String(initial?.name || ""),
    category: String(initial?.category || "Bracelets"),
    price: String(initial?.price ?? ""),
    mrp: String(initial?.mrp ?? ""),
    stock: String(initial?.stock ?? "50"),
    brand: String(initial?.brand || "ZEVNUE"),
    audience: coerceAudience(initial?.audience),
    tag: String(initial?.tag || ""),
    description: String(initial?.description || ""),
    images: Array.isArray(initial?.images) ? (initial.images as string[]).join(", ") : "",
  });
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }));

  const imgList = f.images.split(",").map((s: string) => s.trim()).filter(Boolean);

  const pickFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setErr("");
    const done: string[] = [];
    for (const file of Array.from(files).slice(0, 5)) {
      const fd = new FormData();
      fd.append("file", file);
      try {
        const r = await fetch("/api/upload", { method: "POST", body: fd }).then((x) => x.json());
        if (r.url) done.push(r.url);
        else setErr(r.error || "Upload failed");
      } catch {
        setErr("Upload failed. Try again.");
      }
    }
    if (done.length) set("images", [...imgList, ...done].join(", "));
    setUploading(false);
  };

  const removeImg = (url: string) => {
    set("images", imgList.filter((x: string) => x !== url).join(", "));
  };

  const save = async () => {
    setSaving(true);
    setErr("");
    const body = {
      ...f,
      price: Number(f.price),
      mrp: Number(f.mrp || f.price),
      stock: Number(f.stock),
      images: f.images.split(",").map((s: string) => s.trim()).filter(Boolean),
    };
    const url = initial ? `/api/products/${initial.slug}` : "/api/products";
    const r = await fetch(url, {
      method: initial ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).then((x) => x.json());
    setSaving(false);
    if (r.error) return setErr(r.error);
    onSaved(r);
  };

  const input = "border rounded-xl px-3 py-2 text-sm bg-transparent outline-none w-full";

  return (
    <div className="card-premium p-5 mt-3">
      <div className="font-bold text-sm mb-3">{initial ? `Edit: ${initial.name}` : "➕ New product"}</div>
      {err && <div className="text-sm text-red-500 font-semibold mb-2">{err}</div>}
      <div className="grid md:grid-cols-2 gap-3">
        <input className={input} placeholder="Product name *" value={f.name} onChange={(e) => set("name", e.target.value)} />
        <select className={input} value={f.category} onChange={(e) => set("category", e.target.value)}>
          {CATS.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select className={input} value={f.audience} onChange={(e) => set("audience", e.target.value)} title="Who is it for?">
          {AUDIENCES.map((a) => (
            <option key={a.value} value={a.value}>{a.label}</option>
          ))}
        </select>
        <input className={input} placeholder="Selling price ₹ *" type="number" value={f.price} onChange={(e) => set("price", e.target.value)} />
        <input className={input} placeholder="MRP ₹ (strike-through)" type="number" value={f.mrp} onChange={(e) => set("mrp", e.target.value)} />
        <input className={input} placeholder="Stock qty" type="number" value={f.stock} onChange={(e) => set("stock", e.target.value)} />
        <select className={input} value={f.tag} onChange={(e) => set("tag", e.target.value)}>
          {TAGS.map((t) => (
            <option key={t} value={t}>{t === "" ? "No badge" : t}</option>
          ))}
        </select>
        <textarea className={`${input} md:col-span-2`} placeholder="Description" rows={2} value={f.description} onChange={(e) => set("description", e.target.value)} />
        <div className="md:col-span-2">
          <label className="block rounded-xl border border-dashed px-4 py-4 text-sm text-center cursor-pointer opacity-80 hover:opacity-100">
            {uploading ? "⏳ Uploading photos..." : "📁 Click to upload photos from your computer (JPG/PNG/WEBP, max 4MB each)"}
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => pickFiles(e.target.files)} />
          </label>
          {imgList.length > 0 && (
            <div className="flex gap-2 flex-wrap mt-2">
              {imgList.map((u: string) => (
                <div key={u} className="relative">
                  <img src={u} alt="" className="w-16 h-16 rounded-lg object-cover border" />
                  <button onClick={() => removeImg(u)} aria-label="remove photo" className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500 text-white text-xs font-bold">✕</button>
                </div>
              ))}
            </div>
          )}
          <textarea className={`${input} mt-2`} placeholder="...or paste image links here, comma separated. First photo = main photo." rows={2} value={f.images} onChange={(e) => set("images", e.target.value)} />
        </div>
      </div>
      <div className="flex gap-2 mt-3">
        <button onClick={save} disabled={saving} className="btn-premium !py-2.5 disabled:opacity-50">
          {saving ? "Saving..." : initial ? "Save changes" : "Add product"}
        </button>
        <button onClick={onCancel} className="rounded-full border px-5 py-2.5 text-sm font-semibold">Cancel</button>
      </div>
    </div>
  );
}
