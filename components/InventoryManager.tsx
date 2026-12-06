"use client";
import { useMemo, useState } from "react";
import { stockLabel, stockStatus, clampQty, DEFAULT_LOW_STOCK_THRESHOLD } from "@/lib/inventory";

// Admin inventory manager. Stock quantity is the single source of truth:
// status badges are derived via lib/inventory.ts, never stored, so the admin
// cannot end up with "0 units but IN_STOCK".

type Row = {
  id: string;
  name: string;
  slug: string;
  sku?: string | null;
  images?: string[];
  price: number;
  category: string;
  stock: number;
  lowStockThreshold?: number;
  updatedAt?: string;
};

type Draft = { stock: string; threshold: string };

const FILTERS = [
  { key: "ALL", label: "All" },
  { key: "IN_STOCK", label: "In Stock" },
  { key: "LOW_STOCK", label: "Low Stock" },
  { key: "OUT_OF_STOCK", label: "Out of Stock" },
] as const;

function badgeClass(status: string) {
  if (status === "OUT_OF_STOCK") return "bg-neutral-200 text-neutral-700 dark:bg-white/10 dark:text-neutral-300";
  if (status === "LOW_STOCK") return "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300";
  return "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300";
}

export default function InventoryManager({
  products,
  onChange,
  onEdit,
  onDelete,
}: {
  products: Row[];
  onChange: (id: string, patch: Partial<Row>) => void;
  onEdit: (p: Row) => void;
  onDelete: (p: Row) => void;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("ALL");
  const [sort, setSort] = useState<"name" | "stock" | "updated">("name");
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [rowErr, setRowErr] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkOp, setBulkOp] = useState<"increment" | "decrement" | "set">("increment");
  const [bulkVal, setBulkVal] = useState("5");
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkMsg, setBulkMsg] = useState("");

  // ---- Dashboard summary, derived from the real rows ----
  const stats = useMemo(() => {
    let inStock = 0;
    let low = 0;
    let out = 0;
    let units = 0;
    for (const p of products) {
      const s = stockStatus(p.stock, p.lowStockThreshold);
      const n = clampQty(p.stock);
      units += n;
      if (s === "OUT_OF_STOCK") out++;
      else if (s === "LOW_STOCK") low++;
      else inStock++;
    }
    return { total: products.length, inStock, low, out, units };
  }, [products]);

  // ---- Search / filter / sort ----
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = products.filter((p) => {
      if (q) {
        const hay = `${p.name} ${p.sku ?? ""} ${p.slug}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filter === "ALL") return true;
      return stockStatus(p.stock, p.lowStockThreshold) === filter;
    });
    list = [...list];
    if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === "stock") list.sort((a, b) => clampQty(a.stock) - clampQty(b.stock));
    else list.sort((a, b) => new Date(b.updatedAt ?? 0).getTime() - new Date(a.updatedAt ?? 0).getTime());
    return list;
  }, [products, search, filter, sort]);

  const draftFor = (p: Row): Draft =>
    drafts[p.id] ?? {
      stock: String(clampQty(p.stock)),
      threshold: String(p.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD),
    };

  // Merge into the row's existing draft, seeding from the live product the
  // first time so an untouched field never resets to a placeholder value.
  const setDraft = (p: Row, patch: Partial<Draft>) =>
    setDrafts((all) => ({ ...all, [p.id]: { ...draftFor(p), ...patch } }));

  /** Persist one row's stock + threshold. Status follows automatically. */
  const saveRow = async (p: Row) => {
    const d = draftFor(p);
    const stock = clampQty(d.stock);
    const threshold = Math.max(0, Math.round(Number(d.threshold) || 0));
    setSavingId(p.id);
    setRowErr((e) => ({ ...e, [p.id]: "" }));
    try {
      const r = await fetch(`/api/products/${p.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stock, lowStockThreshold: threshold }),
      }).then((x) => x.json());
      if (r.error) {
        setRowErr((e) => ({ ...e, [p.id]: r.error }));
        return;
      }
      onChange(p.id, {
        stock,
        lowStockThreshold: threshold,
        updatedAt: r.updatedAt ?? new Date().toISOString(),
      });
      setDrafts((all) => {
        const next = { ...all };
        delete next[p.id];
        return next;
      });
    } catch {
      setRowErr((e) => ({ ...e, [p.id]: "Network error — try again" }));
    } finally {
      setSavingId(null);
    }
  };

  /** [-]/[+] steppers. They adjust the draft only; Save commits. */
  const bump = (p: Row, delta: number) => {
    const cur = clampQty(draftFor(p).stock);
    setDraft(p, { stock: String(clampQty(cur + delta)) });
  };

  /** Restock: prompt for an amount, add it to the live value, persist at once. */
  const restock = async (p: Row) => {
    const raw = window.prompt(`Add how many units to "${p.name}"?`, "25");
    if (raw === null) return;
    const add = clampQty(raw);
    if (!add) return;
    const next = clampQty(clampQty(p.stock) + add);
    setSavingId(p.id);
    try {
      const r = await fetch(`/api/products/${p.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stock: next }),
      }).then((x) => x.json());
      if (r.error) {
        setRowErr((e) => ({ ...e, [p.id]: r.error }));
        return;
      }
      onChange(p.id, { stock: next, updatedAt: r.updatedAt ?? new Date().toISOString() });
      setDrafts((all) => {
        const nextD = { ...all };
        delete nextD[p.id];
        return nextD;
      });
    } catch {
      setRowErr((e) => ({ ...e, [p.id]: "Network error — try again" }));
    } finally {
      setSavingId(null);
    }
  };

  const toggleSel = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  /** Bulk increase/decrease/set across every ticked row. */
  const applyBulk = async () => {
    if (!selected.length) return;
    setBulkBusy(true);
    setBulkMsg("");
    try {
      const r = await fetch("/api/inventory/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ op: bulkOp, value: Number(bulkVal), ids: selected }),
      }).then((x) => x.json());
      if (r.error) {
        setBulkMsg(r.error);
        return;
      }
      for (const u of r.updated || []) onChange(u.id, { stock: u.stock, updatedAt: u.updatedAt });
      setBulkMsg(`Updated ${(r.updated || []).length} product(s).`);
    } catch {
      setBulkMsg("Bulk update failed — try again.");
    } finally {
      setBulkBusy(false);
    }
  };

  const stat = (label: string, value: number | string, tone = "") => (
    <div className="card-premium p-4">
      <div className="text-[11px] uppercase tracking-widest opacity-60">{label}</div>
      <div className={`text-2xl font-black ${tone}`}>{value}</div>
    </div>
  );

  return (
    <div>
      {/* Dashboard summary */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {stat("Total products", stats.total)}
        {stat("In stock", stats.inStock, "text-green-600")}
        {stat("Low stock", stats.low, "text-red-500")}
        {stat("Out of stock", stats.out, "text-neutral-500")}
        {stat("Total units", stats.units)}
      </div>

      {/* Search / filter / sort */}
      <div className="flex flex-col gap-2 mt-5 md:flex-row md:items-center">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search product name or SKU"
          className="border rounded-xl px-3 py-2 text-sm bg-transparent outline-none md:w-64"
        />
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`text-xs font-bold rounded-full border px-3 py-1.5 ${
                filter === f.key ? "bg-black text-white dark:bg-white dark:text-black border-transparent" : "opacity-70 hover:opacity-100"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as any)}
          className="border rounded-xl px-3 py-2 text-sm bg-transparent md:ml-auto"
        >
          <option value="name">Sort: Name</option>
          <option value="stock">Sort: Stock (low first)</option>
          <option value="updated">Sort: Recently updated</option>
        </select>
      </div>

      {/* Bulk bar */}
      <div className="card-premium p-3 mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold opacity-70">{selected.length} selected</span>
        <select value={bulkOp} onChange={(e) => setBulkOp(e.target.value as any)} className="border rounded-lg px-2 py-1.5 text-xs bg-transparent">
          <option value="increment">Increase by</option>
          <option value="decrement">Decrease by</option>
          <option value="set">Set to</option>
        </select>
        <input
          type="number"
          min={0}
          value={bulkVal}
          onChange={(e) => setBulkVal(e.target.value)}
          className="w-20 border rounded-lg px-2 py-1.5 text-xs bg-transparent"
        />
        <button
          onClick={applyBulk}
          disabled={!selected.length || bulkBusy}
          className="btn-premium !py-1.5 !px-4 text-xs disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {bulkBusy ? "Applying…" : "Apply to selected"}
        </button>
        {selected.length > 0 && (
          <button onClick={() => setSelected([])} className="text-xs underline opacity-70">
            Clear
          </button>
        )}
        {bulkMsg && <span className="text-xs font-semibold opacity-80">{bulkMsg}</span>}
      </div>

      {/* Rows */}
      <div className="flex flex-col gap-2 mt-4">
        {visible.map((p) => {
          const d = draftFor(p);
          const status = stockStatus(p.stock, p.lowStockThreshold);
          const dirty = clampQty(d.stock) !== clampQty(p.stock) || Number(d.threshold) !== (p.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD);
          const busy = savingId === p.id;
          return (
            <div key={p.id} className="card-premium p-3">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={selected.includes(p.id)}
                  onChange={() => toggleSel(p.id)}
                  aria-label={`Select ${p.name}`}
                  className="w-4 h-4 shrink-0"
                />
                {p.images?.[0] && <img src={p.images[0]} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />}
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm truncate">{p.name}</div>
                  <div className="opacity-60 text-[11px] truncate">
                    {p.sku || "No SKU"} • ₹{p.price} • {p.category}
                  </div>
                </div>
                <span className={`text-[10px] font-bold px-2 py-1 rounded-full shrink-0 ${badgeClass(status)}`}>
                  {stockLabel(p.stock, p.lowStockThreshold)}
                </span>
                <button onClick={() => onEdit(p)} className="text-xs font-bold underline shrink-0">Edit</button>
                <button onClick={() => onDelete(p)} className="text-xs font-bold text-red-500 shrink-0">Delete</button>
              </div>

              <div className="flex flex-wrap items-center gap-2 mt-2.5">
                <div className="flex items-center gap-1 border rounded-full px-1.5 py-1">
                  <button
                    onClick={() => bump(p, -1)}
                    aria-label={`decrease ${p.name}`}
                    className="w-7 h-7 rounded-full bg-neutral-100 dark:bg-white/10 text-sm font-bold disabled:opacity-40"
                    disabled={busy}
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={0}
                    value={d.stock}
                    onChange={(e) => setDraft(p, { stock: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveRow(p);
                    }}
                    aria-label={`stock for ${p.name}`}
                    className="w-14 text-center text-sm font-bold bg-transparent outline-none"
                  />
                  <button
                    onClick={() => bump(p, 1)}
                    aria-label={`increase ${p.name}`}
                    className="w-7 h-7 rounded-full bg-neutral-100 dark:bg-white/10 text-sm font-bold disabled:opacity-40"
                    disabled={busy}
                  >
                    +
                  </button>
                </div>

                <label className="flex items-center gap-1.5 text-[11px] opacity-70">
                  Low-stock at
                  <input
                    type="number"
                    min={0}
                    value={d.threshold}
                    onChange={(e) => setDraft(p, { threshold: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveRow(p);
                    }}
                    aria-label={`low stock threshold for ${p.name}`}
                    className="w-14 border rounded-lg px-1.5 py-1 text-xs bg-transparent outline-none"
                  />
                </label>

                <button
                  onClick={() => saveRow(p)}
                  disabled={busy || !dirty}
                  className="btn-premium !py-1.5 !px-3 text-xs disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {busy ? "Saving…" : dirty ? "Save" : "Saved"}
                </button>
                <button onClick={() => restock(p)} disabled={busy} className="text-xs font-bold border rounded-full px-3 py-1.5 disabled:opacity-40">
                  Restock
                </button>
              </div>
              {rowErr[p.id] && <div className="text-xs font-semibold text-red-500 mt-2">{rowErr[p.id]}</div>}
            </div>
          );
        })}
        {visible.length === 0 && <div className="card-premium p-6 text-center text-sm opacity-70">No products match this filter.</div>}
      </div>
    </div>
  );
}
