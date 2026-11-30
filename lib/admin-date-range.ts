export type AdminDatePreset = "all" | "today" | "week" | "month" | "year" | "custom";

export type AdminDateRange = {
  start: Date | null;
  end: Date | null;
};

export const ADMIN_DATE_PRESETS: { id: AdminDatePreset; label: string }[] = [
  { id: "all", label: "All" },
  { id: "today", label: "Today" },
  { id: "week", label: "1 week" },
  { id: "month", label: "1 month" },
  { id: "year", label: "1 year" },
  { id: "custom", label: "Custom" },
];

function startOfDay(d: Date) {
  const next = new Date(d);
  next.setHours(0, 0, 0, 0);
  return next;
}

function endOfDay(d: Date) {
  const next = new Date(d);
  next.setHours(23, 59, 59, 999);
  return next;
}

function parseDateInput(value: string) {
  if (!value) return null;
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function resolveAdminDateRange(
  preset: AdminDatePreset,
  from = "",
  to = ""
): AdminDateRange {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  if (preset === "today") return { start: todayStart, end: todayEnd };
  if (preset === "week") {
    const start = startOfDay(now);
    start.setDate(start.getDate() - 6);
    return { start, end: todayEnd };
  }
  if (preset === "month") {
    const start = startOfDay(now);
    start.setDate(start.getDate() - 29);
    return { start, end: todayEnd };
  }
  if (preset === "year") {
    const start = startOfDay(now);
    start.setFullYear(start.getFullYear() - 1);
    return { start, end: todayEnd };
  }
  if (preset === "custom") {
    const start = parseDateInput(from);
    const end = parseDateInput(to);
    return {
      start: start ? startOfDay(start) : null,
      end: end ? endOfDay(end) : start ? todayEnd : null,
    };
  }
  return { start: null, end: null };
}

export function isInAdminDateRange(value: Date | string, range: AdminDateRange) {
  if (!range.start && !range.end) return true;
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return false;
  if (range.start && time < range.start.getTime()) return false;
  if (range.end && time > range.end.getTime()) return false;
  return true;
}

export function formatAdminDateRangeLabel(range: AdminDateRange) {
  if (!range.start && !range.end) return "All dates";
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  if (range.start && range.end) return `${fmt(range.start)} – ${fmt(range.end)}`;
  if (range.start) return `From ${fmt(range.start)}`;
  return `Until ${fmt(range.end!)}`;
}

export function prismaCreatedAtFilter(range: AdminDateRange) {
  if (!range.start && !range.end) return undefined;
  return {
    ...(range.start ? { gte: range.start } : {}),
    ...(range.end ? { lte: range.end } : {}),
  };
}
