"use client";

import { useState, useMemo } from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Button,
  Input,
  Select,
  SelectItem,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Divider,
  Chip,
} from "@nextui-org/react";
import { useExpenses, useBudgets } from "@/lib/store";
import { Budget, CATEGORIES, CATEGORY_COLORS, CATEGORY_ICONS } from "@/lib/types";

export default function BudgetsPage() {
  const { expenses } = useExpenses();
  const { budgets, setBudget, deleteBudget } = useBudgets();
  const [modalOpen, setModalOpen] = useState(false);
  const [editBudget, setEditBudget] = useState<Budget | null>(null);
  const [category, setCategory] = useState<Budget["category"]>("Food & Dining");
  const [limit, setLimit] = useState("");
  const [error, setError] = useState("");

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const monthExpenses = useMemo(
    () =>
      expenses.filter((e) => {
        const d = new Date(e.date + "T00:00:00");
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      }),
    [expenses, currentMonth, currentYear]
  );

  const categoryTotals = useMemo(
    () =>
      monthExpenses.reduce<Record<string, number>>((acc, e) => {
        acc[e.category] = (acc[e.category] || 0) + e.amount;
        return acc;
      }, {}),
    [monthExpenses]
  );

  const openAdd = () => {
    setEditBudget(null);
    setCategory("Food & Dining");
    setLimit("");
    setError("");
    setModalOpen(true);
  };

  const openEdit = (b: Budget) => {
    setEditBudget(b);
    setCategory(b.category);
    setLimit(String(b.limit));
    setError("");
    setModalOpen(true);
  };

  const handleSave = () => {
    if (!limit || isNaN(Number(limit)) || Number(limit) <= 0) {
      setError("Enter a valid budget amount");
      return;
    }
    setBudget({ category, limit: parseFloat(Number(limit).toFixed(2)) });
    setModalOpen(false);
  };

  const usedCategories = new Set(budgets.map((b) => b.category));
  const availableCategories = editBudget
    ? CATEGORIES
    : CATEGORIES.filter((c) => !usedCategories.has(c));

  const totalBudgeted = budgets.reduce((s, b) => s + b.limit, 0);
  const totalSpent = budgets.reduce((s, b) => s + (categoryTotals[b.category] || 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Budgets</h1>
          <p className="text-default-400 text-sm mt-1">
            {now.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
          </p>
        </div>
        <Button
          color="primary"
          onPress={openAdd}
          isDisabled={availableCategories.length === 0}
          startContent={<span>+</span>}
        >
          Set Budget
        </Button>
      </div>

      {/* Summary */}
      {budgets.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          <Card shadow="sm">
            <CardBody className="p-4 text-center">
              <p className="text-xs text-default-400 mb-1">Total Budgeted</p>
              <p className="text-xl font-bold text-primary">${totalBudgeted.toFixed(2)}</p>
            </CardBody>
          </Card>
          <Card shadow="sm">
            <CardBody className="p-4 text-center">
              <p className="text-xs text-default-400 mb-1">Total Spent</p>
              <p className="text-xl font-bold text-danger">${totalSpent.toFixed(2)}</p>
            </CardBody>
          </Card>
          <Card shadow="sm">
            <CardBody className="p-4 text-center">
              <p className="text-xs text-default-400 mb-1">Remaining</p>
              <p
                className={`text-xl font-bold ${
                  totalBudgeted - totalSpent >= 0 ? "text-success" : "text-danger"
                }`}
              >
                ${(totalBudgeted - totalSpent).toFixed(2)}
              </p>
            </CardBody>
          </Card>
        </div>
      )}

      {/* Budget Cards */}
      {budgets.length === 0 ? (
        <Card shadow="sm">
          <CardBody className="py-16 text-center">
            <p className="text-4xl mb-3">🎯</p>
            <p className="text-default-400">No budgets set yet</p>
            <p className="text-default-300 text-sm mb-4">
              Set spending limits for your categories
            </p>
            <Button color="primary" size="sm" onPress={openAdd} className="mx-auto">
              Set First Budget
            </Button>
          </CardBody>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {budgets.map((budget) => {
            const spent = categoryTotals[budget.category] || 0;
            const remaining = budget.limit - spent;
            const pct = Math.min((spent / budget.limit) * 100, 100);
            const color = CATEGORY_COLORS[budget.category];
            const statusColor =
              pct >= 90 ? "danger" : pct >= 70 ? "warning" : "success";
            const barColor =
              pct >= 90 ? "bg-danger" : pct >= 70 ? "bg-warning" : "bg-success";

            return (
              <Card key={budget.category} shadow="sm">
                <CardHeader className="flex justify-between items-start pb-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-9 h-9 rounded-full flex items-center justify-center text-lg"
                      style={{
                        backgroundColor: `${color}22`,
                        border: `2px solid ${color}44`,
                      }}
                    >
                      {CATEGORY_ICONS[budget.category]}
                    </span>
                    <div>
                      <p className="font-semibold text-sm">{budget.category}</p>
                      <Chip size="sm" color={statusColor} variant="flat">
                        {pct >= 100
                          ? "Over budget"
                          : pct >= 90
                          ? "Almost full"
                          : pct >= 70
                          ? "Watch out"
                          : "On track"}
                      </Chip>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" variant="light" onPress={() => openEdit(budget)}>
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="light"
                      color="danger"
                      onPress={() => deleteBudget(budget.category)}
                    >
                      ✕
                    </Button>
                  </div>
                </CardHeader>
                <Divider />
                <CardBody className="pt-3 gap-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-default-400">Spent</span>
                    <span className="font-semibold text-danger">${spent.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-default-400">Budget</span>
                    <span className="font-semibold">${budget.limit.toFixed(2)}</span>
                  </div>
                  <div className="w-full bg-default-200 rounded-full h-3 mt-1">
                    <div
                      className={`h-3 rounded-full transition-all ${barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-default-400">
                    <span>{pct.toFixed(0)}% used</span>
                    <span
                      className={remaining < 0 ? "text-danger font-medium" : "text-success font-medium"}
                    >
                      {remaining < 0
                        ? `$${Math.abs(remaining).toFixed(2)} over`
                        : `$${remaining.toFixed(2)} left`}
                    </span>
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} placement="center">
        <ModalContent>
          <ModalHeader>{editBudget ? "Edit Budget" : "Set Budget"}</ModalHeader>
          <ModalBody className="gap-4">
            <Select
              label="Category"
              selectedKeys={[category]}
              onSelectionChange={(keys) => {
                const val = Array.from(keys)[0] as Budget["category"];
                if (val) setCategory(val);
              }}
              variant="bordered"
              isDisabled={!!editBudget}
            >
              {(editBudget ? CATEGORIES : availableCategories).map((cat) => (
                <SelectItem key={cat} textValue={cat}>
                  {CATEGORY_ICONS[cat]} {cat}
                </SelectItem>
              ))}
            </Select>
            <Input
              label="Monthly Limit ($)"
              placeholder="0.00"
              type="number"
              min="0"
              step="0.01"
              value={limit}
              onValueChange={(v) => {
                setLimit(v);
                setError("");
              }}
              isInvalid={!!error}
              errorMessage={error}
              variant="bordered"
              startContent={<span className="text-default-400 text-sm">$</span>}
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button color="primary" onPress={handleSave}>
              {editBudget ? "Update" : "Set Budget"}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}
