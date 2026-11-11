"use client";

import { useState, useEffect, useMemo, useRef, Suspense } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { SellerPageHeader, SellerCard } from "@/components/seller/SellerPageHeader";
import { formatPrice } from "@/lib/utils";
import { ChevronLeft, ChevronRight, Download, FileText, Loader2, Package } from "lucide-react";
import {
  SELLER_STATUS_ACTION,
  canSellerAdvanceStatus,
  getNextSellerStatus,
  getTrackingHeadline,
} from "@/lib/order-status";
import { notify } from "@/lib/notify";
import { openSellerPdf } from "@/components/seller/openSellerPdf";
import { SellerLearnButton } from "@/components/seller/SellerLearnButton";
import { SellerHintButton } from "@/components/seller/SellerHintButton";

interface OrderItem {
  id: string;
  quantity: number;
  price: number;
  labelDownloaded: boolean;
  awbCode?: string | null;
  courierName?: string | null;
  trackingUrl?: string | null;
  labelUrl?: string | null;
  shiprocketShipmentId?: string | null;
  product: { name: string; images: { url: string }[] };
  order: {
    orderNumber: string;
    status: string;
    createdAt: string;
    estimatedDeliveryAt?: string | null;
    address: { name: string; city: string; pincode: string };
    user: { name: string | null };
  };
}

const statusColors: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  CONFIRMED: "bg-blue-100 text-blue-700",
  PACKED: "bg-indigo-100 text-indigo-700",
  SHIPPED: "bg-purple-100 text-purple-700",
  OUT_FOR_DELIVERY: "bg-orange-100 text-orange-700",
  DELIVERED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
};

function isMockShipment(item: OrderItem) {
  return !!item.shiprocketShipmentId?.startsWith("MOCK-");
}

type DatePreset = "all" | "today" | "3d" | "7d" | "30d" | "custom";

const PAGE_SIZE = 5;

const STATUS_TABS = [
  { id: "", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "CONFIRMED", label: "Confirmed" },
  { id: "PACKED", label: "Packed" },
  { id: "SHIPPED", label: "Shipped" },
  { id: "OUT_FOR_DELIVERY", label: "Out for delivery" },
  { id: "DELIVERED", label: "Delivered" },
] as const;

const DATE_PRESETS: { id: DatePreset; label: string }[] = [
  { id: "all", label: "All dates" },
  { id: "today", label: "Today" },
  { id: "3d", label: "Last 3 days" },
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "custom", label: "Custom" },
];

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

function ymd(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function todayYmd() {
  return ymd(new Date());
}

function daysAgoYmd(days: number) {
  const d = startOfDay(new Date());
  d.setDate(d.getDate() - days);
  return ymd(d);
}

function parseYmd(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function isDatePreset(value: string | null): value is DatePreset {
  return DATE_PRESETS.some((p) => p.id === value);
}

function rangeForPreset(preset: DatePreset, from: string, to: string) {
  if (preset === "today") return { from: todayYmd(), to: todayYmd() };
  if (preset === "3d") return { from: daysAgoYmd(2), to: todayYmd() };
  if (preset === "7d") return { from: daysAgoYmd(6), to: todayYmd() };
  if (preset === "30d") return { from: daysAgoYmd(29), to: todayYmd() };
  if (preset === "custom") return { from, to };
  return { from: "", to: "" };
}

function inDateRange(createdAt: string, preset: DatePreset, from: string, to: string) {
  const { from: startYmd, to: endYmd } = rangeForPreset(preset, from, to);
  if (!startYmd && !endYmd) return true;
  const t = new Date(createdAt).getTime();
  const start = parseYmd(startYmd);
  const end = parseYmd(endYmd);
  if (start && t < startOfDay(start).getTime()) return false;
  if (end && t > endOfDay(end).getTime()) return false;
  return true;
}

function matchesStatus(orderStatus: string, filter: string) {
  if (!filter) return true;
  if (filter === "pending") return orderStatus === "PENDING" || orderStatus === "CONFIRMED";
  return orderStatus === filter.toUpperCase();
}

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

function nextStepHint(status: string) {
  switch (status) {
    case "CONFIRMED":
      return "Next: Mark Packed";
    case "PACKED":
      return "Next: Label (bahar) + invoice (andar), then Mark Shipped";
    case "SHIPPED":
      return "Courier pickup ka wait — aap Delivered nahi dabate";
    case "OUT_FOR_DELIVERY":
      return "Customer OTP se deliver hoga";
    default:
      return null;
  }
}

export default function SellerOrdersPage() {
  return (
    <Suspense fallback={<div className="text-center py-16">Loading...</div>}>
      <OrdersContent />
    </Suspense>
  );
}

function OrdersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const listTopRef = useRef<HTMLDivElement>(null);

  const status = searchParams.get("status") || "";
  const rawDate = searchParams.get("date");
  const datePreset: DatePreset = isDatePreset(rawDate) ? rawDate : "all";
  const fromParam = searchParams.get("from") || "";
  const toParam = searchParams.get("to") || "";
  const pageFromUrl = Number.parseInt(searchParams.get("page") || "1", 10);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/seller/orders")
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

  const setParams = (updates: Record<string, string | null | undefined>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      const empty =
        !value ||
        (key === "page" && value === "1") ||
        (key === "date" && value === "all") ||
        (key === "status" && value === "");
      if (empty) params.delete(key);
      else params.set(key, value);
    }
    const qs = params.toString();
    router.replace(qs ? `/seller/orders?${qs}` : "/seller/orders", { scroll: false });
  };

  const setDatePreset = (next: DatePreset) => {
    if (next === "custom") {
      setParams({ date: "custom", page: "1", from: fromParam || todayYmd(), to: toParam || todayYmd() });
      return;
    }
    setParams({ date: next, from: null, to: null, page: "1" });
  };

  const filtered = useMemo(
    () =>
      orders.filter(
        (item) =>
          matchesStatus(item.order.status, status) &&
          inDateRange(item.order.createdAt, datePreset, fromParam, toParam)
      ),
    [orders, status, datePreset, fromParam, toParam]
  );

  const activeRange = rangeForPreset(datePreset, fromParam, toParam);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Number.isFinite(pageFromUrl) && pageFromUrl > 0 ? pageFromUrl : 1;
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const fromCount = filtered.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const toCount = Math.min(currentPage * PAGE_SIZE, filtered.length);

  const goToPage = (next: number) => {
    const clamped = Math.min(totalPages, Math.max(1, next));
    setParams({ page: String(clamped) });
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const updateStatus = async (orderItemId: string, newStatus: string) => {
    setBusyId(orderItemId);
    try {
      const res = await fetch("/api/seller/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderItemId, action: "update_status", status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify.error(data.error || "Failed to update status");
        return;
      }
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderItemId
            ? {
                ...o,
                awbCode: data.awbCode ?? o.awbCode,
                courierName: data.courierName ?? o.courierName,
                trackingUrl: data.trackingUrl ?? o.trackingUrl,
                labelUrl: data.labelUrl ?? o.labelUrl,
                shiprocketShipmentId: data.shiprocketShipmentId ?? o.shiprocketShipmentId,
                order: { ...o.order, status: newStatus },
              }
            : o
        )
      );
      notify.success(`Order marked as ${newStatus.replace(/_/g, " ").toLowerCase()}`);
    } finally {
      setBusyId(null);
    }
  };

  /** Localhost only — mimics delivery boy OTP → Shiprocket webhook → Delivered */
  const simulateCourierDelivered = async (orderItemId: string) => {
    setBusyId(orderItemId);
    try {
      const res = await fetch("/api/seller/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderItemId, action: "simulate_courier_delivered" }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify.error(data.error || "Simulation failed");
        return;
      }
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderItemId ? { ...o, order: { ...o.order, status: "DELIVERED" } } : o
        )
      );
    } finally {
      setBusyId(null);
    }
  };

  const downloadLabel = async (orderItemId: string) => {
    setBusyId(orderItemId);
    try {
      const res = await fetch("/api/seller/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderItemId, action: "download_label" }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify.error(data.error || "Failed to download label");
        return;
      }
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderItemId
            ? {
                ...o,
                labelDownloaded: true,
                awbCode: data.awbCode ?? o.awbCode,
                courierName: data.courierName ?? o.courierName,
                labelUrl: data.labelUrl ?? o.labelUrl,
                shiprocketShipmentId: data.shiprocketShipmentId ?? o.shiprocketShipmentId,
              }
            : o
        )
      );
      try {
        await openSellerPdf(`/api/seller/labels/${orderItemId}`);
      } catch (e) {
        notify.error(e instanceof Error ? e.message : "Could not open label PDF");
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <SellerPageHeader
        title="Orders"
        description="Har order pe next step dikhta hai. Buttons pe hover karke dekho kya karna hai."
        action={<SellerLearnButton tour="orders" label="Study orders" />}
      />

      <div
        data-tour="orders-howto"
        className="mb-4 rounded-xl border border-violet-100 bg-violet-50 px-4 py-3"
      >
        <p className="text-xs font-semibold uppercase tracking-wide text-violet-700 mb-2">
          Packing steps — buttons pe hover karke dekho kya karna hai
        </p>
        <div className="flex flex-wrap items-center gap-2 text-sm text-gray-700">
          {(
            [
              { label: "1. Packed", tour: "orders-pack" },
              { label: "2. Label — box ke upar", tour: "orders-label" },
              { label: "3. Invoice — box ke andar", tour: "orders-invoice" },
              { label: "4. Shipped", tour: "orders-ship" },
              { label: "Courier deliver karega", tour: undefined },
            ] as const
          ).map((step, i) => (
            <span key={step.label} className="inline-flex items-center gap-2">
              {i > 0 && <span className="text-violet-300">→</span>}
              <span
                data-tour={step.tour}
                className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold border border-violet-100"
              >
                {step.label}
              </span>
            </span>
          ))}
        </div>
      </div>

      <div className="mb-4 rounded-xl border border-gray-200 bg-white p-3 sm:p-4 space-y-3">
        <div className="flex gap-2 flex-wrap">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id || "all"}
              type="button"
              onClick={() => setParams({ status: tab.id, page: "1" })}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                status === tab.id
                  ? "bg-[#5c59e8] text-white border-[#5c59e8]"
                  : "bg-white text-gray-600 border-gray-200 hover:border-[#5c59e8]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2 flex-wrap">
          {DATE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setDatePreset(preset.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                datePreset === preset.id
                  ? "bg-violet-50 text-[#5c59e8] border-[#5c59e8]"
                  : "bg-white text-gray-600 border-gray-200 hover:border-[#5c59e8]"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs text-gray-600">
            From
            <input
              type="date"
              value={activeRange.from}
              max={todayYmd()}
              onChange={(e) => {
                const nextFrom = e.target.value;
                const nextTo = activeRange.to || todayYmd();
                setParams({
                  date: "custom",
                  from: nextFrom,
                  to: nextFrom && nextTo && nextFrom > nextTo ? nextFrom : nextTo,
                  page: "1",
                });
              }}
              className="mt-1 block rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-[#5c59e8]"
            />
          </label>
          <label className="text-xs text-gray-600">
            To
            <input
              type="date"
              value={activeRange.to}
              min={activeRange.from || undefined}
              max={todayYmd()}
              onChange={(e) => {
                const nextTo = e.target.value;
                const nextFrom = activeRange.from || nextTo;
                setParams({
                  date: "custom",
                  from: nextTo && nextFrom && nextTo < nextFrom ? nextTo : nextFrom,
                  to: nextTo,
                  page: "1",
                });
              }}
              className="mt-1 block rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-[#5c59e8]"
            />
          </label>
          {(status || datePreset !== "all") && (
            <button
              type="button"
              onClick={() => setParams({ status: "", date: "all", from: null, to: null, page: "1" })}
              className="text-xs font-semibold text-[#5c59e8] hover:underline pb-2"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="animate-spin text-[#5c59e8]" /></div>
      ) : orders.length === 0 ? (
        <SellerCard>
          <div className="text-center py-12">
            <Package size={48} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-700 font-medium">Abhi koi order nahi hai</p>
            <p className="text-sm text-gray-500 mt-1">Naya order aate hi yahan dikhega.</p>
          </div>
        </SellerCard>
      ) : filtered.length === 0 ? (
        <SellerCard>
          <div className="text-center py-12">
            <Package size={48} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-700 font-medium">Is filter / date me koi order nahi hai</p>
            <p className="text-sm text-gray-500 mt-1">Date range badlo, ya Clear filters dabao.</p>
            <button
              type="button"
              onClick={() => setParams({ status: "", date: "all", from: null, to: null, page: "1" })}
              className="mt-3 text-sm font-semibold text-[#5c59e8] hover:underline"
            >
              Clear filters
            </button>
          </div>
        </SellerCard>
      ) : (
        <div ref={listTopRef} className="space-y-3 scroll-mt-4">
          <p className="text-xs text-gray-500">
            Showing {fromCount}–{toCount} of {filtered.length} {filtered.length === 1 ? "order" : "orders"}
            {totalPages > 1 ? ` · Page ${currentPage} of ${totalPages}` : ""}
          </p>
          {paged.map((item) => {
            const hint = nextStepHint(item.order.status);
            const showAdvance =
              canSellerAdvanceStatus(item.order.status) &&
              !(item.order.status === "SHIPPED" && !isMockShipment(item));
            const packTour = item.order.status === "CONFIRMED";
            const shipTour = item.order.status === "PACKED";
            return (
            <SellerCard key={item.id} className="hover:border-violet-200 transition-colors">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="w-16 h-16 bg-gray-50 rounded-lg flex-shrink-0 relative">
                  {item.product.images[0] && (
                    <Image src={item.product.images[0].url} alt="" fill className="object-contain p-1" unoptimized />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-gray-800">{item.product.name}</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {item.order.orderNumber} · Qty: {item.quantity} · {formatPrice(item.price * item.quantity)}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Placed{" "}
                        {new Date(item.order.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        {item.order.user.name} · {item.order.address.city} - {item.order.address.pincode}
                      </p>
                      {item.awbCode && (
                        <p className="text-xs text-gray-700 mt-1.5 font-medium">
                          AWB: {item.awbCode}
                          {item.courierName ? ` · ${item.courierName}` : ""}
                        </p>
                      )}
                      {item.order.estimatedDeliveryAt && (
                        <p className="text-xs text-[#5c59e8] mt-1 font-medium">
                          EDD:{" "}
                          {new Date(item.order.estimatedDeliveryAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>
                      )}
                      {hint && (
                        <p className="text-xs text-violet-700 mt-1.5 font-medium">{hint}</p>
                      )}
                    </div>
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${statusColors[item.order.status] || "bg-gray-100"}`}>
                      {getTrackingHeadline(item.order.status, item.order.estimatedDeliveryAt)}
                    </span>
                  </div>
                  <div className="flex gap-2 mt-3 flex-wrap">
                    {showAdvance && (
                      <SellerHintButton
                        hint={
                          item.order.status === "CONFIRMED"
                            ? "Product pack karke Packed dabao — isse AWB aur label ready hota hai."
                            : item.order.status === "PACKED"
                              ? "Label + invoice laga chuke ho to Shipped dabao. Courier pickup karega."
                              : "Out for delivery courier update karta hai — test mode me aap dabha sakte ho."
                        }
                        disabled={busyId === item.id}
                        data-tour={packTour ? "orders-pack" : shipTour ? "orders-ship" : undefined}
                        onClick={() => {
                          const next = getNextSellerStatus(item.order.status);
                          if (next) updateStatus(item.id, next);
                        }}
                        className="text-xs bg-[#5c59e8] text-white px-3.5 py-2 rounded-lg font-semibold shadow-sm disabled:opacity-60"
                      >
                        {busyId === item.id
                          ? "Updating…"
                          : SELLER_STATUS_ACTION[item.order.status as keyof typeof SELLER_STATUS_ACTION]}
                      </SellerHintButton>
                    )}
                    {item.order.status === "SHIPPED" && !isMockShipment(item) && (
                      <p className="text-xs text-gray-500 self-center">
                        Waiting for courier pickup / out for delivery
                      </p>
                    )}
                    {item.order.status === "OUT_FOR_DELIVERY" && isMockShipment(item) && (
                      <SellerHintButton
                        hint="Localhost test: courier ne OTP verify kiya, order Delivered ho jayega."
                        disabled={busyId === item.id}
                        onClick={() => simulateCourierDelivered(item.id)}
                        className="text-xs border border-dashed border-orange-400 text-orange-800 bg-orange-50 px-3 py-1.5 rounded-lg font-medium disabled:opacity-60"
                      >
                        {busyId === item.id ? "Simulating…" : "Test: courier OTP delivered"}
                      </SellerHintButton>
                    )}
                    {(item.awbCode || item.order.status === "CONFIRMED" || item.order.status === "PACKED") && (
                      <SellerHintButton
                        data-tour="orders-label"
                        hint="PDF print karo, dotted line se kaato, box ke UPAR chipkao. Barcode pe tape mat lagana."
                        disabled={busyId === item.id}
                        onClick={() => downloadLabel(item.id)}
                        className="text-xs border border-gray-200 text-gray-700 px-3 py-2 rounded-lg font-medium inline-flex items-center gap-1 hover:border-[#5c59e8] hover:bg-violet-50 disabled:opacity-60"
                      >
                        <Download size={12} />
                        {item.labelDownloaded ? "Print label again" : "Print label (bahar)"}
                      </SellerHintButton>
                    )}
                    {item.order.status !== "PENDING" &&
                      item.order.status !== "CANCELLED" &&
                      item.order.status !== "RETURNED" && (
                      <SellerHintButton
                        data-tour="orders-invoice"
                        tooltipAlign="right"
                        hint="Invoice print karke box ke ANDAR rakho. Bahar mat chipkao — woh customer ke liye bill hai."
                        onClick={async () => {
                          try {
                            await openSellerPdf(`/api/seller/invoices/${item.id}`);
                          } catch (e) {
                            notify.error(e instanceof Error ? e.message : "Could not open invoice");
                          }
                        }}
                        className="text-xs border border-gray-200 text-gray-700 px-3 py-2 rounded-lg font-medium inline-flex items-center gap-1 hover:border-[#5c59e8] hover:bg-violet-50"
                      >
                        <FileText size={12} />
                        Print invoice (andar)
                      </SellerHintButton>
                    )}
                  </div>
                </div>
              </div>
            </SellerCard>
            );
          })}
          {totalPages > 1 && (
            <nav
              className="flex flex-wrap items-center justify-between gap-3 pt-2 pb-2"
              aria-label="Orders pagination"
            >
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => goToPage(currentPage - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:border-[#5c59e8] disabled:opacity-40 disabled:hover:border-gray-200"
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
                          ? "bg-[#5c59e8] text-white"
                          : "bg-white border border-gray-200 text-gray-700 hover:border-[#5c59e8]"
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
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:border-[#5c59e8] disabled:opacity-40 disabled:hover:border-gray-200"
              >
                Next <ChevronRight size={16} />
              </button>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}
