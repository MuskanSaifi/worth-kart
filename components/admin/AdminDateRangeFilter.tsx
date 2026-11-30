"use client";

import { useMemo, useState } from "react";
import { CalendarRange } from "lucide-react";
import {
  ADMIN_DATE_PRESETS,
  formatAdminDateRangeLabel,
  resolveAdminDateRange,
  type AdminDatePreset,
  type AdminDateRange,
} from "@/lib/admin-date-range";

export function useAdminDateRange() {
  const [preset, setPreset] = useState<AdminDatePreset>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const range = useMemo(
    () => resolveAdminDateRange(preset, from, to),
    [preset, from, to]
  );

  return { preset, setPreset, from, setFrom, to, setTo, range };
}

export function AdminDateRangeFilter({
  preset,
  setPreset,
  from,
  setFrom,
  to,
  setTo,
  range,
}: {
  preset: AdminDatePreset;
  setPreset: (preset: AdminDatePreset) => void;
  from: string;
  setFrom: (value: string) => void;
  to: string;
  setTo: (value: string) => void;
  range: AdminDateRange;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3 space-y-3">
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
        <CalendarRange size={14} className="text-primary" />
        Date range
        <span className="font-normal text-slate-400">· {formatAdminDateRangeLabel(range)}</span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {ADMIN_DATE_PRESETS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setPreset(item.id)}
            className={`text-xs px-3 py-1.5 rounded-lg font-semibold transition-colors ${
              preset === item.id
                ? "bg-primary text-white shadow-sm"
                : "bg-white border border-slate-200 text-slate-600 hover:border-primary/40 hover:text-primary"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {preset === "custom" && (
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs text-slate-500 font-medium flex items-center gap-2">
            From
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-800"
            />
          </label>
          <label className="text-xs text-slate-500 font-medium flex items-center gap-2">
            To
            <input
              type="date"
              value={to}
              min={from || undefined}
              onChange={(e) => setTo(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-800"
            />
          </label>
        </div>
      )}
    </div>
  );
}
