"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { GraduationCap, X } from "lucide-react";
import {
  SELLER_TOURS,
  SELLER_TOUR_EVENT,
  SELLER_TOUR_STORAGE_KEY,
  type SellerTourId,
} from "@/lib/seller-learning";

type Rect = { top: number; left: number; width: number; height: number };

function visibleTarget(id: string): HTMLElement | null {
  const nodes = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${id}"]`));
  const visible = nodes.filter((el) => {
    const r = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);
    return r.width > 8 && r.height > 8 && style.visibility !== "hidden" && style.display !== "none";
  });
  return visible.find((el) => el.tagName === "BUTTON") || visible[0] || null;
}

function tooltipStyle(rect: Rect | null) {
  if (!rect) {
    return {
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
      width: "min(420px, calc(100vw - 24px))",
    } as const;
  }

  const gap = 12;
  const width = Math.min(380, window.innerWidth - 24);
  const spaceRight = window.innerWidth - (rect.left + rect.width);
  const spaceBottom = window.innerHeight - (rect.top + rect.height);

  if (spaceRight > width + 24 && rect.left < 280) {
    return {
      top: Math.max(12, Math.min(rect.top, window.innerHeight - 280)),
      left: rect.left + rect.width + gap,
      width,
    } as const;
  }

  if (spaceBottom > 220) {
    return {
      top: rect.top + rect.height + gap,
      left: Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)),
      width,
    } as const;
  }

  return {
    top: Math.max(12, rect.top - 220),
    left: Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)),
    width,
  } as const;
}

export function SellerLearningTour() {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [tourId, setTourId] = useState<SellerTourId>("hub");
  const [rect, setRect] = useState<Rect | null>(null);

  const steps = SELLER_TOURS[tourId];
  const step = steps[index];
  const total = steps.length;

  const measure = useCallback(() => {
    const current = steps[index];
    if (!current?.target) {
      setRect(null);
      return;
    }
    const el = visibleTarget(current.target);
    if (!el) {
      setRect(null);
      return;
    }
    el.scrollIntoView({ block: "nearest", inline: "nearest" });
    const r = el.getBoundingClientRect();
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, [index, steps]);

  const finish = useCallback(() => {
    setOpen(false);
    setIndex(0);
    if (tourId === "hub") {
      try {
        localStorage.setItem(SELLER_TOUR_STORAGE_KEY, "done");
      } catch {
        /* ignore */
      }
    }
  }, [tourId]);

  const start = useCallback((id: SellerTourId = "hub") => {
    setTourId(id);
    setIndex(0);
    setOpen(true);
  }, []);

  useEffect(() => {
    const onStart = (event: Event) => {
      const id = (event as CustomEvent<{ tour?: SellerTourId }>).detail?.tour || "hub";
      start(id);
    };
    window.addEventListener(SELLER_TOUR_EVENT, onStart);
    return () => window.removeEventListener(SELLER_TOUR_EVENT, onStart);
  }, [start]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const path = window.location.pathname;
    const isHome = path === "/seller" || path === "/seller/dashboard";
    if (!isHome) return;
    try {
      if (localStorage.getItem(SELLER_TOUR_STORAGE_KEY) === "done") return;
    } catch {
      return;
    }
    const t = window.setTimeout(start, 600);
    return () => window.clearTimeout(t);
  }, [start]);

  useEffect(() => {
    if (!open) return;
    measure();
    const onResize = () => measure();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
  }, [open, measure]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      if (e.key === "ArrowRight") setIndex((i) => Math.min(total - 1, i + 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, finish, total]);

  if (!open || !step) return null;

  const pad = 8;
  const spot = rect
    ? {
        top: rect.top - pad,
        left: rect.left - pad,
        width: rect.width + pad * 2,
        height: rect.height + pad * 2,
      }
    : null;

  return (
    <div className="fixed inset-0 z-[400]" role="dialog" aria-modal="true" aria-labelledby="seller-tour-title">
      <div className="absolute inset-0 bg-[#0f1020]/60" onClick={finish} />
      {spot && (
        <div
          className="absolute rounded-xl pointer-events-none ring-2 ring-[#7c3aed] ring-offset-2 ring-offset-transparent"
          style={{
            top: spot.top,
            left: spot.left,
            width: spot.width,
            height: spot.height,
            boxShadow: "0 0 0 9999px rgba(15, 16, 32, 0.55)",
          }}
        />
      )}

      <div
        className="absolute bg-white rounded-2xl shadow-2xl border border-violet-100 p-4 sm:p-5"
        style={tooltipStyle(spot)}
      >
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex items-center gap-2">
            <span className="h-8 w-8 rounded-lg bg-violet-100 text-[#5c59e8] flex items-center justify-center">
              <GraduationCap size={16} />
            </span>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-violet-600">
              Step {index + 1} of {total}
            </p>
          </div>
          <button type="button" onClick={finish} className="text-gray-400 hover:text-gray-700 p-1" aria-label="Close tour">
            <X size={16} />
          </button>
        </div>
        <h2 id="seller-tour-title" className="text-base font-semibold text-gray-900">
          {step.title}
        </h2>
        <p className="text-sm text-gray-600 mt-1.5 leading-relaxed">{step.body}</p>
        {step.href && (
          <Link
            href={step.href}
            className="inline-block mt-3 text-sm font-semibold text-[#5c59e8] hover:underline"
          >
            {step.hrefLabel || "Open page"} →
          </Link>
        )}
        <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-gray-100">
          <button type="button" onClick={finish} className="text-xs text-gray-500 hover:text-gray-800">
            Skip
          </button>
          <div className="flex items-center gap-2">
            {index > 0 && (
              <button
                type="button"
                onClick={() => setIndex((i) => i - 1)}
                className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50"
              >
                Back
              </button>
            )}
            {index < total - 1 ? (
              <button
                type="button"
                onClick={() => setIndex((i) => i + 1)}
                className="px-4 py-1.5 text-sm rounded-lg bg-[#5c59e8] text-white font-semibold hover:bg-[#4a47c7]"
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                onClick={finish}
                className="px-4 py-1.5 text-sm rounded-lg bg-[#5c59e8] text-white font-semibold hover:bg-[#4a47c7]"
              >
                Done
              </button>
            )}
          </div>
        </div>
        <div className="flex gap-1 mt-3 justify-center">
          {steps.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIndex(i)}
              className={`h-1.5 rounded-full ${i === index ? "w-5 bg-[#5c59e8]" : "w-1.5 bg-gray-200"}`}
              aria-label={`Go to step ${i + 1}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function startSellerLearningTour(tour: SellerTourId = "hub") {
  window.dispatchEvent(new CustomEvent(SELLER_TOUR_EVENT, { detail: { tour } }));
}
