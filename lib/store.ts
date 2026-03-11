"use client";

import { useState, useEffect, useCallback } from "react";
import { Expense, Budget } from "./types";
import { v4 as uuidv4 } from "uuid";

const EXPENSES_KEY = "expense_tracker_expenses";
const BUDGETS_KEY = "expense_tracker_budgets";

function loadFromStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveToStorage<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(value));
}

// Seed demo data if empty
function getSeedExpenses(): Expense[] {
  const now = new Date();
  const month = now.getMonth();
  const year = now.getFullYear();

  const make = (
    title: string,
    amount: number,
    category: Expense["category"],
    day: number,
    notes?: string
  ): Expense => ({
    id: uuidv4(),
    title,
    amount,
    category,
    date: new Date(year, month, day).toISOString().split("T")[0],
    notes,
  });

  return [
    make("Grocery Shopping", 85.5, "Food & Dining", 2),
    make("Netflix Subscription", 15.99, "Entertainment", 1),
    make("Electricity Bill", 120.0, "Utilities", 5),
    make("Uber Ride", 18.5, "Transportation", 6),
    make("Restaurant Dinner", 62.0, "Food & Dining", 7),
    make("Amazon Purchase", 45.99, "Shopping", 8),
    make("Gym Membership", 40.0, "Healthcare", 1),
    make("Coffee Shop", 12.5, "Food & Dining", 9),
    make("Gas", 55.0, "Transportation", 10),
    make("Movie Tickets", 30.0, "Entertainment", 11),
    make("Rent", 1400.0, "Housing", 1, "Monthly rent"),
    make("Internet Bill", 60.0, "Utilities", 3),
    make("Doctor Visit", 150.0, "Healthcare", 12),
    make("Books", 35.0, "Education", 13),
    make("Flight Tickets", 320.0, "Travel", 14),
  ];
}

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const stored = loadFromStorage<Expense[]>(EXPENSES_KEY, []);
    if (stored.length === 0) {
      const seed = getSeedExpenses();
      saveToStorage(EXPENSES_KEY, seed);
      setExpenses(seed);
    } else {
      setExpenses(stored);
    }
    setLoaded(true);
  }, []);

  const addExpense = useCallback((data: Omit<Expense, "id">) => {
    setExpenses((prev) => {
      const updated = [{ ...data, id: uuidv4() }, ...prev];
      saveToStorage(EXPENSES_KEY, updated);
      return updated;
    });
  }, []);

  const updateExpense = useCallback((id: string, data: Omit<Expense, "id">) => {
    setExpenses((prev) => {
      const updated = prev.map((e) => (e.id === id ? { ...data, id } : e));
      saveToStorage(EXPENSES_KEY, updated);
      return updated;
    });
  }, []);

  const deleteExpense = useCallback((id: string) => {
    setExpenses((prev) => {
      const updated = prev.filter((e) => e.id !== id);
      saveToStorage(EXPENSES_KEY, updated);
      return updated;
    });
  }, []);

  return { expenses, loaded, addExpense, updateExpense, deleteExpense };
}

export function useBudgets() {
  const [budgets, setBudgets] = useState<Budget[]>([]);

  useEffect(() => {
    setBudgets(loadFromStorage<Budget[]>(BUDGETS_KEY, []));
  }, []);

  const setBudget = useCallback((budget: Budget) => {
    setBudgets((prev) => {
      const exists = prev.find((b) => b.category === budget.category);
      const updated = exists
        ? prev.map((b) => (b.category === budget.category ? budget : b))
        : [...prev, budget];
      saveToStorage(BUDGETS_KEY, updated);
      return updated;
    });
  }, []);

  const deleteBudget = useCallback((category: Budget["category"]) => {
    setBudgets((prev) => {
      const updated = prev.filter((b) => b.category !== category);
      saveToStorage(BUDGETS_KEY, updated);
      return updated;
    });
  }, []);

  return { budgets, setBudget, deleteBudget };
}
