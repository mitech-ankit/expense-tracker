"use client";

import { useState, useMemo } from "react";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Input,
  Chip,
  Divider,
  Checkbox,
  CheckboxGroup,
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
  Tabs,
  Tab,
} from "@nextui-org/react";
import { Expense, CATEGORIES, CATEGORY_ICONS, Category } from "@/lib/types";

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  expenses: Expense[];
}

type ExportFormat = "csv" | "json" | "pdf";

function filterExpenses(
  expenses: Expense[],
  startDate: string,
  endDate: string,
  categories: string[]
): Expense[] {
  return expenses.filter((e) => {
    if (startDate && e.date < startDate) return false;
    if (endDate && e.date > endDate) return false;
    if (categories.length > 0 && !categories.includes(e.category)) return false;
    return true;
  });
}

function exportCSV(expenses: Expense[], filename: string) {
  const rows = [
    ["Date", "Category", "Amount", "Description", "Notes"],
    ...expenses.map((e) => [
      e.date,
      e.category,
      e.amount.toFixed(2),
      e.title,
      e.notes ?? "",
    ]),
  ];
  const csv = rows
    .map((r) =>
      r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
    )
    .join("\n");
  downloadBlob(new Blob([csv], { type: "text/csv" }), `${filename}.csv`);
}

function exportJSON(expenses: Expense[], filename: string) {
  const data = JSON.stringify(expenses, null, 2);
  downloadBlob(
    new Blob([data], { type: "application/json" }),
    `${filename}.json`
  );
}

function exportPDF(expenses: Expense[], filename: string) {
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const rows = expenses
    .map(
      (e) => `
      <tr>
        <td>${e.date}</td>
        <td>${e.category}</td>
        <td style="text-align:right">$${e.amount.toFixed(2)}</td>
        <td>${e.title}</td>
        <td>${e.notes ?? ""}</td>
      </tr>`
    )
    .join("");

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>${filename}</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 32px; color: #111; }
    h1 { font-size: 22px; margin-bottom: 4px; }
    .meta { color: #666; font-size: 13px; margin-bottom: 24px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th { background: #6d28d9; color: white; padding: 8px 12px; text-align: left; }
    td { padding: 7px 12px; border-bottom: 1px solid #e5e7eb; }
    tr:nth-child(even) td { background: #f9fafb; }
    .total { margin-top: 16px; text-align: right; font-weight: bold; font-size: 15px; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <h1>Expense Report</h1>
  <p class="meta">Generated on ${new Date().toLocaleDateString("en-US", { dateStyle: "long" })} · ${expenses.length} records</p>
  <table>
    <thead><tr><th>Date</th><th>Category</th><th>Amount</th><th>Description</th><th>Notes</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <p class="total">Total: $${total.toLocaleString("en-US", { minimumFractionDigits: 2 })}</p>
  <script>window.onload = () => { window.print(); }</script>
</body>
</html>`;

  const win = window.open("", "_blank");
  if (win) {
    win.document.write(html);
    win.document.close();
  }
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ExportModal({ isOpen, onClose, expenses }: ExportModalProps) {
  const [format, setFormat] = useState<ExportFormat>("csv");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [filename, setFilename] = useState("expenses");
  const [loading, setLoading] = useState(false);

  const filtered = useMemo(
    () => filterExpenses(expenses, startDate, endDate, selectedCategories),
    [expenses, startDate, endDate, selectedCategories]
  );

  const totalAmount = useMemo(
    () => filtered.reduce((s, e) => s + e.amount, 0),
    [filtered]
  );

  const previewRows = filtered.slice(0, 5);
  const remaining = filtered.length - previewRows.length;

  const handleExport = async () => {
    if (filtered.length === 0) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 600));
    if (format === "csv") exportCSV(filtered, filename);
    else if (format === "json") exportJSON(filtered, filename);
    else exportPDF(filtered, filename);
    setLoading(false);
    onClose();
  };

  const handleClose = () => {
    setStartDate("");
    setEndDate("");
    setSelectedCategories([]);
    setFilename("expenses");
    setFormat("csv");
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="3xl"
      scrollBehavior="inside"
      classNames={{
        base: "bg-content1 border border-white/10",
        header: "border-b border-white/10",
        footer: "border-t border-white/10",
      }}
    >
      <ModalContent>
        <ModalHeader className="flex flex-col gap-1">
          <span className="text-base font-semibold">Export Data</span>
          <span className="text-xs text-default-400 font-normal">
            Configure your export options below
          </span>
        </ModalHeader>

        <ModalBody className="gap-5 py-5">
          {/* Format */}
          <div>
            <p className="text-xs font-semibold text-default-400 uppercase tracking-wider mb-3">
              Export Format
            </p>
            <Tabs
              selectedKey={format}
              onSelectionChange={(k) => setFormat(k as ExportFormat)}
              variant="bordered"
              classNames={{ tabList: "border-white/10" }}
            >
              <Tab
                key="csv"
                title={
                  <span className="flex items-center gap-1.5 text-xs">
                    📄 CSV
                  </span>
                }
              />
              <Tab
                key="json"
                title={
                  <span className="flex items-center gap-1.5 text-xs">
                    🗂 JSON
                  </span>
                }
              />
              <Tab
                key="pdf"
                title={
                  <span className="flex items-center gap-1.5 text-xs">
                    📑 PDF
                  </span>
                }
              />
            </Tabs>
            <p className="text-xs text-default-500 mt-2">
              {format === "csv" && "Spreadsheet-compatible format. Opens in Excel, Google Sheets, etc."}
              {format === "json" && "Machine-readable format. Great for backups or importing into other apps."}
              {format === "pdf" && "Printable report. Opens in a new tab — use browser print to save as PDF."}
            </p>
          </div>

          <Divider className="opacity-20" />

          {/* Date Range */}
          <div>
            <p className="text-xs font-semibold text-default-400 uppercase tracking-wider mb-3">
              Date Range
            </p>
            <div className="flex gap-3">
              <Input
                type="date"
                label="From"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                size="sm"
                variant="bordered"
                classNames={{ inputWrapper: "border-white/10" }}
              />
              <Input
                type="date"
                label="To"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                size="sm"
                variant="bordered"
                classNames={{ inputWrapper: "border-white/10" }}
              />
            </div>
            {(startDate || endDate) && (
              <button
                onClick={() => { setStartDate(""); setEndDate(""); }}
                className="text-xs text-violet-400 hover:underline mt-1.5"
              >
                Clear dates
              </button>
            )}
          </div>

          <Divider className="opacity-20" />

          {/* Category Filter */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold text-default-400 uppercase tracking-wider">
                Categories
              </p>
              {selectedCategories.length > 0 && (
                <button
                  onClick={() => setSelectedCategories([])}
                  className="text-xs text-violet-400 hover:underline"
                >
                  Clear ({selectedCategories.length} selected)
                </button>
              )}
            </div>
            <CheckboxGroup
              value={selectedCategories}
              onChange={setSelectedCategories}
              orientation="horizontal"
              classNames={{ wrapper: "gap-2" }}
            >
              {CATEGORIES.map((cat) => (
                <Checkbox
                  key={cat}
                  value={cat}
                  size="sm"
                  classNames={{ label: "text-xs" }}
                >
                  {CATEGORY_ICONS[cat as Category]} {cat}
                </Checkbox>
              ))}
            </CheckboxGroup>
            {selectedCategories.length === 0 && (
              <p className="text-xs text-default-500 mt-1.5">All categories included</p>
            )}
          </div>

          <Divider className="opacity-20" />

          {/* Filename */}
          <div>
            <p className="text-xs font-semibold text-default-400 uppercase tracking-wider mb-3">
              Filename
            </p>
            <Input
              value={filename}
              onChange={(e) => setFilename(e.target.value || "expenses")}
              size="sm"
              variant="bordered"
              classNames={{ inputWrapper: "border-white/10", base: "max-w-xs" }}
              endContent={
                <span className="text-xs text-default-500">
                  .{format === "pdf" ? "pdf" : format}
                </span>
              }
            />
          </div>

          <Divider className="opacity-20" />

          {/* Summary + Preview */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold text-default-400 uppercase tracking-wider">
                Preview
              </p>
              <div className="flex gap-2">
                <Chip size="sm" variant="flat" color={filtered.length > 0 ? "secondary" : "default"}>
                  {filtered.length} record{filtered.length !== 1 ? "s" : ""}
                </Chip>
                <Chip size="sm" variant="flat" color={filtered.length > 0 ? "success" : "default"}>
                  ${totalAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                </Chip>
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="rounded-xl border border-white/10 py-8 text-center text-default-400 text-sm">
                No records match your filters
              </div>
            ) : (
              <div className="rounded-xl border border-white/10 overflow-hidden">
                <Table
                  removeWrapper
                  aria-label="Export preview"
                  classNames={{
                    th: "bg-white/5 text-default-400 text-xs font-medium",
                    td: "text-xs py-2",
                  }}
                >
                  <TableHeader>
                    <TableColumn>DATE</TableColumn>
                    <TableColumn>CATEGORY</TableColumn>
                    <TableColumn>AMOUNT</TableColumn>
                    <TableColumn>DESCRIPTION</TableColumn>
                  </TableHeader>
                  <TableBody>
                    {previewRows.map((e) => (
                      <TableRow key={e.id}>
                        <TableCell>{e.date}</TableCell>
                        <TableCell>
                          <span className="flex items-center gap-1">
                            {CATEGORY_ICONS[e.category]} {e.category}
                          </span>
                        </TableCell>
                        <TableCell className="font-medium tabular-nums">
                          ${e.amount.toFixed(2)}
                        </TableCell>
                        <TableCell className="truncate max-w-[160px]">
                          {e.title}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {remaining > 0 && (
                  <div className="px-4 py-2 text-xs text-default-400 bg-white/5 border-t border-white/10">
                    + {remaining} more record{remaining !== 1 ? "s" : ""} not shown
                  </div>
                )}
              </div>
            )}
          </div>
        </ModalBody>

        <ModalFooter>
          <Button variant="flat" onPress={handleClose} size="sm">
            Cancel
          </Button>
          <Button
            className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-medium"
            size="sm"
            isLoading={loading}
            isDisabled={filtered.length === 0}
            onPress={handleExport}
          >
            {loading
              ? "Exporting…"
              : `Export ${filtered.length} Record${filtered.length !== 1 ? "s" : ""}`}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
