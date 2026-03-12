"use client";

import { useMemo, useState } from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Button,
  Divider,
  Skeleton,
  Chip,
} from "@nextui-org/react";
import { useExpenses, useBudgets } from "@/lib/store";
import {
  CATEGORY_COLORS,
  CATEGORY_ICONS,
  Category,
  Expense,
} from "@/lib/types";
import { CategoryPieChart, DailyBarChart } from "@/components/Charts";
import { ExpenseForm } from "@/components/ExpenseForm";
import { getTrend } from "@/lib/utils";

export default function Dashboard() {
  const { expenses, loaded, addExpense, updateExpense, deleteExpense } =
    useExpenses();
  const { budgets } = useBudgets();
  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Expense | null>(null);

  const now = new Date();
  const cm = now.getMonth();
  const cy = now.getFullYear();
  const daysInMonth = new Date(cy, cm + 1, 0).getDate();
  const dayOfMonth = now.getDate();

  const monthExpenses = useMemo(
    () =>
      expenses.filter((e) => {
        const d = new Date(e.date + "T00:00:00");
        return d.getMonth() === cm && d.getFullYear() === cy;
      }),
    [expenses, cm, cy]
  );

  const lastMonthExpenses = useMemo(
    () =>
      expenses.filter((e) => {
        const d = new Date(e.date + "T00:00:00");
        const lm = cm === 0 ? 11 : cm - 1;
        const ly = cm === 0 ? cy - 1 : cy;
        return d.getMonth() === lm && d.getFullYear() === ly;
      }),
    [expenses, cm, cy]
  );

  const totalMonth = useMemo(
    () => monthExpenses.reduce((s, e) => s + e.amount, 0),
    [monthExpenses]
  );

  const totalLastMonth = useMemo(
    () => lastMonthExpenses.reduce((s, e) => s + e.amount, 0),
    [lastMonthExpenses]
  );

  const trend = getTrend(totalMonth, totalLastMonth);

  const categoryTotals = useMemo(() => {
    return monthExpenses.reduce<Record<string, number>>((acc, e) => {
      acc[e.category] = (acc[e.category] || 0) + e.amount;
      return acc;
    }, {});
  }, [monthExpenses]);

  const categoryRanked = useMemo(
    () =>
      Object.entries(categoryTotals)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6),
    [categoryTotals]
  );

  const topCategory = categoryRanked[0] ?? null;

  const avgPerTx = monthExpenses.length
    ? totalMonth / monthExpenses.length
    : 0;

  const biggestExpense = useMemo(
    () =>
      monthExpenses.length
        ? monthExpenses.reduce((max, e) => (e.amount > max.amount ? e : max))
        : null,
    [monthExpenses]
  );

  const dailyAvg = dayOfMonth > 0 ? totalMonth / dayOfMonth : 0;
  const projectedMonth = dailyAvg * daysInMonth;

  const recentExpenses = useMemo(
    () => [...expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5),
    [expenses]
  );

  const handleEdit = (expense: Expense) => {
    setEditTarget(expense);
    setFormOpen(true);
  };

  const handleExport = () => {
    const rows = [
      ["Date", "Category", "Amount", "Description"],
      ...expenses.map((e) => [e.date, e.category, e.amount.toFixed(2), e.title]),
    ];
    const csv = rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "expenses.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFormSave = (data: Omit<Expense, "id">) => {
    if (editTarget) {
      updateExpense(editTarget.id, data);
      setEditTarget(null);
    } else {
      addExpense(data);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-default-400">
          {now.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        </h1>
        <div className="flex gap-2">
          <Button
            variant="bordered"
            className="border-white/10 text-default-400 font-medium"
            onPress={handleExport}
            startContent={<span className="text-base leading-none">↓</span>}
          >
            Export CSV
          </Button>
          <Button
            className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-medium shadow-lg shadow-violet-500/25"
            onPress={() => {
              setEditTarget(null);
              setFormOpen(true);
            }}
            startContent={<span className="text-lg leading-none">+</span>}
          >
            Add Expense
          </Button>
        </div>
      </div>

      {/* Hero Card */}
      {loaded ? (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-700 via-indigo-700 to-blue-700 p-6 text-white shadow-2xl shadow-violet-500/20">
          <div className="absolute -top-12 -right-12 w-48 h-48 bg-white/10 rounded-full blur-xl" />
          <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-white/10 rounded-full blur-xl" />
          <div className="relative">
            <p className="text-white/60 text-xs font-semibold uppercase tracking-widest">
              Total Spent This Month
            </p>
            <p className="text-5xl font-bold mt-2 tracking-tight">
              ${totalMonth.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </p>
            <div className="flex flex-wrap gap-6 mt-5">
              <div>
                <p className="text-white/50 text-xs">Transactions</p>
                <p className="text-white font-semibold text-lg">
                  {monthExpenses.length}
                </p>
              </div>
              <div>
                <p className="text-white/50 text-xs">Daily Average</p>
                <p className="text-white font-semibold text-lg">
                  ${dailyAvg.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-white/50 text-xs">Projected Total</p>
                <p className="text-white font-semibold text-lg">
                  ${projectedMonth.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                </p>
              </div>
              {totalLastMonth > 0 && (
                <div>
                  <p className="text-white/50 text-xs">vs Last Month</p>
                  <p
                    className={`font-semibold text-lg ${
                      trend.up ? "text-red-300" : "text-green-300"
                    }`}
                  >
                    {trend.up ? "↑" : "↓"} {trend.pct.toFixed(1)}%
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <Skeleton className="h-44 rounded-2xl" />
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          {
            label: "Avg / Transaction",
            value: `$${avgPerTx.toFixed(2)}`,
            icon: "📊",
            sub: `${monthExpenses.length} transactions`,
            accent: "#8b5cf6",
          },
          {
            label: "Top Category",
            value: topCategory
              ? CATEGORY_ICONS[topCategory[0] as Category]
              : "—",
            valueText: topCategory ? topCategory[0].split(" ")[0] : "None",
            icon: "🏆",
            sub: topCategory ? `$${topCategory[1].toFixed(2)}` : "No data",
            accent: topCategory
              ? CATEGORY_COLORS[topCategory[0] as Category]
              : "#6b7280",
          },
          {
            label: "Biggest Expense",
            value: biggestExpense ? `$${biggestExpense.amount.toFixed(2)}` : "—",
            icon: "💥",
            sub: biggestExpense ? biggestExpense.title : "No data",
            accent: "#f59e0b",
          },
          {
            label: "Days Remaining",
            value: String(daysInMonth - dayOfMonth),
            icon: "📅",
            sub: `of ${daysInMonth} days`,
            accent: "#10b981",
          },
        ].map((s) => (
          <Card
            key={s.label}
            shadow="none"
            className="border border-white/5 bg-content1"
          >
            <CardBody className="p-4">
              {loaded ? (
                <>
                  <div className="flex justify-between items-start mb-3">
                    <span
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-lg"
                      style={{ background: `${s.accent}22` }}
                    >
                      {s.icon}
                    </span>
                    <span
                      className="text-xs font-medium"
                      style={{ color: s.accent }}
                    >
                      ●
                    </span>
                  </div>
                  <p className="text-default-400 text-xs font-medium mb-1">
                    {s.label}
                  </p>
                  <p className="text-lg font-bold text-foreground">
                    {"valueText" in s ? s.value + " " + s.valueText : s.value}
                  </p>
                  <p className="text-xs text-default-500 mt-0.5 truncate">
                    {s.sub}
                  </p>
                </>
              ) : (
                <div className="space-y-2">
                  <Skeleton className="h-9 w-9 rounded-xl" />
                  <Skeleton className="h-3 w-24 rounded" />
                  <Skeleton className="h-5 w-20 rounded" />
                </div>
              )}
            </CardBody>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card shadow="none" className="border border-white/5 bg-content1">
          <CardHeader className="pb-0 px-5 pt-4">
            <p className="font-semibold text-sm">Spending by Category</p>
          </CardHeader>
          <CardBody className="pt-2">
            {loaded ? (
              <CategoryPieChart expenses={monthExpenses} />
            ) : (
              <Skeleton className="h-[260px] rounded-xl" />
            )}
          </CardBody>
        </Card>

        <Card shadow="none" className="border border-white/5 bg-content1">
          <CardHeader className="pb-0 px-5 pt-4">
            <p className="font-semibold text-sm">Daily Spending</p>
          </CardHeader>
          <CardBody className="pt-2">
            {loaded ? (
              <DailyBarChart expenses={monthExpenses} />
            ) : (
              <Skeleton className="h-[260px] rounded-xl" />
            )}
          </CardBody>
        </Card>
      </div>

      {/* Category Breakdown */}
      {loaded && categoryRanked.length > 0 && (
        <Card shadow="none" className="border border-white/5 bg-content1">
          <CardHeader className="px-5 pt-4 pb-2">
            <p className="font-semibold text-sm">Category Breakdown</p>
          </CardHeader>
          <Divider className="opacity-20" />
          <CardBody className="px-5 py-4 gap-3">
            {categoryRanked.map(([cat, amount]) => {
              const color = CATEGORY_COLORS[cat as Category];
              const pct = (amount / totalMonth) * 100;
              return (
                <div key={cat} className="group">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-base">
                        {CATEGORY_ICONS[cat as Category]}
                      </span>
                      <span className="text-sm font-medium">{cat}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-default-400">
                        {pct.toFixed(1)}%
                      </span>
                      <span
                        className="text-sm font-semibold w-20 text-right"
                        style={{ color }}
                      >
                        ${amount.toFixed(2)}
                      </span>
                    </div>
                  </div>
                  <div className="w-full bg-default-100 rounded-full h-1.5">
                    <div
                      className="h-1.5 rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: color }}
                    />
                  </div>
                </div>
              );
            })}
          </CardBody>
        </Card>
      )}

      {/* Budget Progress */}
      {loaded && budgets.length > 0 && (
        <Card shadow="none" className="border border-white/5 bg-content1">
          <CardHeader className="px-5 pt-4 pb-2 flex justify-between items-center">
            <p className="font-semibold text-sm">Budget Status</p>
            <a href="/budgets" className="text-violet-400 text-xs hover:underline">
              Manage →
            </a>
          </CardHeader>
          <Divider className="opacity-20" />
          <CardBody className="px-5 py-4 gap-3">
            {budgets.map((budget) => {
              const spent = categoryTotals[budget.category] || 0;
              const pct = Math.min((spent / budget.limit) * 100, 100);
              const over = spent > budget.limit;
              const barColor = pct >= 90 ? "#f43f5e" : pct >= 70 ? "#f59e0b" : "#10b981";
              return (
                <div key={budget.category}>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="flex items-center gap-1.5 font-medium">
                      {CATEGORY_ICONS[budget.category]} {budget.category}
                    </span>
                    <span className={over ? "text-rose-400 font-semibold" : "text-default-400"}>
                      ${spent.toFixed(2)} / ${budget.limit.toFixed(2)}
                      {over && " ⚠️"}
                    </span>
                  </div>
                  <div className="w-full bg-default-100 rounded-full h-2">
                    <div
                      className="h-2 rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: barColor }}
                    />
                  </div>
                </div>
              );
            })}
          </CardBody>
        </Card>
      )}

      {/* Recent Expenses */}
      <Card shadow="none" className="border border-white/5 bg-content1">
        <CardHeader className="px-5 pt-4 pb-2 flex justify-between items-center">
          <p className="font-semibold text-sm">Recent Transactions</p>
          <a href="/expenses" className="text-violet-400 text-xs hover:underline">
            View all →
          </a>
        </CardHeader>
        <Divider className="opacity-20" />
        <CardBody className="px-4 py-3 gap-1">
          {loaded ? (
            recentExpenses.length > 0 ? (
              recentExpenses.map((e) => {
                const color = CATEGORY_COLORS[e.category];
                const icon = CATEGORY_ICONS[e.category];
                return (
                  <div
                    key={e.id}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition-colors group cursor-pointer"
                    onClick={() => handleEdit(e)}
                  >
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-base flex-shrink-0"
                      style={{ background: `${color}22` }}
                    >
                      {icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{e.title}</p>
                      <p className="text-xs text-default-400">
                        {new Date(e.date + "T00:00:00").toLocaleDateString(
                          "en-US",
                          { month: "short", day: "numeric" }
                        )}
                        {" · "}
                        <span style={{ color }}>{e.category}</span>
                      </p>
                    </div>
                    <span className="font-semibold text-sm tabular-nums">
                      ${e.amount.toFixed(2)}
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="py-12 text-center text-default-400">
                <p className="text-3xl mb-2">💸</p>
                <p>No expenses yet. Add your first one!</p>
              </div>
            )
          ) : (
            Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-14 rounded-xl" />
            ))
          )}
        </CardBody>
      </Card>

      <ExpenseForm
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditTarget(null);
        }}
        onSave={handleFormSave}
        expense={editTarget}
      />
    </div>
  );
}
