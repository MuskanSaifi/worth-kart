"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { AdminDateRangeFilter, useAdminDateRange } from "@/components/admin/AdminDateRangeFilter";
import { isInAdminDateRange } from "@/lib/admin-date-range";

export type AdminUserRow = {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  role: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  createdAt: string;
  orderCount: number;
  shopName: string | null;
};

function RoleBadge({ role }: { role: string }) {
  const styles: Record<string, string> = {
    BUYER: "bg-sky-50 text-sky-700",
    SELLER: "bg-violet-50 text-violet-700",
    ADMIN: "bg-amber-50 text-amber-800",
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${styles[role] || "bg-gray-100 text-gray-700"}`}>
      {role}
    </span>
  );
}

function initials(name: string | null, email: string) {
  const source = (name || email || "?").trim();
  return source.slice(0, 1).toUpperCase();
}

export function AdminUserList({ users }: { users: AdminUserRow[] }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const dates = useAdminDateRange();

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    return users.filter((u) => {
      if (!isInAdminDateRange(u.createdAt, dates.range)) return false;
      if (!normalizedQuery) return true;
      return [u.name, u.email, u.phone, u.role, u.shopName]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery);
    });
  }, [normalizedQuery, users, dates.range]);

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

  if (users.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        No users yet.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-[0_8px_24px_-18px_rgba(15,23,42,0.4)] overflow-hidden">
      <div className="p-4 space-y-3 border-b border-slate-100">
        <AdminDateRangeFilter {...dates} />
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-slate-500">
            <span className="font-semibold text-slate-800">{filtered.length}</span> of {users.length} accounts
          </p>
          <div className="relative w-full md:w-[340px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, mobile, email, role"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm outline-none focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wide text-slate-400 bg-slate-50">
              <th className="py-3 px-4 font-semibold">User</th>
              <th className="py-3 pr-4 font-semibold">Mobile</th>
              <th className="py-3 pr-4 font-semibold">Role</th>
              <th className="py-3 pr-4 font-semibold">Orders</th>
              <th className="py-3 pr-4 font-semibold">Joined</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-slate-400">
                  No users in this date range.
                </td>
              </tr>
            ) : (
              rows.map((u) => (
                <tr key={u.id} className="border-t border-slate-100 hover:bg-violet-50/40">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-violet-100 text-primary flex items-center justify-center text-xs font-bold">
                        {initials(u.name, u.email)}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{u.name || "No name"}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                        {u.shopName ? (
                          <Link href="/admin/sellers" className="text-xs text-primary font-semibold">
                            Shop: {u.shopName}
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  </td>
                  <td className="py-3 pr-4 font-medium text-slate-700">{u.phone || "—"}</td>
                  <td className="py-3 pr-4">
                    <RoleBadge role={u.role} />
                  </td>
                  <td className="py-3 pr-4 font-semibold">{u.orderCount}</td>
                  <td className="py-3 pr-4 text-xs text-slate-500">
                    {new Date(u.createdAt).toLocaleDateString("en-IN")}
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
