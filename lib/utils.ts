import { Expense } from "./types";

export type DatePreset =
  | "today"
  | "this_week"
  | "this_month"
  | "last_month"
  | "last_3_months"
  | "this_year"
  | "all_time";

export const DATE_PRESETS: { key: DatePreset; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "this_week", label: "This Week" },
  { key: "this_month", label: "This Month" },
  { key: "last_month", label: "Last Month" },
  { key: "last_3_months", label: "3 Months" },
  { key: "this_year", label: "This Year" },
  { key: "all_time", label: "All Time" },
];

export function getDateBounds(preset: DatePreset): {
  start: string | null;
  end: string | null;
} {
  const now = new Date();
  const fmt = (d: Date) => d.toISOString().split("T")[0];
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (preset) {
    case "today":
      return { start: fmt(today), end: fmt(today) };
    case "this_week": {
      const dow = today.getDay();
      const start = new Date(today);
      start.setDate(today.getDate() - dow);
      return { start: fmt(start), end: fmt(today) };
    }
    case "this_month":
      return {
        start: fmt(new Date(now.getFullYear(), now.getMonth(), 1)),
        end: fmt(new Date(now.getFullYear(), now.getMonth() + 1, 0)), // last day of month
      };
    case "last_month":
      return {
        start: fmt(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
        end: fmt(new Date(now.getFullYear(), now.getMonth(), 0)),
      };
    case "last_3_months":
      return {
        start: fmt(new Date(now.getFullYear(), now.getMonth() - 2, 1)),
        end: fmt(today),
      };
    case "this_year":
      return {
        start: fmt(new Date(now.getFullYear(), 0, 1)),
        end: fmt(today),
      };
    case "all_time":
      return { start: null, end: null };
  }
}

export function formatDateLabel(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (date.getTime() === today.getTime()) return "Today";
  if (date.getTime() === yesterday.getTime()) return "Yesterday";

  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year:
      date.getFullYear() !== today.getFullYear() ? "numeric" : undefined,
  });
}

export function formatShortDate(dateStr: string): string {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function exportToCSV(expenses: Expense[]): void {
  const headers = ["Date", "Title", "Category", "Amount", "Notes"];
  const rows = expenses.map((e) => [
    e.date,
    `"${e.title.replace(/"/g, '""')}"`,
    e.category,
    e.amount.toFixed(2),
    `"${(e.notes || "").replace(/"/g, '""')}"`,
  ]);
  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `expenses_${new Date().toISOString().split("T")[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function getTrend(current: number, previous: number): {
  pct: number;
  up: boolean;
  label: string;
} {
  if (previous === 0) return { pct: 0, up: false, label: "No prior data" };
  const pct = ((current - previous) / previous) * 100;
  return {
    pct: Math.abs(pct),
    up: pct > 0,
    label: `${Math.abs(pct).toFixed(1)}% ${pct > 0 ? "more" : "less"} than last month`,
  };
}
