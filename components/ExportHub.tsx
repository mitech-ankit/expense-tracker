"use client";

import { useState, useMemo, useEffect } from "react";
import {
  Modal,
  ModalContent,
  Button,
  Input,
  Chip,
  Switch,
  Divider,
  Progress,
} from "@nextui-org/react";
import { Expense } from "@/lib/types";
import { v4 as uuidv4 } from "uuid";

// ─── Types ────────────────────────────────────────────────────────────────────

type Section = "templates" | "share" | "integrations" | "schedule" | "history";

interface ExportRecord {
  id: string;
  template: string;
  format: string;
  timestamp: number;
  records: number;
  destination: string;
}

interface IntegrationStatus {
  googleSheets: boolean;
  dropbox: boolean;
  onedrive: boolean;
  notion: boolean;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const TEMPLATES = [
  {
    id: "full-backup",
    name: "Full Backup",
    icon: "💾",
    description: "All expense data in JSON. Ideal for backups and migration.",
    format: "JSON",
    accent: "#6366f1",
    badge: "Recommended",
  },
  {
    id: "tax-report",
    name: "Tax Report",
    icon: "📋",
    description: "Category totals + itemized list. Perfect for tax season.",
    format: "CSV",
    accent: "#f59e0b",
    badge: "Popular",
  },
  {
    id: "monthly-summary",
    name: "Monthly Summary",
    icon: "📅",
    description: "This month's expenses with a daily breakdown.",
    format: "CSV",
    accent: "#10b981",
    badge: null,
  },
  {
    id: "category-analysis",
    name: "Category Analysis",
    icon: "🏷️",
    description: "Spending grouped by category with share percentages.",
    format: "CSV",
    accent: "#ec4899",
    badge: null,
  },
];

const INTEGRATIONS = [
  {
    id: "googleSheets",
    name: "Google Sheets",
    icon: "📊",
    color: "#34a853",
    description: "Auto-sync expenses to a Google Sheet",
  },
  {
    id: "dropbox",
    name: "Dropbox",
    icon: "📦",
    color: "#0061ff",
    description: "Back up exports to your Dropbox",
  },
  {
    id: "onedrive",
    name: "OneDrive",
    icon: "☁️",
    color: "#0078d4",
    description: "Sync with Microsoft OneDrive",
  },
  {
    id: "notion",
    name: "Notion",
    icon: "📝",
    color: "#8b5cf6",
    description: "Export to a Notion database",
  },
];

const NAV_ITEMS: { id: Section; label: string; icon: string }[] = [
  { id: "templates", label: "Export Templates", icon: "📄" },
  { id: "share", label: "Share & Send", icon: "🔗" },
  { id: "integrations", label: "Integrations", icon: "🔌" },
  { id: "schedule", label: "Auto Backup", icon: "🗓" },
  { id: "history", label: "Export History", icon: "🕐" },
];

const HISTORY_KEY = "expense_tracker_export_history";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function hashString(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) + h) ^ s.charCodeAt(i);
  }
  return Math.abs(h);
}

function generateShareLink(expenses: Expense[]): string {
  const hash = hashString(expenses.map((e) => e.id).join(""))
    .toString(36)
    .slice(0, 12);
  return `https://exptrack.app/share/${hash}`;
}

// ─── QR Code (visual approximation) ──────────────────────────────────────────

function QRCode({ value, size = 96 }: { value: string; size?: number }) {
  const cells = 21;
  const cellPx = size / cells;
  const seed = hashString(value);

  const isCell = (i: number, j: number): boolean => {
    const inTL = i < 7 && j < 7;
    const inTR = i < 7 && j >= cells - 7;
    const inBL = i >= cells - 7 && j < 7;
    if (inTL || inTR || inBL) {
      const fi = inBL ? i - (cells - 7) : i;
      const fj = inTR ? j - (cells - 7) : j;
      return (
        fi === 0 ||
        fi === 6 ||
        fj === 0 ||
        fj === 6 ||
        (fi >= 2 && fi <= 4 && fj >= 2 && fj <= 4)
      );
    }
    if (i === 6 || j === 6) return (i + j) % 2 === 0;
    return ((seed * (i * cells + j + 1)) % 5) < 2;
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width={size} height={size} fill="white" rx={4} />
      {Array.from({ length: cells }, (_, i) =>
        Array.from({ length: cells }, (_, j) =>
          isCell(i, j) ? (
            <rect
              key={`${i}-${j}`}
              x={j * cellPx}
              y={i * cellPx}
              width={cellPx - 0.5}
              height={cellPx - 0.5}
              fill="#1a1a2e"
            />
          ) : null
        )
      )}
    </svg>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function ExportHub({
  isOpen,
  onClose,
  expenses,
}: {
  isOpen: boolean;
  onClose: () => void;
  expenses: Expense[];
}) {
  const [section, setSection] = useState<Section>("templates");
  const [integrations, setIntegrations] = useState<IntegrationStatus>({
    googleSheets: false,
    dropbox: false,
    onedrive: false,
    notion: false,
  });
  const [history, setHistory] = useState<ExportRecord[]>([]);
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduleFreq, setScheduleFreq] = useState("weekly");
  const [scheduleDest, setScheduleDest] = useState("email");
  const [scheduleEmail, setScheduleEmail] = useState("");
  const [shareLink, setShareLink] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const [emailInput, setEmailInput] = useState("");
  const [emailSending, setEmailSending] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [connectingId, setConnectingId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      try {
        const raw = localStorage.getItem(HISTORY_KEY);
        if (raw) setHistory(JSON.parse(raw));
      } catch {}
    }
  }, [isOpen]);

  const addHistory = (record: Omit<ExportRecord, "id">) => {
    const entry = { ...record, id: uuidv4() };
    setHistory((prev) => {
      const updated = [entry, ...prev].slice(0, 20);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const now = new Date();
  const cm = now.getMonth();
  const cy = now.getFullYear();

  const monthExpenses = useMemo(
    () =>
      expenses.filter((e) => {
        const d = new Date(e.date + "T00:00:00");
        return d.getMonth() === cm && d.getFullYear() === cy;
      }),
    [expenses, cm, cy]
  );

  const categoryTotals = useMemo(
    () =>
      expenses.reduce<Record<string, { total: number; count: number }>>(
        (acc, e) => {
          if (!acc[e.category]) acc[e.category] = { total: 0, count: 0 };
          acc[e.category].total += e.amount;
          acc[e.category].count++;
          return acc;
        },
        {}
      ),
    [expenses]
  );

  const totalAll = expenses.reduce((s, e) => s + e.amount, 0);

  const nextRun = useMemo(() => {
    const d = new Date();
    if (scheduleFreq === "daily") d.setDate(d.getDate() + 1);
    else if (scheduleFreq === "weekly") d.setDate(d.getDate() + 7);
    else d.setMonth(d.getMonth() + 1);
    return d.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  }, [scheduleFreq]);

  // ── Export handlers ─────────────────────────────────────────────────────────

  const handleTemplateExport = async (templateId: string, dest = "Local Download") => {
    setExportingId(templateId);
    await new Promise((r) => setTimeout(r, 800));

    const template = TEMPLATES.find((t) => t.id === templateId)!;
    let blob: Blob;
    let filename: string;
    let records: number;

    if (templateId === "full-backup") {
      blob = new Blob([JSON.stringify(expenses, null, 2)], { type: "application/json" });
      filename = `expense-backup-${now.toISOString().split("T")[0]}.json`;
      records = expenses.length;
    } else if (templateId === "tax-report") {
      const header = "Category,Total Amount,Transaction Count\n";
      const summary = Object.entries(categoryTotals)
        .map(([cat, { total, count }]) => `"${cat}","${total.toFixed(2)}","${count}"`)
        .join("\n");
      const detail =
        "\n\nDate,Category,Amount,Description\n" +
        expenses
          .map((e) => `"${e.date}","${e.category}","${e.amount.toFixed(2)}","${e.title}"`)
          .join("\n");
      blob = new Blob([header + summary + detail], { type: "text/csv" });
      filename = `tax-report-${cy}.csv`;
      records = expenses.length;
    } else if (templateId === "monthly-summary") {
      const rows = [
        ["Date", "Category", "Amount", "Description"],
        ...monthExpenses.map((e) => [e.date, e.category, e.amount.toFixed(2), e.title]),
      ];
      const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
      blob = new Blob([csv], { type: "text/csv" });
      filename = `monthly-summary-${cy}-${String(cm + 1).padStart(2, "0")}.csv`;
      records = monthExpenses.length;
    } else {
      const rows = [
        ["Category", "Total", "Count", "% of Spend"],
        ...Object.entries(categoryTotals).map(([cat, { total, count }]) => [
          cat,
          `$${total.toFixed(2)}`,
          String(count),
          totalAll > 0 ? `${((total / totalAll) * 100).toFixed(1)}%` : "0%",
        ]),
      ];
      const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
      blob = new Blob([csv], { type: "text/csv" });
      filename = `category-analysis-${now.toISOString().split("T")[0]}.csv`;
      records = Object.keys(categoryTotals).length;
    }

    downloadBlob(blob, filename);
    addHistory({ template: template.name, format: template.format, timestamp: Date.now(), records, destination: dest });
    setExportingId(null);
  };

  const handleSendEmail = async () => {
    if (!emailInput) return;
    setEmailSending(true);
    await new Promise((r) => setTimeout(r, 1500));
    setEmailSending(false);
    setEmailSent(true);
    addHistory({
      template: "Email Export",
      format: "CSV",
      timestamp: Date.now(),
      records: expenses.length,
      destination: `Email → ${emailInput}`,
    });
    setTimeout(() => setEmailSent(false), 3000);
  };

  const handleConnect = async (integrationId: string) => {
    setConnectingId(integrationId);
    await new Promise((r) => setTimeout(r, 1200));
    setIntegrations((prev) => ({
      ...prev,
      [integrationId]: !prev[integrationId as keyof IntegrationStatus],
    }));
    setConnectingId(null);
  };

  const handleSyncToIntegration = async (integrationId: string) => {
    const ig = INTEGRATIONS.find((i) => i.id === integrationId)!;
    setExportingId(`sync-${integrationId}`);
    await new Promise((r) => setTimeout(r, 1500));
    const blob = new Blob([JSON.stringify(expenses, null, 2)], { type: "application/json" });
    downloadBlob(blob, `expense-sync-${now.toISOString().split("T")[0]}.json`);
    addHistory({
      template: "Full Backup",
      format: "JSON",
      timestamp: Date.now(),
      records: expenses.length,
      destination: ig.name,
    });
    setExportingId(null);
  };

  // ── Section renderers ────────────────────────────────────────────────────────

  const renderTemplates = () => (
    <div className="space-y-4">
      <p className="text-xs text-default-500">
        Pre-configured exports for common use cases. One click to download.
      </p>
      <div className="grid grid-cols-2 gap-3">
        {TEMPLATES.map((t) => (
          <div
            key={t.id}
            className="relative rounded-xl border border-white/10 bg-white/5 p-4 hover:bg-white/[0.08] transition-colors"
          >
            {t.badge && (
              <span
                className="absolute top-3 right-3 text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                style={{ background: `${t.accent}33`, color: t.accent }}
              >
                {t.badge}
              </span>
            )}
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-xl mb-3"
              style={{ background: `${t.accent}22` }}
            >
              {t.icon}
            </div>
            <p className="font-semibold text-sm mb-1">{t.name}</p>
            <p className="text-xs text-default-400 mb-3 leading-relaxed">{t.description}</p>
            <div className="flex items-center justify-between">
              <Chip
                size="sm"
                variant="flat"
                style={{ background: `${t.accent}22`, color: t.accent }}
              >
                {t.format}
              </Chip>
              <Button
                size="sm"
                variant="flat"
                className="text-xs h-7"
                isLoading={exportingId === t.id}
                onPress={() => handleTemplateExport(t.id)}
              >
                Export
              </Button>
            </div>
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-white/10 bg-white/5 p-3 flex items-center justify-between">
        <div>
          <p className="text-xs font-medium">Quick Export</p>
          <p className="text-xs text-default-400">
            {expenses.length} records · $
            {totalAll.toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="bordered"
            className="text-xs h-7 border-white/10"
            isLoading={exportingId === "quick-csv"}
            onPress={async () => {
              setExportingId("quick-csv");
              await new Promise((r) => setTimeout(r, 500));
              const rows = [
                ["Date", "Category", "Amount", "Description"],
                ...expenses.map((e) => [e.date, e.category, e.amount.toFixed(2), e.title]),
              ];
              const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
              downloadBlob(new Blob([csv], { type: "text/csv" }), "all-expenses.csv");
              addHistory({ template: "Quick CSV", format: "CSV", timestamp: Date.now(), records: expenses.length, destination: "Local Download" });
              setExportingId(null);
            }}
          >
            CSV
          </Button>
          <Button
            size="sm"
            variant="bordered"
            className="text-xs h-7 border-white/10"
            isLoading={exportingId === "quick-json"}
            onPress={async () => {
              setExportingId("quick-json");
              await new Promise((r) => setTimeout(r, 500));
              downloadBlob(
                new Blob([JSON.stringify(expenses, null, 2)], { type: "application/json" }),
                "all-expenses.json"
              );
              addHistory({ template: "Quick JSON", format: "JSON", timestamp: Date.now(), records: expenses.length, destination: "Local Download" });
              setExportingId(null);
            }}
          >
            JSON
          </Button>
        </div>
      </div>
    </div>
  );

  const renderShare = () => (
    <div className="space-y-4">
      {/* Email */}
      <div className="rounded-xl border border-white/10 bg-white/5 p-4">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-base">📧</span>
          <p className="font-semibold text-sm">Email Export</p>
        </div>
        <p className="text-xs text-default-400 mb-3">
          Send a CSV of all your expenses directly to an inbox.
        </p>
        {emailSent ? (
          <div className="flex items-center gap-2 text-emerald-400 text-sm font-medium">
            <span>✓</span> Email sent successfully!
          </div>
        ) : (
          <div className="flex gap-2">
            <Input
              size="sm"
              type="email"
              placeholder="you@example.com"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              variant="bordered"
              classNames={{ inputWrapper: "border-white/10" }}
            />
            <Button
              size="sm"
              className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white shrink-0"
              isLoading={emailSending}
              isDisabled={!emailInput}
              onPress={handleSendEmail}
            >
              Send
            </Button>
          </div>
        )}
      </div>

      {/* Shareable Link */}
      <div className="rounded-xl border border-white/10 bg-white/5 p-4">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-base">🔗</span>
          <p className="font-semibold text-sm">Shareable Link</p>
          <Chip size="sm" variant="flat" color="warning" className="text-[10px]">
            Read-only
          </Chip>
        </div>
        <p className="text-xs text-default-400 mb-3">
          Generate a private link to share your expense data with anyone.
        </p>
        {!shareLink ? (
          <Button
            size="sm"
            variant="bordered"
            className="border-white/10"
            onPress={() => setShareLink(generateShareLink(expenses))}
          >
            Generate Link
          </Button>
        ) : (
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input
                size="sm"
                value={shareLink}
                isReadOnly
                variant="bordered"
                classNames={{
                  inputWrapper: "border-white/10",
                  input: "text-xs text-default-400",
                }}
              />
              <Button
                size="sm"
                variant="flat"
                className="shrink-0"
                onPress={async () => {
                  await navigator.clipboard.writeText(shareLink).catch(() => {});
                  setLinkCopied(true);
                  setTimeout(() => setLinkCopied(false), 2000);
                }}
              >
                {linkCopied ? "✓ Copied!" : "Copy"}
              </Button>
            </div>
            <div className="flex items-center gap-4">
              <div className="rounded-lg overflow-hidden border border-white/10 text-default-800">
                <QRCode value={shareLink} size={96} />
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-medium">QR Code</p>
                <p className="text-xs text-default-400 leading-relaxed">
                  Scan to open the shared report on any device.
                </p>
                <button
                  type="button"
                  className="text-xs text-violet-400 hover:underline"
                  onClick={() => setShareLink(null)}
                >
                  Revoke link
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderIntegrations = () => (
    <div className="space-y-3">
      <p className="text-xs text-default-500">
        Connect cloud services to automatically sync your expense data.
      </p>
      {INTEGRATIONS.map((ig) => {
        const connected = integrations[ig.id as keyof IntegrationStatus];
        const syncing = exportingId === `sync-${ig.id}`;
        const connecting = connectingId === ig.id;
        return (
          <div key={ig.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0"
                  style={{ background: `${ig.color}22` }}
                >
                  {ig.icon}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-sm">{ig.name}</p>
                    {connected && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                    )}
                  </div>
                  <p className="text-xs text-default-400">{ig.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-3">
                {connected && (
                  <Button
                    size="sm"
                    variant="flat"
                    className="text-xs h-7"
                    isLoading={syncing}
                    onPress={() => handleSyncToIntegration(ig.id)}
                  >
                    {syncing ? "Syncing…" : "Sync Now"}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant={connected ? "flat" : "bordered"}
                  className={`text-xs h-7 ${connected ? "text-rose-400" : "border-white/10"}`}
                  isLoading={connecting}
                  onPress={() => handleConnect(ig.id)}
                >
                  {connecting
                    ? connected
                      ? "Disconnecting…"
                      : "Connecting…"
                    : connected
                    ? "Disconnect"
                    : "Connect"}
                </Button>
              </div>
            </div>
            {connected && (
              <div className="mt-3 pt-3 border-t border-white/10">
                <div className="flex items-center justify-between text-xs text-default-400 mb-1.5">
                  <span>
                    Status:{" "}
                    <span className="text-emerald-400 font-medium">Connected</span>
                  </span>
                  <span>Last sync: just now</span>
                </div>
                <Progress
                  size="sm"
                  value={100}
                  color="success"
                  aria-label="sync status"
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  const renderSchedule = () => (
    <div className="space-y-4">
      <div className="rounded-xl border border-white/10 bg-white/5 p-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="font-semibold text-sm">Automatic Backups</p>
            <p className="text-xs text-default-400 mt-0.5">
              Export your data automatically on a set schedule
            </p>
          </div>
          <Switch
            isSelected={scheduleEnabled}
            onValueChange={setScheduleEnabled}
            size="sm"
            color="secondary"
          />
        </div>

        <div
          className={`space-y-4 transition-opacity duration-200 ${
            scheduleEnabled ? "opacity-100" : "opacity-40 pointer-events-none"
          }`}
        >
          <Divider className="opacity-20" />

          <div>
            <p className="text-xs text-default-400 mb-2">Frequency</p>
            <div className="flex gap-2">
              {["daily", "weekly", "monthly"].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setScheduleFreq(f)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize border transition-colors ${
                    scheduleFreq === f
                      ? "bg-violet-600 border-violet-600 text-white"
                      : "border-white/10 text-default-400 hover:border-white/20"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs text-default-400 mb-2">Destination</p>
            <div className="flex gap-2 flex-wrap">
              {[
                { id: "email", label: "📧 Email" },
                { id: "local", label: "💾 Local" },
                ...INTEGRATIONS.filter(
                  (i) => integrations[i.id as keyof IntegrationStatus]
                ).map((i) => ({ id: i.id, label: `${i.icon} ${i.name}` })),
              ].map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setScheduleDest(d.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    scheduleDest === d.id
                      ? "bg-violet-600 border-violet-600 text-white"
                      : "border-white/10 text-default-400 hover:border-white/20"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
            {!integrations.googleSheets &&
              !integrations.dropbox &&
              !integrations.onedrive &&
              !integrations.notion && (
                <p className="text-xs text-default-500 mt-1.5">
                  Connect an integration to unlock more destinations.
                </p>
              )}
          </div>

          {scheduleDest === "email" && (
            <Input
              size="sm"
              type="email"
              label="Send to"
              placeholder="you@example.com"
              value={scheduleEmail}
              onChange={(e) => setScheduleEmail(e.target.value)}
              variant="bordered"
              classNames={{ inputWrapper: "border-white/10" }}
            />
          )}

          <div className="rounded-lg bg-violet-500/10 border border-violet-500/20 px-3 py-2.5 flex items-center gap-3">
            <span className="text-xl">🗓</span>
            <div>
              <p className="text-xs font-medium text-violet-300">Next scheduled run</p>
              <p className="text-xs text-default-400">{nextRun}</p>
            </div>
          </div>

          <Button
            size="sm"
            className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-medium"
            onPress={() => {}}
          >
            Save Schedule
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/5 p-4">
        <p className="font-semibold text-sm mb-1">Retention Policy</p>
        <p className="text-xs text-default-400 mb-3">
          How long to keep exported files in history
        </p>
        <div className="flex gap-2 flex-wrap">
          {["30 days", "90 days", "1 year", "Forever"].map((r) => (
            <button
              key={r}
              type="button"
              className="px-2.5 py-1 rounded-lg text-xs border border-white/10 text-default-400 hover:border-white/20 transition-colors"
            >
              {r}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const renderHistory = () => (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs text-default-500">
          {history.length} export{history.length !== 1 ? "s" : ""} recorded
        </p>
        {history.length > 0 && (
          <button
            type="button"
            className="text-xs text-rose-400 hover:underline"
            onClick={() => {
              setHistory([]);
              localStorage.removeItem(HISTORY_KEY);
            }}
          >
            Clear all
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="rounded-xl border border-white/10 py-12 text-center text-default-400">
          <p className="text-3xl mb-2">📭</p>
          <p className="text-sm">No exports yet</p>
          <p className="text-xs mt-1">Your export history will appear here</p>
        </div>
      ) : (
        <div className="space-y-2">
          {history.map((rec) => (
            <div
              key={rec.id}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-sm">
                  {rec.format === "JSON" ? "🗂" : rec.format === "PDF" ? "📑" : "📄"}
                </div>
                <div>
                  <p className="text-sm font-medium">{rec.template}</p>
                  <p className="text-xs text-default-400">
                    {new Date(rec.timestamp).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                    {" · "}
                    {rec.records} records
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Chip size="sm" variant="flat" className="text-[10px]">
                  {rec.destination}
                </Chip>
                <span
                  className="w-1.5 h-1.5 rounded-full bg-emerald-400"
                  title="Success"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="4xl"
      classNames={{
        base: "bg-content1 border border-white/10",
      }}
    >
      <ModalContent>
        <div className="flex" style={{ height: 580 }}>
          {/* Sidebar */}
          <div className="w-52 shrink-0 border-r border-white/10 p-3 flex flex-col gap-1 overflow-y-auto">
            <p className="text-xs font-semibold text-default-400 uppercase tracking-wider px-2 pt-2 pb-3">
              Export Hub
            </p>
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-left transition-colors w-full ${
                  section === item.id
                    ? "bg-violet-600/20 text-violet-300 font-medium"
                    : "text-default-400 hover:bg-white/5 hover:text-default-200"
                }`}
              >
                <span className="text-base">{item.icon}</span>
                {item.label}
              </button>
            ))}
            <div className="mt-auto px-2 pt-4 pb-2">
              <div className="rounded-lg bg-white/5 border border-white/10 p-3">
                <p className="text-xs font-medium mb-0.5">{expenses.length} records</p>
                <p className="text-xs text-default-400">
                  ${totalAll.toLocaleString("en-US", { minimumFractionDigits: 2 })} total
                </p>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-5">
            <p className="font-semibold text-base mb-4">
              {NAV_ITEMS.find((n) => n.id === section)?.label}
            </p>
            {section === "templates" && renderTemplates()}
            {section === "share" && renderShare()}
            {section === "integrations" && renderIntegrations()}
            {section === "schedule" && renderSchedule()}
            {section === "history" && renderHistory()}
          </div>
        </div>

        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-default-400 hover:text-default-200 transition-colors text-lg leading-none z-10"
        >
          ✕
        </button>
      </ModalContent>
    </Modal>
  );
}
