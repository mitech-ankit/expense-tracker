export type Category =
  | "Food & Dining"
  | "Transportation"
  | "Shopping"
  | "Entertainment"
  | "Healthcare"
  | "Housing"
  | "Education"
  | "Travel"
  | "Utilities"
  | "Other";

export const CATEGORIES: Category[] = [
  "Food & Dining",
  "Transportation",
  "Shopping",
  "Entertainment",
  "Healthcare",
  "Housing",
  "Education",
  "Travel",
  "Utilities",
  "Other",
];

export const CATEGORY_COLORS: Record<Category, string> = {
  "Food & Dining": "#f59e0b",
  Transportation: "#3b82f6",
  Shopping: "#ec4899",
  Entertainment: "#8b5cf6",
  Healthcare: "#10b981",
  Housing: "#6366f1",
  Education: "#f97316",
  Travel: "#06b6d4",
  Utilities: "#84cc16",
  Other: "#6b7280",
};

export const CATEGORY_ICONS: Record<Category, string> = {
  "Food & Dining": "🍽️",
  Transportation: "🚗",
  Shopping: "🛍️",
  Entertainment: "🎬",
  Healthcare: "🏥",
  Housing: "🏠",
  Education: "📚",
  Travel: "✈️",
  Utilities: "⚡",
  Other: "📦",
};

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: Category;
  date: string; // ISO date string
  notes?: string;
}

export interface Budget {
  category: Category;
  limit: number;
}
