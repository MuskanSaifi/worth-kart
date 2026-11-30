"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { formatPrice } from "@/lib/utils";
import { notify } from "@/lib/notify";

const FIX_CHIPS = [
  "Photos blurry or watermark — upload a clear front photo, no text on image.",
  "Wrong category — pick the last/leaf subcategory that matches this product.",
  "Description too short — add material, size, colour and what is in the box.",
  "Price/MRP issue — selling price must be less than or equal to MRP.",
  "Need more photos — add at least 2 extra angles besides the front image.",
];

const STATUS_TABS = [
  { key: "queue", label: "Needs review", color: "bg-slate-100 text-slate-700", active: "bg-slate-800 text-white" },
  { key: "QC_IN_PROGRESS", label: "In progress", color: "bg-blue-50 text-blue-700", active: "bg-blue-600 text-white" },
  { key: "ACTION_REQUIRED", label: "Action required", color: "bg-orange-50 text-orange-700", active: "bg-orange-600 text-white" },
  { key: "QC_ERROR", label: "QC error", color: "bg-red-50 text-red-700", active: "bg-red-600 text-white" },
  { key: "QC_PASS", label: "Live", color: "bg-emerald-50 text-emerald-700", active: "bg-emerald-600 text-white" },
] as const;

type QcProduct = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  mrp: number;
  stock: number;
  qcStatus: string;
  qcNote: string | null;
  images: { url: string }[];
  category: { name: string };
  seller: { id: string; businessName: string };
};

export default function AdminQcPage() {
  const [products, setProducts] = useState<QcProduct[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState("");
  const [status, setStatus] = useState("queue");

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/admin/qc?status=${encodeURIComponent(status)}`);
    const data = await res.json();
    if (res.ok) {
      setProducts(data.products || []);
      setCounts(data.counts || {});
    }
    setLoading(false);
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  async function review(productId: string, action: "approve" | "fix") {
    const note = (notes[productId] || "").trim();
    if (action === "fix" && note.length < 8) {
      notify.error("Likho seller ko kya theek karna hai");
      return;
    }
    setBusyId(`${productId}-${action}`);
    const res = await fetch("/api/admin/qc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, action, note }),
    });
    const data = await res.json();
    setBusyId("");
    if (!res.ok) {
      notify.error(data.error || "Failed");
      return;
    }
    notify.success(action === "approve" ? "Listing live" : "Seller ko notice bhej diya");
    await load();
  }

  const tabCount = (key: string) => {
    if (key === "queue") {
      return (counts.QC_IN_PROGRESS || 0) + (counts.ACTION_REQUIRED || 0) + (counts.QC_ERROR || 0);
    }
    return counts[key] || 0;
  };

  return (
    <AdminShell
      title="Catalog QC"
      description="Approve listings to go live, or tell the seller exactly what to fix."
    >
      <div className="flex flex-wrap gap-2 text-sm">
        {STATUS_TABS.map((tab) => {
          const active = status === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatus(tab.key)}
              className={`rounded-full px-3 py-1.5 font-semibold transition-colors ${
                active ? tab.active : `${tab.color} hover:ring-2 hover:ring-offset-1 hover:ring-current`
              }`}
            >
              {tab.label} {tabCount(tab.key)}
            </button>
          );
        })}
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading queue…</p>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">
          Is filter mein koi listing nahi.
        </div>
      ) : (
        <div className="space-y-4">
          {products.map((p) => (
            <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="h-28 w-28 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                  {p.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.images[0].url} alt="" className="h-full w-full object-contain p-1" />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-900">{p.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {p.seller.businessName} · {p.category.name} · {formatPrice(p.price)}
                        {p.mrp > p.price ? ` (MRP ${formatPrice(p.mrp)})` : ""} · Stock {p.stock}
                      </p>
                    </div>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                      {p.qcStatus.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mt-2 line-clamp-3">{p.description}</p>
                  {p.qcNote ? (
                    <p className="text-xs text-orange-700 bg-orange-50 rounded-lg px-3 py-2 mt-2">
                      Last note: {p.qcNote}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {FIX_CHIPS.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() =>
                          setNotes((prev) => ({
                            ...prev,
                            [p.id]: prev[p.id] ? `${prev[p.id]}\n${chip}` : chip,
                          }))
                        }
                        className="text-[11px] px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:border-primary/40 hover:text-primary"
                      >
                        {chip.split(" — ")[0]}
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={notes[p.id] || ""}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [p.id]: e.target.value }))}
                    placeholder="Seller ko clearly likho: kya galat hai aur kaise theek kare…"
                    rows={3}
                    className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                  <div className="flex flex-wrap gap-2 mt-3">
                    <button
                      type="button"
                      disabled={!!busyId}
                      onClick={() => void review(p.id, "approve")}
                      className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold disabled:opacity-50"
                    >
                      {busyId === `${p.id}-approve` ? "…" : "Approve & go live"}
                    </button>
                    <button
                      type="button"
                      disabled={!!busyId}
                      onClick={() => void review(p.id, "fix")}
                      className="px-4 py-2 rounded-xl bg-orange-600 text-white text-sm font-semibold disabled:opacity-50"
                    >
                      {busyId === `${p.id}-fix` ? "…" : "Ask seller to fix"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
