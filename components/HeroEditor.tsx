"use client";
import { useEffect, useState } from "react";

// Admin editor for the six homepage banner photos + their captions.
const HERO_KEYS = [
  "hero_image_1",
  "hero_image_2",
  "hero_image_3",
  "hero_image_4",
  "hero_image_5",
  "hero_image_6",
] as const;

type HeroKey = (typeof HERO_KEYS)[number];

const emptyHero = (): Record<HeroKey, string> => ({
  hero_image_1: "",
  hero_image_2: "",
  hero_image_3: "",
  hero_image_4: "",
  hero_image_5: "",
  hero_image_6: "",
});

export default function HeroEditor() {
  const [imgs, setImgs] = useState<Record<HeroKey, string>>(emptyHero());
  const [caps, setCaps] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const setCap = (k: string, v: string) => setCaps((s) => ({ ...s, [k]: v }));

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => {
        setImgs({
          hero_image_1: d.hero_image_1 || "",
          hero_image_2: d.hero_image_2 || "",
          hero_image_3: d.hero_image_3 || "",
          hero_image_4: d.hero_image_4 || "",
          hero_image_5: d.hero_image_5 || "",
          hero_image_6: d.hero_image_6 || "",
        });
        const c: Record<string, string> = {};
        for (let n = 1; n <= 6; n++) {
          for (const s of ["badge", "title", "sub"]) {
            const k = `hero_image_${n}_${s}`;
            if (typeof d[k] === "string") c[k] = d[k];
          }
        }
        setCaps(c);
      })
      .catch(() => null);
  }, []);

  const upload = async (key: HeroKey, files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(key);
    setMsg("");
    const fd = new FormData();
    fd.append("file", files[0]);
    try {
      const r = await fetch("/api/upload", { method: "POST", body: fd }).then((x) => x.json());
      if (r.url) setImgs((s) => ({ ...s, [key]: r.url }));
      else setMsg(r.error || "Upload failed");
    } catch {
      setMsg("Upload failed. Try again.");
    }
    setUploading(null);
  };

  const save = async () => {
    setSaving(true);
    setMsg("");
    const r = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...imgs, ...caps }),
    }).then((x) => x.json());
    setSaving(false);
    setMsg(r.error || "Banner photos + captions updated! Check homepage. 🎉");
  };

  return (
    <div className="card-premium p-5 mt-3">
      <div className="font-bold text-sm">Homepage banner photos 🖼️</div>
      <p className="text-xs opacity-60 mt-1">These photos rotate on the home banner (up to 6). Upload from computer or paste a link.</p>
      {msg && <div className="text-xs font-bold mt-2">{msg}</div>}
      <div className="grid md:grid-cols-2 gap-4 mt-3">
        {HERO_KEYS.map((key, i) => (
          <div key={key} className="border rounded-2xl p-3">
            <div className="text-xs font-bold mb-2">Photo {i + 1}</div>
            {imgs[key] ? (
              <img src={imgs[key]} alt={`banner ${i + 1}`} className="w-full h-40 rounded-xl object-cover" />
            ) : (
              <div className="w-full h-40 rounded-xl bg-neutral-100 dark:bg-white/5 grid place-items-center text-xs opacity-50">No photo</div>
            )}
            <label className="block mt-2 rounded-full border border-dashed px-3 py-2 text-xs text-center cursor-pointer opacity-80 hover:opacity-100">
              {uploading === key ? "⏳ Uploading..." : "📁 Upload from computer"}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => upload(key, e.target.files)} />
            </label>
            <input
              value={imgs[key]}
              onChange={(e) => setImgs((s) => ({ ...s, [key]: e.target.value }))}
              placeholder="...or paste photo link"
              className="w-full mt-2 border rounded-xl px-3 py-2 text-xs bg-transparent outline-none"
            />
            <div className="text-xs font-bold mt-3 mb-1">Caption {i + 1} <span className="font-normal opacity-60">(changes with this photo)</span></div>
            <input
              value={caps[`${key}_badge`] ?? ""}
              onChange={(e) => setCap(`${key}_badge`, e.target.value)}
              placeholder="Badge, e.g. ✨ NEW ARRIVAL"
              maxLength={60}
              className="w-full border rounded-xl px-3 py-2 text-xs bg-transparent outline-none"
            />
            <textarea
              value={caps[`${key}_title`] ?? ""}
              onChange={(e) => setCap(`${key}_title`, e.target.value)}
              placeholder={"Headline — one line per row (up to 3)"}
              rows={3}
              maxLength={150}
              className="w-full mt-2 border rounded-xl px-3 py-2 text-xs bg-transparent outline-none resize-y"
            />
            <input
              value={caps[`${key}_sub`] ?? ""}
              onChange={(e) => setCap(`${key}_sub`, e.target.value)}
              placeholder="Subtext under the headline"
              maxLength={220}
              className="w-full mt-2 border rounded-xl px-3 py-2 text-xs bg-transparent outline-none"
            />
          </div>
        ))}
      </div>
      <button onClick={save} disabled={saving} className="btn-premium !py-2.5 mt-3 disabled:opacity-50">
        {saving ? "Saving..." : "Save photos + captions"}
      </button>
    </div>
  );
}
