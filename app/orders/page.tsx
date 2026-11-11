"use client";

import { useState, useEffect, useMemo, useRef, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { formatPrice } from "@/lib/utils";
import { ChevronLeft, ChevronRight, Loader2, Package, Search, ShoppingBag } from "lucide-react";
import { OrderTrackingProgress } from "@/components/orders/OrderTrackingProgress";
import { PushNotificationToggle } from "@/components/orders/PushNotificationToggle";
import { getTrackingHeadline } from "@/lib/order-status";

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  total: number;
  createdAt: string;
  estimatedDeliveryAt?: string | null;
  items: { quantity: number; price: number; product: { name: string; images: { url: string }[] } }[];
}

type FilterTab = "all" | "to-pay" | "on-the-way" | "delivered" | "cancelled" | "returned";
type TimeRange = "all" | "30d" | "6m" | "year";

const TABS: { id: FilterTab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "to-pay", label: "To pay" },
  { id: "on-the-way", label: "On the way" },
  { id: "delivered", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
  { id: "returned", label: "Returned" },
];

const TIME_RANGES: { id: TimeRange; label: string }[] = [
  { id: "all", label: "All time" },
  { id: "30d", label: "Last 30 days" },
  { id: "6m", label: "Last 6 months" },
  { id: "year", label: "This year" },
];

const PAGE_SIZE = 5;

function pageWindow(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const wanted = new Set([1, total, current - 1, current, current + 1]);
  const nums = [...wanted].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  for (const n of nums) {
    const prev = out[out.length - 1];
    if (typeof prev === "number" && n - prev > 1) out.push("…");
    out.push(n);
  }
  return out;
}

const statusColors: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  CONFIRMED: "bg-blue-100 text-blue-700",
  PACKED: "bg-indigo-100 text-indigo-700",
  SHIPPED: "bg-purple-100 text-purple-700",
  OUT_FOR_DELIVERY: "bg-orange-100 text-orange-800",
  DELIVERED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
  RETURNED: "bg-gray-100 text-gray-600",
};

const cardAccent: Record<string, string> = {
  PENDING: "border-amber-200 hover:border-amber-300",
  OUT_FOR_DELIVERY: "border-orange-200 hover:border-orange-300",
  DELIVERED: "border-green-100 hover:border-green-200",
  CANCELLED: "border-red-100 hover:border-red-200",
  RETURNED: "border-gray-200 hover:border-gray-300",
};

function matchesTab(status: string, tab: FilterTab) {
  switch (tab) {
    case "to-pay":
      return status === "PENDING";
    case "on-the-way":
      return ["CONFIRMED", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY"].includes(status);
    case "delivered":
      return status === "DELIVERED";
    case "cancelled":
      return status === "CANCELLED";
    case "returned":
      return status === "RETURNED";
    default:
      return true;
  }
}

function inTimeRange(createdAt: string, range: TimeRange) {
  if (range === "all") return true;
  const created = new Date(createdAt).getTime();
  const now = Date.now();
  if (range === "30d") return now - created <= 30 * 24 * 60 * 60 * 1000;
  if (range === "6m") return now - created <= 182 * 24 * 60 * 60 * 1000;
  return new Date(createdAt).getFullYear() === new Date().getFullYear();
}

function nextHint(status: string) {
  switch (status) {
    case "PENDING":
      return "Complete payment to confirm this order.";
    case "CONFIRMED":
    case "PACKED":
      return "Seller is packing your order.";
    case "SHIPPED":
      return "On the way to you.";
    case "OUT_FOR_DELIVERY":
      return "Out for delivery — keep your phone handy for OTP.";
    case "DELIVERED":
      return "Delivered. Open for invoice or return.";
    case "CANCELLED":
      return "This order was cancelled.";
    case "RETURNED":
      return "Return processed.";
    default:
      return null;
  }
}

function ctaLabel(status: string) {
  if (status === "PENDING") return "Pay now";
  if (status === "OUT_FOR_DELIVERY") return "Track delivery";
  if (status === "DELIVERED") return "View details";
  return "View details";
}

function isTab(value: string | null): value is FilterTab {
  return TABS.some((t) => t.id === value);
}

export default function OrdersPage() {
  return (
    <Suspense fallback={<OrdersShell loading />}>
      <OrdersContent />
    </Suspense>
  );
}

function OrdersShell({
  loading,
  children,
}: {
  loading?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-5 gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">My Orders</h1>
          <p className="text-sm text-muted mt-0.5">Track, pay, or find any order</p>
        </div>
        <PushNotificationToggle />
      </div>
      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-[#7c3aed]" />
        </div>
      ) : (
        children
      )}
    </div>
  );
}

function OrdersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawTab = searchParams.get("tab");
  const tab: FilterTab = isTab(rawTab) ? rawTab : "all";
  const pageFromUrl = Number.parseInt(searchParams.get("page") || "1", 10);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [when, setWhen] = useState<TimeRange>("all");
  const listTopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/orders")
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setOrders(d.orders || []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const setParams = (updates: { tab?: FilterTab; page?: number }) => {
    const params = new URLSearchParams(searchParams.toString());
    if (updates.tab !== undefined) {
      if (updates.tab === "all") params.delete("tab");
      else params.set("tab", updates.tab);
    }
    if (updates.page !== undefined) {
      if (updates.page <= 1) params.delete("page");
      else params.set("page", String(updates.page));
    }
    const qs = params.toString();
    router.replace(qs ? `/orders?${qs}` : "/orders", { scroll: false });
  };

  const setTab = (next: FilterTab) => setParams({ tab: next, page: 1 });

  const timed = useMemo(
    () => orders.filter((o) => inTimeRange(o.createdAt, when)),
    [orders, when]
  );

  const counts = useMemo(() => {
    const next: Record<FilterTab, number> = {
      all: timed.length,
      "to-pay": 0,
      "on-the-way": 0,
      delivered: 0,
      cancelled: 0,
      returned: 0,
    };
    for (const order of timed) {
      if (matchesTab(order.status, "to-pay")) next["to-pay"] += 1;
      if (matchesTab(order.status, "on-the-way")) next["on-the-way"] += 1;
      if (matchesTab(order.status, "delivered")) next.delivered += 1;
      if (matchesTab(order.status, "cancelled")) next.cancelled += 1;
      if (matchesTab(order.status, "returned")) next.returned += 1;
    }
    return next;
  }, [timed]);

  const arrivingToday = useMemo(
    () => timed.filter((o) => o.status === "OUT_FOR_DELIVERY").length,
    [timed]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return timed.filter((order) => {
      if (!matchesTab(order.status, tab)) return false;
      if (!q) return true;
      if (order.orderNumber.toLowerCase().includes(q)) return true;
      return order.items.some((item) => item.product.name.toLowerCase().includes(q));
    });
  }, [timed, tab, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Number.isFinite(pageFromUrl) && pageFromUrl > 0 ? pageFromUrl : 1;
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const from = filtered.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const to = Math.min(currentPage * PAGE_SIZE, filtered.length);

  const goToPage = (next: number) => {
    const clamped = Math.min(totalPages, Math.max(1, next));
    setParams({ page: clamped });
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (loading) return <OrdersShell loading />;

  if (orders.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Package size={64} className="mx-auto text-gray-300 mb-4" />
        <h1 className="text-2xl font-bold mb-2">No orders yet</h1>
        <p className="text-sm text-muted mb-4">Your purchases will show up here.</p>
        <Link
          href="/products"
          className="inline-flex items-center gap-2 bg-[#7c3aed] text-white px-5 py-2.5 rounded-lg font-semibold"
        >
          <ShoppingBag size={16} /> Start shopping
        </Link>
      </div>
    );
  }

  return (
    <OrdersShell>
      {arrivingToday > 0 && tab !== "on-the-way" && (
        <button
          type="button"
          onClick={() => setTab("on-the-way")}
          className="mb-4 w-full text-left rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 hover:bg-orange-100/70 transition-colors"
        >
          <p className="text-sm font-semibold text-orange-900">
            {arrivingToday} {arrivingToday === 1 ? "order is" : "orders are"} arriving today
          </p>
          <p className="text-xs text-orange-800 mt-0.5">Tap to see on-the-way orders</p>
        </button>
      )}

      <div className="mb-4">
        <div className="flex flex-col sm:flex-row gap-2 mb-3">
          <label className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (currentPage !== 1) setParams({ page: 1 });
              }}
              placeholder="Search order number or product"
              className="w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 py-2 text-sm outline-none focus:border-[#7c3aed] focus:ring-2 focus:ring-[#7c3aed]/20"
            />
          </label>
          <select
            value={when}
            onChange={(e) => {
              setWhen(e.target.value as TimeRange);
              setParams({ page: 1 });
            }}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-[#7c3aed]"
            aria-label="Filter by date"
          >
            {TIME_RANGES.map((range) => (
              <option key={range.id} value={range.id}>
                {range.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-0.5 -mx-1 px-1 scrollbar-hide">
          {TABS.map((item) => {
            const active = tab === item.id;
            const count = counts[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  active
                    ? "bg-[#7c3aed] text-white border-[#7c3aed]"
                    : "bg-white text-gray-600 border-gray-200 hover:border-[#7c3aed]"
                }`}
              >
                {item.label}
                <span className={`ml-1 ${active ? "text-white/80" : "text-gray-400"}`}>{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 px-4 py-14 text-center">
          <Package size={40} className="mx-auto text-gray-300 mb-3" />
          <p className="font-semibold text-gray-800">No orders in this filter</p>
          <p className="text-sm text-muted mt-1">Try another tab, clear search, or pick a wider date range.</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setWhen("all");
              setTab("all");
            }}
            className="mt-4 text-sm font-semibold text-[#7c3aed] hover:underline"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div ref={listTopRef} className="space-y-3 scroll-mt-28">
          <p className="text-xs text-muted">
            Showing {from}–{to} of {filtered.length} {filtered.length === 1 ? "order" : "orders"}
            {totalPages > 1 ? ` · Page ${currentPage} of ${totalPages}` : ""}
          </p>
          {paged.map((order) => {
            const hint = nextHint(order.status);
            const visibleItems = order.items.slice(0, 2);
            const extra = order.items.length - visibleItems.length;
            return (
              <Link
                key={order.id}
                href={`/orders/${order.id}`}
                className={`block bg-white rounded-xl border p-4 shadow-sm hover:shadow-md transition-all ${
                  cardAccent[order.status] || "border-gray-200 hover:border-[#7c3aed]/40"
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{order.orderNumber}</p>
                    <p className="text-xs text-muted mt-0.5">
                      {new Date(order.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                      {order.items.length > 1 ? ` · ${order.items.length} items` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                        statusColors[order.status] || "bg-gray-100"
                      }`}
                    >
                      {getTrackingHeadline(order.status, order.estimatedDeliveryAt)}
                    </span>
                    <ChevronRight size={16} className="text-gray-400" />
                  </div>
                </div>

                {order.status !== "CANCELLED" && order.status !== "RETURNED" && (
                  <div className="mb-3">
                    <OrderTrackingProgress
                      status={order.status}
                      estimatedDeliveryAt={order.estimatedDeliveryAt}
                      showHeadline={false}
                    />
                  </div>
                )}

                {hint && <p className="text-xs text-gray-600 mb-3">{hint}</p>}

                {visibleItems.map((item, i) => (
                  <div key={`${order.id}-${i}`} className="flex items-center gap-3 py-2 border-t border-gray-100">
                    <div className="w-14 h-14 bg-gray-50 rounded-lg flex-shrink-0 relative overflow-hidden">
                      {item.product.images[0] && (
                        <Image
                          src={item.product.images[0].url}
                          alt=""
                          fill
                          className="object-contain p-1"
                          unoptimized
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-800 truncate">{item.product.name}</p>
                      <p className="text-xs text-muted">Qty: {item.quantity}</p>
                    </div>
                    <p className="text-sm font-semibold">{formatPrice(item.price * item.quantity)}</p>
                  </div>
                ))}
                {extra > 0 && (
                  <p className="text-xs text-[#7c3aed] font-medium pt-1">
                    +{extra} more {extra === 1 ? "item" : "items"}
                  </p>
                )}

                <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-100">
                  <span className="text-sm text-muted">
                    Total <span className="font-bold text-gray-900">{formatPrice(order.total)}</span>
                  </span>
                  <span
                    className={`text-xs font-semibold px-3 py-1.5 rounded-lg ${
                      order.status === "PENDING"
                        ? "bg-amber-500 text-white"
                        : "bg-[#7c3aed]/10 text-[#5c59e8]"
                    }`}
                  >
                    {ctaLabel(order.status)}
                  </span>
                </div>
              </Link>
            );
          })}
          {totalPages > 1 && (
            <nav
              className="flex flex-wrap items-center justify-between gap-3 pt-2 pb-4"
              aria-label="Orders pagination"
            >
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => goToPage(currentPage - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:border-[#7c3aed] disabled:opacity-40 disabled:hover:border-gray-200"
              >
                <ChevronLeft size={16} /> Previous
              </button>
              <div className="flex items-center gap-1">
                {pageWindow(currentPage, totalPages).map((item, i) =>
                  item === "…" ? (
                    <span key={`gap-${i}`} className="px-1.5 text-sm text-gray-400">
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => goToPage(item)}
                      aria-current={item === currentPage ? "page" : undefined}
                      className={`min-w-9 h-9 px-2 rounded-lg text-sm font-semibold ${
                        item === currentPage
                          ? "bg-[#7c3aed] text-white"
                          : "bg-white border border-gray-200 text-gray-700 hover:border-[#7c3aed]"
                      }`}
                    >
                      {item}
                    </button>
                  )
                )}
              </div>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => goToPage(currentPage + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:border-[#7c3aed] disabled:opacity-40 disabled:hover:border-gray-200"
              >
                Next <ChevronRight size={16} />
              </button>
            </nav>
          )}
        </div>
      )}
    </OrdersShell>
  );
}
