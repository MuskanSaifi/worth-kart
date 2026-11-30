"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { SellerPageHeader } from "@/components/seller/SellerPageHeader";
import { notify } from "@/lib/notify";
import type { UploadedImage } from "@/components/upload/ImageUploadField";

export default function EditCatalogProductPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [qcNote, setQcNote] = useState<string | null>(null);
  const [qcStatus, setQcStatus] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [brand, setBrand] = useState("");
  const [price, setPrice] = useState("");
  const [mrp, setMrp] = useState("");
  const [stock, setStock] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetch(`/api/products/${id}`)
      .then((r) => r.json())
      .then((d) => {
        const p = d.product;
        if (!p) {
          notify.error(d.error || "Product not found");
          return;
        }
        setName(p.name);
        setDescription(p.description);
        setBrand(p.brand || "");
        setPrice(String(p.price));
        setMrp(String(p.mrp));
        setStock(String(p.stock));
        setCategoryId(p.categoryId);
        setCategoryName(p.category?.name || "");
        setQcNote(p.qcNote || null);
        setQcStatus(p.qcStatus);
        setImages(
          (p.images || []).map((img: { url: string; publicId?: string }) => ({
            url: img.url,
            publicId: img.publicId || img.url,
          }))
        );
      })
      .finally(() => setLoading(false));
  }, [id]);

  const upload = async (file: File) => {
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "products");
    const res = await fetch("/api/upload", { method: "POST", body: formData });
    const data = await res.json();
    setUploading(false);
    if (res.ok) setImages((prev) => [...prev, { url: data.url, publicId: data.publicId }]);
    else notify.error(data.error || "Upload failed");
  };

  const save = async () => {
    setSaving(true);
    const res = await fetch(`/api/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        description,
        brand: brand || undefined,
        price: Number(price),
        mrp: Number(mrp),
        stock: Number(stock),
        categoryId,
        images,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      notify.error(data.error || "Save failed");
      return;
    }
    notify.success("Saved — QC in progress. Buyer ko abhi nahi dikhega.");
    router.push("/seller/catalog?status=QC_IN_PROGRESS");
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="animate-spin text-[#5c59e8]" />
      </div>
    );
  }

  return (
    <div>
      <SellerPageHeader
        title="Improve listing"
        description="Admin ke note ke hisaab se theek karo. Save ke baad QC dubara check hoga — store pe tab tak nahi dikhega."
      />

      {qcNote && (
        <div className="mb-4 rounded-xl border border-orange-200 bg-orange-50 p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-orange-700">Admin ne kaha</p>
          <p className="text-sm text-orange-900 mt-1 whitespace-pre-wrap">{qcNote}</p>
          <p className="text-xs text-orange-700 mt-2">Status: {qcStatus.replace(/_/g, " ")}</p>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4 max-w-2xl">
        <label className="block text-sm font-medium">
          Product name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-lg border px-3 py-2"
          />
        </label>
        <p className="text-xs text-gray-500">Category: {categoryName || categoryId}</p>
        <label className="block text-sm font-medium">
          Description
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
            className="mt-1 w-full rounded-lg border px-3 py-2"
          />
        </label>
        <label className="block text-sm font-medium">
          Brand
          <input
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            className="mt-1 w-full rounded-lg border px-3 py-2"
          />
        </label>
        <div className="grid grid-cols-3 gap-3">
          <label className="text-sm font-medium">
            Price
            <input value={price} onChange={(e) => setPrice(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2" />
          </label>
          <label className="text-sm font-medium">
            MRP
            <input value={mrp} onChange={(e) => setMrp(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2" />
          </label>
          <label className="text-sm font-medium">
            Stock
            <input value={stock} onChange={(e) => setStock(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2" />
          </label>
        </div>

        <div>
          <p className="text-sm font-medium mb-2">Photos</p>
          <div className="flex flex-wrap gap-2">
            {images.map((img, i) => (
              <div key={img.publicId} className="relative h-20 w-20 rounded-lg border overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt="" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                  className="absolute top-0 right-0 bg-black/60 text-white text-[10px] px-1"
                >
                  ×
                </button>
              </div>
            ))}
            {images.length < 6 && (
              <label className="h-20 w-20 rounded-lg border-2 border-dashed flex items-center justify-center text-xs text-gray-500 cursor-pointer">
                {uploading ? "…" : "+ Add"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void upload(file);
                    e.target.value = "";
                  }}
                />
              </label>
            )}
          </div>
        </div>

        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={() => void save()}
            disabled={saving}
            className="bg-[#5c59e8] text-white px-5 py-2.5 rounded-lg text-sm font-semibold disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save & send to QC"}
          </button>
          <Link href="/seller/catalog" className="px-5 py-2.5 rounded-lg border text-sm font-semibold">
            Cancel
          </Link>
        </div>
      </div>
    </div>
  );
}
