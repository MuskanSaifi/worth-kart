"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, Search } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { AdminDateRangeFilter, useAdminDateRange } from "@/components/admin/AdminDateRangeFilter";
import { isInAdminDateRange } from "@/lib/admin-date-range";

export type AdminProductRow = {
  id: string;
  name: string;
  slug: string;
  price: number;
  mrp: number;
  stock: number;
  isActive: boolean;
  qcStatus: string;
  image: string | null;
  categoryName: string;
  sellerName: string;
  createdAt: string;
};

export function AdminProductList({ products }: { products: AdminProductRow[] }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const dates = useAdminDateRange();

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (!isInAdminDateRange(p.createdAt, dates.range)) return false;
      if (!normalizedQuery) return true;
      return [p.name, p.sellerName, p.categoryName, p.slug]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery);
    });
  }, [normalizedQuery, products, dates.range]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const rows = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  useEffect(() => {
    setPage(1);
  }, [normalizedQuery, dates.range]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  if (products.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        No products listed yet.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.4)] overflow-hidden">
      <div className="p-4 space-y-3 border-b border-slate-100">
        <AdminDateRangeFilter {...dates} />
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-slate-500">
            <span className="font-semibold text-slate-800">{filtered.length}</span> of {products.length} catalog items
          </p>
          <div className="relative w-full md:w-[340px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search product, seller, category"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm outline-none focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wide text-slate-400 bg-slate-50">
              <th className="py-3 px-4 font-semibold">Product</th>
              <th className="py-3 pr-4 font-semibold">Seller</th>
              <th className="py-3 pr-4 font-semibold">Price</th>
              <th className="py-3 pr-4 font-semibold">Stock</th>
              <th className="py-3 pr-4 font-semibold">Status</th>
              <th className="py-3 pr-4 font-semibold">View</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-400">
                  No products in this date range.
                </td>
              </tr>
            ) : (
              rows.map((p) => (
                <tr key={p.id} className="border-t border-slate-100 hover:bg-violet-50/40">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      {p.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.image}
                          alt=""
                          className="h-12 w-12 rounded-xl object-cover border border-slate-200"
                        />
                      ) : (
                        <div className="h-12 w-12 rounded-xl bg-slate-100 border border-slate-200" />
                      )}
                      <div>
                        <p className="font-semibold text-slate-900 line-clamp-1">{p.name}</p>
                        <p className="text-xs text-slate-500">{p.categoryName}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-slate-700">{p.sellerName}</td>
                  <td className="py-3 pr-4">
                    <p className="font-bold text-slate-900">{formatPrice(p.price)}</p>
                    {p.mrp > p.price ? (
                      <p className="text-xs text-slate-400 line-through">{formatPrice(p.mrp)}</p>
                    ) : null}
                  </td>
                  <td className="py-3 pr-4 font-medium">{p.stock}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        p.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {p.isActive ? "Live" : "Hidden"}
                    </span>
                    <p className="text-[11px] text-slate-400 mt-1">{p.qcStatus}</p>
                  </td>
                  <td className="py-3 pr-4">
                    {p.qcStatus === "QC_PASS" ? (
                      <Link
                        href={`/products/${p.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-primary font-semibold text-xs hover:underline"
                      >
                        Open <ExternalLink size={12} />
                      </Link>
                    ) : (
                      <Link href="/admin/qc" className="text-xs font-semibold text-blue-700 hover:underline">
                        Review QC
                      </Link>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-500 px-4 py-3 border-t border-slate-100">
          <p>
            {filtered.length === 0 ? 0 : (page - 1) * pageSize + 1}–
            {Math.min(page * pageSize, filtered.length)} of {filtered.length}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
