"use client";

import { useState, useMemo } from "react";
import {
  Button,
  Input,
  Chip,
  Skeleton,
  Card,
  CardBody,
  Tooltip,
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownItem,
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
} from "@nextui-org/react";
import type { SortDescriptor } from "@react-types/shared";
import { useExpenses } from "@/lib/store";
import { Expense, CATEGORIES, CATEGORY_COLORS, CATEGORY_ICONS, Category } from "@/lib/types";
import { ExpenseForm } from "@/components/ExpenseForm";
import {
  DatePreset,
  DATE_PRESETS,
  getDateBounds,
  formatDateLabel,
  formatShortDate,
  exportToCSV,
} from "@/lib/utils";

type ViewMode = "timeline" | "grid" | "table";
type SortField = "date" | "amount" | "title" | "category";
type SortDir = "asc" | "desc";

export default function ExpensesPage() {
  const { expenses, loaded, addExpense, updateExpense, deleteExpense } = useExpenses();

  // View & form state
  const [viewMode, setViewMode] = useState<ViewMode>("timeline");
  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Expense | null>(null);

  // Filters
  const [datePreset, setDatePreset] = useState<DatePreset>("this_month");
  const [selectedCats, setSelectedCats] = useState<Set<Category>>(new Set());
  const [search, setSearch] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");

  // Sorting
  const [sortField, setSortField] = useState<SortField>("date");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  // Table sort descriptor (for NextUI Table)
  const [tableSortDesc, setTableSortDesc] = useState<SortDescriptor>({
    column: "date",
    direction: "descending",
  });

  const toggleCategory = (cat: Category) => {
    setSelectedCats((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const filtered = useMemo(() => {
    let list = [...expenses];

    // Date range
    const bounds = getDateBounds(datePreset);
    if (bounds.start) list = list.filter((e) => e.date >= bounds.start!);
    if (bounds.end) list = list.filter((e) => e.date <= bounds.end!);

    // Categories
    if (selectedCats.size > 0)
      list = list.filter((e) => selectedCats.has(e.category));

    // Search
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q) ||
          (e.notes || "").toLowerCase().includes(q)
      );
    }

    // Amount range
    if (minAmount && !isNaN(Number(minAmount)))
      list = list.filter((e) => e.amount >= Number(minAmount));
    if (maxAmount && !isNaN(Number(maxAmount)))
      list = list.filter((e) => e.amount <= Number(maxAmount));

    // Sort
    const sf = viewMode === "table" ? (tableSortDesc.column as SortField) : sortField;
    const sd = viewMode === "table"
      ? tableSortDesc.direction === "ascending" ? "asc" : "desc"
      : sortDir;

    list.sort((a, b) => {
      let cmp = 0;
      if (sf === "date") cmp = a.date.localeCompare(b.date);
      else if (sf === "amount") cmp = a.amount - b.amount;
      else if (sf === "title") cmp = a.title.localeCompare(b.title);
      else if (sf === "category") cmp = a.category.localeCompare(b.category);
      return sd === "asc" ? cmp : -cmp;
    });

    return list;
  }, [expenses, datePreset, selectedCats, search, minAmount, maxAmount, sortField, sortDir, viewMode, tableSortDesc]);

  const totalFiltered = useMemo(() => filtered.reduce((s, e) => s + e.amount, 0), [filtered]);
  const avgFiltered = filtered.length ? totalFiltered / filtered.length : 0;

  // Timeline: group by date newest-first
  const grouped = useMemo(() => {
    const map = new Map<string, Expense[]>();
    const sorted = [...filtered].sort((a, b) => b.date.localeCompare(a.date));
    sorted.forEach((e) => {
      if (!map.has(e.date)) map.set(e.date, []);
      map.get(e.date)!.push(e);
    });
    return Array.from(map.entries());
  }, [filtered]);

  const handleEdit = (expense: Expense) => {
    setEditTarget(expense);
    setFormOpen(true);
  };

  const handleFormSave = (data: Omit<Expense, "id">) => {
    if (editTarget) {
      updateExpense(editTarget.id, data);
      setEditTarget(null);
    } else {
      addExpense(data);
    }
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortField(field); setSortDir("desc"); }
  };

  const hasActiveFilters =
    datePreset !== "this_month" ||
    selectedCats.size > 0 ||
    search.trim() !== "" ||
    minAmount !== "" ||
    maxAmount !== "";

  const clearFilters = () => {
    setDatePreset("this_month");
    setSelectedCats(new Set());
    setSearch("");
    setMinAmount("");
    setMaxAmount("");
  };

  const viewButtons: { key: ViewMode; icon: string; label: string }[] = [
    { key: "timeline", icon: "⏱", label: "Timeline" },
    { key: "grid", icon: "⊞", label: "Grid" },
    { key: "table", icon: "☰", label: "Table" },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Expenses</h1>
        </div>
        <div className="flex gap-2">
          <Tooltip content="Export to CSV">
            <Button
              variant="flat"
              size="sm"
              isDisabled={filtered.length === 0}
              onPress={() => exportToCSV(filtered)}
              startContent={<span>⬇</span>}
            >
              Export
            </Button>
          </Tooltip>
          <Button
            className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-medium shadow-lg shadow-violet-500/25"
            size="sm"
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

      {/* Filters Card */}
      <Card shadow="none" className="border border-white/5 bg-content1">
        <CardBody className="p-4 gap-4">
          {/* Row 1: Search + Amount range + View toggle */}
          <div className="flex flex-wrap gap-3 items-center">
            <Input
              placeholder="Search title, category, notes..."
              value={search}
              onValueChange={setSearch}
              variant="bordered"
              size="sm"
              className="flex-1 min-w-[180px]"
              startContent={<span className="text-default-400 text-sm">🔍</span>}
              isClearable
              onClear={() => setSearch("")}
            />
            <Input
              placeholder="Min $"
              type="number"
              value={minAmount}
              onValueChange={setMinAmount}
              variant="bordered"
              size="sm"
              className="w-24"
              startContent={<span className="text-default-400 text-xs">$</span>}
            />
            <span className="text-default-400 text-xs">–</span>
            <Input
              placeholder="Max $"
              type="number"
              value={maxAmount}
              onValueChange={setMaxAmount}
              variant="bordered"
              size="sm"
              className="w-24"
              startContent={<span className="text-default-400 text-xs">$</span>}
            />
            <div className="flex gap-1 ml-auto">
              {viewButtons.map((v) => (
                <Button
                  key={v.key}
                  size="sm"
                  variant={viewMode === v.key ? "solid" : "flat"}
                  color={viewMode === v.key ? "secondary" : "default"}
                  isIconOnly
                  onPress={() => setViewMode(v.key)}
                  title={v.label}
                >
                  <span className="text-base">{v.icon}</span>
                </Button>
              ))}
            </div>
          </div>

          {/* Row 2: Date presets */}
          <div className="flex flex-wrap gap-1.5">
            {DATE_PRESETS.map((p) => (
              <Chip
                key={p.key}
                size="sm"
                variant={datePreset === p.key ? "solid" : "bordered"}
                color={datePreset === p.key ? "secondary" : "default"}
                className={`cursor-pointer transition-all ${
                  datePreset !== p.key
                    ? "border-white/10 text-default-400 hover:border-violet-500/50 hover:text-violet-400"
                    : ""
                }`}
                onClick={() => setDatePreset(p.key)}
              >
                {p.label}
              </Chip>
            ))}
          </div>

          {/* Row 3: Category chips */}
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => {
              const active = selectedCats.has(cat);
              const color = CATEGORY_COLORS[cat];
              return (
                <Chip
                  key={cat}
                  size="sm"
                  variant={active ? "solid" : "bordered"}
                  className="cursor-pointer transition-all"
                  style={
                    active
                      ? { backgroundColor: color, color: "#fff", borderColor: color }
                      : { borderColor: `${color}44`, color: `${color}99` }
                  }
                  startContent={
                    <span className="text-xs mr-0.5">{CATEGORY_ICONS[cat]}</span>
                  }
                  onClick={() => toggleCategory(cat)}
                >
                  {cat}
                </Chip>
              );
            })}
            {selectedCats.size > 0 && (
              <Chip
                size="sm"
                variant="flat"
                className="cursor-pointer text-default-400"
                onClick={() => setSelectedCats(new Set())}
              >
                ✕ Clear
              </Chip>
            )}
          </div>

          {/* Sort row (non-table views) */}
          {viewMode !== "table" && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-default-500">Sort:</span>
              {(["date", "amount", "title", "category"] as SortField[]).map((f) => (
                <Chip
                  key={f}
                  size="sm"
                  variant={sortField === f ? "solid" : "flat"}
                  color={sortField === f ? "primary" : "default"}
                  className="cursor-pointer capitalize"
                  onClick={() => toggleSort(f)}
                >
                  {f} {sortField === f ? (sortDir === "asc" ? "↑" : "↓") : ""}
                </Chip>
              ))}
              {hasActiveFilters && (
                <Button
                  size="sm"
                  variant="light"
                  color="danger"
                  className="ml-auto text-xs h-7"
                  onPress={clearFilters}
                >
                  Clear all filters
                </Button>
              )}
            </div>
          )}
        </CardBody>
      </Card>

      {/* Stats bar */}
      {loaded && (
        <div className="grid grid-cols-3 gap-3">
          {[
            {
              label: "Total",
              value: `$${totalFiltered.toLocaleString("en-US", { minimumFractionDigits: 2 })}`,
              color: "text-violet-400",
            },
            {
              label: "Transactions",
              value: filtered.length.toString(),
              color: "text-blue-400",
            },
            {
              label: "Average",
              value: filtered.length ? `$${avgFiltered.toFixed(2)}` : "—",
              color: "text-emerald-400",
            },
          ].map((s) => (
            <Card
              key={s.label}
              shadow="none"
              className="border border-white/5 bg-content1"
            >
              <CardBody className="py-3 px-4 flex flex-row items-center justify-between">
                <span className="text-xs text-default-400">{s.label}</span>
                <span className={`text-sm font-bold tabular-nums ${s.color}`}>
                  {s.value}
                </span>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      {/* Content */}
      {!loaded ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card shadow="none" className="border border-white/5 bg-content1">
          <CardBody className="py-16 text-center">
            <p className="text-4xl mb-3">🔍</p>
            <p className="text-default-400 font-medium">No expenses found</p>
            <p className="text-default-500 text-sm mt-1">
              Try adjusting your filters
            </p>
            {hasActiveFilters && (
              <Button
                size="sm"
                color="secondary"
                variant="flat"
                className="mt-4 mx-auto"
                onPress={clearFilters}
              >
                Clear all filters
              </Button>
            )}
          </CardBody>
        </Card>
      ) : viewMode === "timeline" ? (
        /* ── TIMELINE VIEW ── */
        <div className="space-y-4">
          {grouped.map(([date, items]) => {
            const dayTotal = items.reduce((s, e) => s + e.amount, 0);
            return (
              <div key={date}>
                <div className="flex items-center justify-between mb-2 px-1">
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-violet-500" />
                    <span className="text-sm font-semibold text-default-300">
                      {formatDateLabel(date)}
                    </span>
                    <span className="text-xs text-default-500">
                      {items.length} item{items.length !== 1 ? "s" : ""}
                    </span>
                  </div>
                  <span className="text-sm font-bold text-violet-400 tabular-nums">
                    ${dayTotal.toFixed(2)}
                  </span>
                </div>
                <Card shadow="none" className="border border-white/5 bg-content1">
                  <CardBody className="p-2 gap-0">
                    {items.map((e, idx) => (
                      <TimelineRow
                        key={e.id}
                        expense={e}
                        onEdit={handleEdit}
                        onDelete={deleteExpense}
                        isLast={idx === items.length - 1}
                      />
                    ))}
                  </CardBody>
                </Card>
              </div>
            );
          })}
        </div>
      ) : viewMode === "grid" ? (
        /* ── GRID VIEW ── */
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((e) => (
            <GridCard
              key={e.id}
              expense={e}
              onEdit={handleEdit}
              onDelete={deleteExpense}
            />
          ))}
        </div>
      ) : (
        /* ── TABLE VIEW ── */
        <Card shadow="none" className="border border-white/5 bg-content1">
          <Table
            aria-label="Expenses table"
            sortDescriptor={tableSortDesc}
            onSortChange={setTableSortDesc}
            classNames={{
              wrapper: "bg-transparent shadow-none p-0",
              th: "bg-default-100/50 text-default-400 font-medium text-xs uppercase tracking-wider",
              td: "py-3",
            }}
          >
            <TableHeader>
              <TableColumn key="date" allowsSorting>Date</TableColumn>
              <TableColumn key="title" allowsSorting>Title</TableColumn>
              <TableColumn key="category" allowsSorting>Category</TableColumn>
              <TableColumn key="amount" allowsSorting>Amount</TableColumn>
              <TableColumn key="notes">Notes</TableColumn>
              <TableColumn key="actions"> </TableColumn>
            </TableHeader>
            <TableBody items={filtered}>
              {(item) => (
                <TableRow key={item.id} className="hover:bg-white/3 transition-colors">
                  <TableCell>
                    <span className="text-sm text-default-400 whitespace-nowrap">
                      {formatShortDate(item.date)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm font-medium">{item.title}</span>
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="sm"
                      variant="flat"
                      style={{
                        backgroundColor: `${CATEGORY_COLORS[item.category]}22`,
                        color: CATEGORY_COLORS[item.category],
                      }}
                      startContent={
                        <span className="text-xs">{CATEGORY_ICONS[item.category]}</span>
                      }
                    >
                      {item.category}
                    </Chip>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm font-bold tabular-nums text-rose-400">
                      ${item.amount.toFixed(2)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-default-400 max-w-[150px] truncate block">
                      {item.notes || "—"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1 justify-end">
                      <Button
                        size="sm"
                        isIconOnly
                        variant="light"
                        onPress={() => handleEdit(item)}
                        className="text-default-400 hover:text-default-200"
                      >
                        ✏️
                      </Button>
                      <Button
                        size="sm"
                        isIconOnly
                        variant="light"
                        color="danger"
                        onPress={() => deleteExpense(item.id)}
                      >
                        🗑️
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
      )}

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

/* ─── Sub-components ─────────────────────────────────── */

function TimelineRow({
  expense: e,
  onEdit,
  onDelete,
  isLast,
}: {
  expense: Expense;
  onEdit: (e: Expense) => void;
  onDelete: (id: string) => void;
  isLast: boolean;
}) {
  const color = CATEGORY_COLORS[e.category];
  const icon = CATEGORY_ICONS[e.category];
  return (
    <div
      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition-colors group ${
        !isLast ? "border-b border-white/5" : ""
      }`}
    >
      <div
        className="w-9 h-9 rounded-xl flex items-center justify-center text-base flex-shrink-0"
        style={{ background: `${color}22` }}
      >
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{e.title}</p>
        {e.notes && (
          <p className="text-xs text-default-500 truncate">{e.notes}</p>
        )}
      </div>
      <Chip
        size="sm"
        variant="flat"
        className="hidden sm:flex shrink-0"
        style={{
          backgroundColor: `${color}15`,
          color: `${color}cc`,
        }}
      >
        {e.category}
      </Chip>
      <span className="font-bold text-sm tabular-nums w-20 text-right shrink-0">
        ${e.amount.toFixed(2)}
      </span>
      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        <Button
          size="sm"
          isIconOnly
          variant="light"
          className="h-7 w-7 min-w-7 text-default-400"
          onPress={() => onEdit(e)}
        >
          <span className="text-xs">✏️</span>
        </Button>
        <Button
          size="sm"
          isIconOnly
          variant="light"
          color="danger"
          className="h-7 w-7 min-w-7"
          onPress={() => onDelete(e.id)}
        >
          <span className="text-xs">🗑️</span>
        </Button>
      </div>
    </div>
  );
}

function GridCard({
  expense: e,
  onEdit,
  onDelete,
}: {
  expense: Expense;
  onEdit: (e: Expense) => void;
  onDelete: (id: string) => void;
}) {
  const color = CATEGORY_COLORS[e.category];
  const icon = CATEGORY_ICONS[e.category];
  return (
    <Card
      shadow="none"
      className="border border-white/5 bg-content1 hover:border-white/10 transition-all group cursor-pointer"
      isPressable
      onPress={() => onEdit(e)}
    >
      <CardBody className="p-4">
        <div className="flex justify-between items-start mb-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
            style={{ background: `${color}22` }}
          >
            {icon}
          </div>
          <Dropdown>
            <DropdownTrigger>
              <Button
                isIconOnly
                size="sm"
                variant="light"
                className="opacity-0 group-hover:opacity-100 transition-opacity text-default-400 h-7 w-7 min-w-7"
                onClick={(e) => e.stopPropagation()}
              >
                ⋮
              </Button>
            </DropdownTrigger>
            <DropdownMenu>
              <DropdownItem key="edit" onPress={() => onEdit(e)}>
                Edit
              </DropdownItem>
              <DropdownItem
                key="delete"
                className="text-danger"
                color="danger"
                onPress={() => onDelete(e.id)}
              >
                Delete
              </DropdownItem>
            </DropdownMenu>
          </Dropdown>
        </div>
        <p className="font-semibold text-sm truncate mb-1">{e.title}</p>
        <p className="text-xs text-default-400 mb-3">
          {formatShortDate(e.date)}
        </p>
        <div className="flex justify-between items-center">
          <Chip
            size="sm"
            variant="flat"
            style={{
              backgroundColor: `${color}15`,
              color: `${color}cc`,
              fontSize: "11px",
            }}
          >
            {e.category}
          </Chip>
          <span
            className="text-lg font-bold tabular-nums"
            style={{ color }}
          >
            ${e.amount.toFixed(2)}
          </span>
        </div>
        {e.notes && (
          <p className="text-xs text-default-500 mt-2 truncate">{e.notes}</p>
        )}
      </CardBody>
    </Card>
  );
}
